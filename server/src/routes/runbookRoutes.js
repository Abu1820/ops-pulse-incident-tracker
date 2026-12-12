import { Router } from 'express';
import {
  createRunbook,
  deleteRunbook,
  getRunbook,
  listRunbooks,
  updateRunbook,
} from '../controllers/runbookController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createRunbookSchema,
  idParamSchema,
  updateRunbookSchema,
} from '../validators/schemas.js';

const router = Router();

router.get('/', listRunbooks);
router.get('/:id', validate(idParamSchema, 'params'), getRunbook);
router.post('/', requireAuth, validate(createRunbookSchema), createRunbook);
router.patch(
  '/:id',
  requireAuth,
  validate(idParamSchema, 'params'),
  validate(updateRunbookSchema),
  updateRunbook
);
router.delete('/:id', requireAuth, validate(idParamSchema, 'params'), deleteRunbook);

export default router;
