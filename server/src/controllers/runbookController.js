import { Runbook } from '../models/Runbook.js';
import { Incident } from '../models/Incident.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function normalizeSteps(steps) {
  return [...steps]
    .sort((a, b) => a.order - b.order)
    .map((step, index) => ({
      order: index + 1,
      title: step.title,
      command: step.command || '',
      expectedOutcome: step.expectedOutcome || '',
    }));
}

export const listRunbooks = asyncHandler(async (req, res) => {
  const { service, search } = req.query;
  const filter = {};

  if (service && typeof service === 'string' && service.trim()) {
    filter.service = { $regex: service.trim(), $options: 'i' };
  }
  if (search && typeof search === 'string' && search.trim()) {
    const regex = { $regex: search.trim(), $options: 'i' };
    filter.$or = [{ title: regex }, { service: regex }, { triggerSymptoms: regex }];
  }

  const runbooks = await Runbook.find(filter).sort({ updatedAt: -1 });
  res.json({ runbooks });
});

export const getRunbook = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findById(req.params.id);
  if (!runbook) {
    throw new AppError('Runbook not found.', 404);
  }
  res.json({ runbook });
});

export const createRunbook = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    steps: normalizeSteps(req.body.steps),
    createdBy: req.user?._id || null,
  };

  const runbook = await Runbook.create(payload);
  res.status(201).json({ runbook });
});

export const updateRunbook = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findById(req.params.id);
  if (!runbook) {
    throw new AppError('Runbook not found.', 404);
  }

  const updates = { ...req.body };
  if (updates.steps) {
    updates.steps = normalizeSteps(updates.steps);
  }

  Object.assign(runbook, updates);
  await runbook.save();
  res.json({ runbook });
});

export const deleteRunbook = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findByIdAndDelete(req.params.id);
  if (!runbook) {
    throw new AppError('Runbook not found.', 404);
  }

  await Incident.updateMany(
    { runbookId: runbook._id },
    { $set: { runbookId: null, completedRunbookSteps: [] } }
  );

  res.json({ message: 'Runbook deleted successfully.', id: runbook.id });
});
