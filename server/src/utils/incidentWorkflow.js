export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  open: ['investigating', 'mitigated', 'resolved'],
  investigating: ['mitigated', 'resolved', 'open'],
  mitigated: ['resolved', 'investigating'],
  resolved: ['investigating'],
});

export const SEVERITY_RANK = Object.freeze({
  P1: 1,
  P2: 2,
  P3: 3,
  P4: 4,
});

/**
 * Validate whether an incident can transition from currentStatus to nextStatus.
 */
export function validateStatusTransition(currentStatus, nextStatus, note = '') {
  if (currentStatus === nextStatus) {
    return { valid: true };
  }

  const allowed = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    return {
      valid: false,
      reason: `Cannot transition incident directly from "${currentStatus}" to "${nextStatus}". Allowed next statuses: ${allowed.join(', ') || 'none'}.`,
    };
  }

  if (currentStatus === 'resolved' && nextStatus === 'investigating' && !note.trim()) {
    return {
      valid: false,
      reason: 'Reopening a resolved incident requires a timeline note explaining why.',
    };
  }

  return { valid: true };
}

/**
 * Compute resolution duration in rounded minutes from createdAt to resolvedAt.
 */
export function computeDurationMinutes(createdAt, resolvedAt = new Date()) {
  const start = new Date(createdAt).getTime();
  const end = new Date(resolvedAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return 0;
  }
  return Math.max(1, Math.round((end - start) / 60000));
}
