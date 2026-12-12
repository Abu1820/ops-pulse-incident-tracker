import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid resource ID format'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password cannot exceed 128 characters'),
  role: z.enum(['engineer', 'sre', 'lead']).optional().default('sre'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const runbookStepSchema = z.object({
  order: z.coerce.number().int().min(1),
  title: z.string().trim().min(2, 'Step title is required').max(140),
  command: z.string().trim().max(500).optional().default(''),
  expectedOutcome: z.string().trim().max(300).optional().default(''),
});

export const createRunbookSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  service: z.string().trim().min(2, 'Service is required').max(80),
  severityTarget: z.enum(['P1', 'P2', 'P3', 'P4']).optional().default('P2'),
  triggerSymptoms: z.string().trim().min(5, 'Trigger symptoms are required').max(1000),
  steps: z.array(runbookStepSchema).min(1, 'Provide at least one remediation step').max(25),
  rollbackPlan: z.string().trim().max(1000).optional().default(''),
  ownerName: z.string().trim().min(2).max(80).optional().default('Platform SRE'),
});

export const updateRunbookSchema = createRunbookSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  'Provide at least one field to update'
);

export const createIncidentSchema = z.object({
  title: z.string().trim().min(4, 'Title must be at least 4 characters').max(160),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(2000),
  service: z.string().trim().min(2, 'Service name is required').max(80),
  environment: z.enum(['prod', 'staging', 'dev']).optional().default('prod'),
  severity: z.enum(['P1', 'P2', 'P3', 'P4']).optional().default('P2'),
  assignee: z.string().trim().min(1).max(80).optional().default('Unassigned'),
  tags: z
    .array(z.string().trim().min(1).max(32).transform((t) => t.toLowerCase()))
    .max(8)
    .optional()
    .default([]),
  runbookId: z.string().regex(objectIdRegex, 'Invalid runbookId').nullable().optional().default(null),
});

export const updateIncidentSchema = z
  .object({
    title: z.string().trim().min(4).max(160).optional(),
    summary: z.string().trim().min(10).max(2000).optional(),
    service: z.string().trim().min(2).max(80).optional(),
    environment: z.enum(['prod', 'staging', 'dev']).optional(),
    severity: z.enum(['P1', 'P2', 'P3', 'P4']).optional(),
    assignee: z.string().trim().min(1).max(80).optional(),
    tags: z
      .array(z.string().trim().min(1).max(32).transform((t) => t.toLowerCase()))
      .max(8)
      .optional(),
    runbookId: z.string().regex(objectIdRegex, 'Invalid runbookId').nullable().optional(),
    rootCause: z.string().trim().max(1000).optional(),
    resolutionNotes: z.string().trim().max(1000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update');

export const updateStatusSchema = z.object({
  status: z.enum(['open', 'investigating', 'mitigated', 'resolved']),
  note: z.string().trim().max(1000).optional().default(''),
  rootCause: z.string().trim().max(1000).optional(),
  resolutionNotes: z.string().trim().max(1000).optional(),
});

export const addTimelineNoteSchema = z.object({
  message: z.string().trim().min(2, 'Timeline note cannot be empty').max(1000),
});

export const toggleRunbookStepSchema = z.object({
  stepOrder: z.coerce.number().int().min(1),
  completed: z.boolean(),
});

export const listIncidentsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['open', 'investigating', 'mitigated', 'resolved', 'active']).optional(),
  severity: z.enum(['P1', 'P2', 'P3', 'P4']).optional(),
  environment: z.enum(['prod', 'staging', 'dev']).optional(),
  service: z.string().trim().max(80).optional(),
  sort: z.enum(['newest', 'oldest', 'severity']).optional().default('newest'),
});
