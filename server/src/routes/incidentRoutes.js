import { Router } from 'express';
import {
  addTimelineNote,
  createIncident,
  deleteIncident,
  getIncident,
  getIncidentMetrics,
  listIncidents,
  toggleRunbookStep,
  updateIncident,
  updateIncidentStatus,
} from '../controllers/incidentController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  addTimelineNoteSchema,
  createIncidentSchema,
  idParamSchema,
  listIncidentsQuerySchema,
  toggleRunbookStepSchema,
  updateIncidentSchema,
  updateStatusSchema,
} from '../validators/schemas.js';

const router = Router();

router.get('/metrics', getIncidentMetrics);
router.get('/', validate(listIncidentsQuerySchema, 'query'), listIncidents);
router.get('/:id', validate(idParamSchema, 'params'), getIncident);

router.post('/', requireAuth, validate(createIncidentSchema), createIncident);
router.patch(
  '/:id',
  requireAuth,
  validate(idParamSchema, 'params'),
  validate(updateIncidentSchema),
  updateIncident
);
router.patch(
  '/:id/status',
  requireAuth,
  validate(idParamSchema, 'params'),
  validate(updateStatusSchema),
  updateIncidentStatus
);
router.post(
  '/:id/timeline',
  requireAuth,
  validate(idParamSchema, 'params'),
  validate(addTimelineNoteSchema),
  addTimelineNote
);
router.patch(
  '/:id/runbook-steps',
  requireAuth,
  validate(idParamSchema, 'params'),
  validate(toggleRunbookStepSchema),
  toggleRunbookStep
);
router.delete('/:id', requireAuth, validate(idParamSchema, 'params'), deleteIncident);

export default router;
