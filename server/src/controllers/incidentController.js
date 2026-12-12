import { Incident, generateNextIncidentKey } from '../models/Incident.js';
import { Runbook } from '../models/Runbook.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  SEVERITY_RANK,
  computeDurationMinutes,
  validateStatusTransition,
} from '../utils/incidentWorkflow.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const getIncidentMetrics = asyncHandler(async (_req, res) => {
  const [incidents, totalRunbooks] = await Promise.all([
    Incident.find({}, 'status severity environment service durationMinutes runbookId').lean(),
    Runbook.countDocuments(),
  ]);

  const byStatus = { open: 0, investigating: 0, mitigated: 0, resolved: 0 };
  const bySeverity = { P1: 0, P2: 0, P3: 0, P4: 0 };
  const servicesSet = new Set();

  let activeIncidents = 0;
  let criticalOpen = 0;
  let highPriorityOpen = 0;
  let withRunbook = 0;
  let totalMttr = 0;
  let resolvedWithDuration = 0;

  for (const item of incidents) {
    byStatus[item.status] = (byStatus[item.status] || 0) + 1;
    bySeverity[item.severity] = (bySeverity[item.severity] || 0) + 1;
    if (item.service) servicesSet.add(item.service);

    if (item.status !== 'resolved') {
      activeIncidents += 1;
      if (item.severity === 'P1') criticalOpen += 1;
      if (item.severity === 'P1' || item.severity === 'P2') highPriorityOpen += 1;
    } else if (typeof item.durationMinutes === 'number') {
      totalMttr += item.durationMinutes;
      resolvedWithDuration += 1;
    }

    if (item.runbookId) {
      withRunbook += 1;
    }
  }

  const totalIncidents = incidents.length;
  const avgMttrMinutes =
    resolvedWithDuration > 0 ? Math.round(totalMttr / resolvedWithDuration) : null;
  const runbookCoveragePct =
    totalIncidents > 0 ? Math.round((withRunbook / totalIncidents) * 100) : 0;

  res.json({
    metrics: {
      totalIncidents,
      activeIncidents,
      criticalOpen,
      highPriorityOpen,
      resolvedIncidents: byStatus.resolved,
      avgMttrMinutes,
      runbookCoveragePct,
      totalRunbooks,
      byStatus,
      bySeverity,
      services: [...servicesSet].sort((a, b) => a.localeCompare(b)),
    },
  });
});

export const listIncidents = asyncHandler(async (req, res) => {
  const { search, status, severity, environment, service, sort } = req.validatedQuery || req.query;
  const filter = {};

  if (status === 'active') {
    filter.status = { $in: ['open', 'investigating', 'mitigated'] };
  } else if (status) {
    filter.status = status;
  }

  if (severity) filter.severity = severity;
  if (environment) filter.environment = environment;
  if (service) filter.service = service;

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { incidentKey: regex },
      { title: regex },
      { summary: regex },
      { service: regex },
      { assignee: regex },
      { tags: regex },
    ];
  }

  const sortOrder = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
  let incidents = await Incident.find(filter)
    .populate('runbookId')
    .sort(sortOrder);

  if (sort === 'severity') {
    incidents = incidents.sort((a, b) => {
      const rankDiff = (SEVERITY_RANK[a.severity] || 9) - (SEVERITY_RANK[b.severity] || 9);
      if (rankDiff !== 0) return rankDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  res.json({ incidents });
});

export const getIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id).populate('runbookId');
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }
  res.json({ incident });
});

export const createIncident = asyncHandler(async (req, res) => {
  const { runbookId, ...rest } = req.body;

  if (runbookId) {
    const exists = await Runbook.exists({ _id: runbookId });
    if (!exists) {
      throw new AppError('Selected runbook does not exist.', 404);
    }
  }

  const incidentKey = await generateNextIncidentKey();
  const actorName = req.user?.name || 'System';

  const incident = await Incident.create({
    ...rest,
    incidentKey,
    runbookId: runbookId || null,
    createdBy: req.user?._id || null,
    timeline: [
      {
        message: `Incident ${incidentKey} opened for ${rest.service} (${rest.environment}) at severity ${rest.severity}.`,
        authorName: actorName,
        type: 'status_change',
      },
    ],
  });

  await incident.populate('runbookId');
  res.status(201).json({ incident });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  const updates = { ...req.body };

  if (Object.prototype.hasOwnProperty.call(updates, 'runbookId')) {
    if (updates.runbookId) {
      const exists = await Runbook.exists({ _id: updates.runbookId });
      if (!exists) {
        throw new AppError('Selected runbook does not exist.', 404);
      }
    }
    const previousId = incident.runbookId ? incident.runbookId.toString() : null;
    if (previousId !== updates.runbookId) {
      incident.completedRunbookSteps = [];
    }
  }

  Object.assign(incident, updates);
  await incident.save();
  await incident.populate('runbookId');

  res.json({ incident });
});

export const updateIncidentStatus = asyncHandler(async (req, res) => {
  const { status, note, rootCause, resolutionNotes } = req.body;
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  const validation = validateStatusTransition(incident.status, status, note);
  if (!validation.valid) {
    throw new AppError(validation.reason, 400);
  }

  const previousStatus = incident.status;
  incident.status = status;

  if (typeof rootCause === 'string') {
    incident.rootCause = rootCause;
  }
  if (typeof resolutionNotes === 'string') {
    incident.resolutionNotes = resolutionNotes;
  }

  if (status === 'resolved') {
    const resolvedAt = new Date();
    incident.resolvedAt = resolvedAt;
    incident.durationMinutes = computeDurationMinutes(incident.createdAt, resolvedAt);
  } else if (previousStatus === 'resolved') {
    incident.resolvedAt = null;
    incident.durationMinutes = null;
  }

  const actorName = req.user?.name || 'System';
  const summaryMessage = note
    ? `Status changed from ${previousStatus} to ${status}: ${note}`
    : `Status changed from ${previousStatus} to ${status}.`;

  incident.timeline.push({
    message: summaryMessage,
    authorName: actorName,
    type: 'status_change',
  });

  await incident.save();
  await incident.populate('runbookId');
  res.json({ incident });
});

export const addTimelineNote = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  incident.timeline.push({
    message: req.body.message,
    authorName: req.user?.name || 'On-Call Engineer',
    type: 'note',
  });

  await incident.save();
  await incident.populate('runbookId');
  res.status(201).json({ incident });
});

export const toggleRunbookStep = asyncHandler(async (req, res) => {
  const { stepOrder, completed } = req.body;
  const incident = await Incident.findById(req.params.id).populate('runbookId');
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }
  if (!incident.runbookId) {
    throw new AppError('Attach a runbook before tracking remediation steps.', 400);
  }

  const matchingStep = incident.runbookId.steps.find((s) => s.order === stepOrder);
  if (!matchingStep) {
    throw new AppError(`Runbook step #${stepOrder} was not found on the linked runbook.`, 400);
  }

  const stepSet = new Set(incident.completedRunbookSteps);
  if (completed) {
    stepSet.add(stepOrder);
  } else {
    stepSet.delete(stepOrder);
  }
  incident.completedRunbookSteps = [...stepSet].sort((a, b) => a - b);

  incident.timeline.push({
    message: `${completed ? 'Completed' : 'Unchecked'} runbook step #${stepOrder}: ${matchingStep.title}`,
    authorName: req.user?.name || 'On-Call Engineer',
    type: 'runbook',
  });

  await incident.save();
  await incident.populate('runbookId');
  res.json({ incident });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }
  res.json({ message: 'Incident deleted successfully.', id: incident.id });
});
