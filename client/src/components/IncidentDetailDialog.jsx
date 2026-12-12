import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { ModalDialog } from './ModalDialog.jsx';
import { ALLOWED_TRANSITIONS, formatDateTime, formatDuration, formatStatusLabel } from '../utils/formatters.js';

export function IncidentDetailDialog({
  incident,
  open,
  onClose,
  onEdit,
  onDeleteRequest,
  onTransitionStatus,
  onAddNote,
  onToggleRunbookStep,
  isAuthenticated,
  onRequireAuth,
}) {
  const [nextStatus, setNextStatus] = useState('investigating');
  const [statusNote, setStatusNote] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!incident) return;
    const allowed = ALLOWED_TRANSITIONS[incident.status] || [];
    setNextStatus(allowed[0] || incident.status);
    setStatusNote('');
    setRootCause(incident.rootCause || '');
    setResolutionNotes(incident.resolutionNotes || '');
    setNoteInput('');
    setError('');
  }, [incident]);

  if (!incident) return null;

  const allowedNext = ALLOWED_TRANSITIONS[incident.status] || [];
  const runbook = incident.runbook;

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onTransitionStatus(incident.id, {
        status: nextStatus,
        note: statusNote,
        rootCause: nextStatus === 'resolved' ? rootCause : undefined,
        resolutionNotes: nextStatus === 'resolved' ? resolutionNotes : undefined,
      });
      setStatusNote('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    if (!noteInput.trim()) return;
    setError('');
    setBusy(true);
    try {
      await onAddNote(incident.id, noteInput.trim());
      setNoteInput('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStepToggle = async (stepOrder, checked) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setError('');
    try {
      await onToggleRunbookStep(incident.id, stepOrder, checked);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`${incident.incidentKey}: ${incident.title}`}
    >
      {error && (
        <div role="alert" className="alert-banner alert-error">
          {error}
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <span className={`badge badge-${incident.severity.toLowerCase()}`}>{incident.severity}</span>
          <span className={`badge badge-${incident.status}`}>{formatStatusLabel(incident.status)}</span>
          <span className="tag-chip">{incident.service}</span>
          <span className="tag-chip">{incident.environment}</span>
          <span className="tag-chip">Assignee: {incident.assignee || 'Unassigned'}</span>
          {incident.status === 'resolved' && (
            <span className="tag-chip">MTTR: {formatDuration(incident.durationMinutes)}</span>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => (isAuthenticated ? onEdit(incident) : onRequireAuth())}
          >
            <Pencil size={14} aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={() => (isAuthenticated ? onDeleteRequest(incident) : onRequireAuth())}
          >
            <Trash2 size={14} aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>

      <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{incident.summary}</p>

      {incident.status === 'resolved' && (incident.rootCause || incident.resolutionNotes) && (
        <div className="panel" style={{ padding: '0.85rem', background: 'var(--bg-elevated)' }}>
          {incident.rootCause && (
            <p style={{ margin: '0 0 0.35rem' }}>
              <strong>Root Cause:</strong> {incident.rootCause}
            </p>
          )}
          {incident.resolutionNotes && (
            <p style={{ margin: 0 }}>
              <strong>Resolution:</strong> {incident.resolutionNotes}
            </p>
          )}
        </div>
      )}

      {/* Status Workflow Transition */}
      <form onSubmit={handleStatusSubmit} className="panel" style={{ padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <strong>Transition Workflow Status</strong>
        <div className="two-col-grid">
          <div className="field">
            <label htmlFor="detail-next-status">Next status</label>
            <select
              id="detail-next-status"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
            >
              {allowedNext.map((st) => (
                <option key={st} value={st}>
                  {formatStatusLabel(st)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="detail-status-note">
              Transition note {incident.status === 'resolved' ? '(required to reopen)' : '(optional)'}
            </label>
            <input
              id="detail-status-note"
              type="text"
              placeholder="Reason or mitigation summary..."
              required={incident.status === 'resolved'}
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
            />
          </div>
        </div>

        {nextStatus === 'resolved' && (
          <div className="two-col-grid">
            <div className="field">
              <label htmlFor="detail-root-cause">Root cause</label>
              <input
                id="detail-root-cause"
                type="text"
                placeholder="What triggered the incident?"
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="detail-resolution">Resolution notes</label>
              <input
                id="detail-resolution"
                type="text"
                placeholder="How was service restored?"
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
              />
            </div>
          </div>
        )}

        <div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
            Update Status
          </button>
        </div>
      </form>

      {/* Interactive Runbook Checklist */}
      {runbook && (
        <section aria-label="Linked runbook checklist" style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>Runbook: {runbook.title}</strong>
            <span className="tag-chip">
              {incident.completedRunbookSteps?.length || 0} / {runbook.steps?.length || 0} steps done
            </span>
          </div>
          {runbook.steps?.map((step) => {
            const checked = incident.completedRunbookSteps?.includes(step.order) || false;
            const stepId = `rb-step-${incident.id}-${step.order}`;
            return (
              <div key={step.order} className="checklist-item">
                <input
                  id={stepId}
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => handleStepToggle(step.order, e.target.checked)}
                />
                <div style={{ flex: 1 }}>
                  <label htmlFor={stepId} style={{ fontWeight: 600, cursor: 'pointer' }}>
                    {step.order}. {step.title}
                  </label>
                  {step.command && <pre className="code-snippet">{step.command}</pre>}
                  {step.expectedOutcome && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                      Expected: {step.expectedOutcome}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Timeline & Investigation Notes */}
      <section aria-label="Incident timeline" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        <strong>Investigation Timeline ({incident.timeline?.length || 0})</strong>
        <form onSubmit={handleAddNote} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
          <div className="field" style={{ flex: 1 }}>
            <label htmlFor="timeline-note-input">Add timeline note</label>
            <input
              id="timeline-note-input"
              type="text"
              minLength={2}
              placeholder="Log findings, metrics observed, or handoff notes..."
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn" disabled={busy || !noteInput.trim()}>
            Add Note
          </button>
        </form>

        <ul className="timeline-list">
          {[...(incident.timeline || [])].reverse().map((entry) => (
            <li key={entry._id || `${entry.createdAt}-${entry.message}`} className="timeline-item">
              <div className="timeline-meta">
                <span>
                  <strong>{entry.authorName}</strong> · {entry.type.replace('_', ' ')}
                </span>
                <span>{formatDateTime(entry.createdAt)}</span>
              </div>
              <div>{entry.message}</div>
            </li>
          ))}
        </ul>
      </section>
    </ModalDialog>
  );
}
