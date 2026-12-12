import { useEffect, useState } from 'react';
import { ModalDialog } from './ModalDialog.jsx';

const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];
const ENVIRONMENTS = ['prod', 'staging', 'dev'];

export function IncidentFormDialog({ open, onClose, initialIncident, runbooks, onSubmit }) {
  const isEditing = Boolean(initialIncident);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [service, setService] = useState('');
  const [environment, setEnvironment] = useState('prod');
  const [severity, setSeverity] = useState('P2');
  const [assignee, setAssignee] = useState('Abdul Majeed');
  const [tagsText, setTagsText] = useState('');
  const [runbookId, setRunbookId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialIncident) {
      setTitle(initialIncident.title || '');
      setSummary(initialIncident.summary || '');
      setService(initialIncident.service || '');
      setEnvironment(initialIncident.environment || 'prod');
      setSeverity(initialIncident.severity || 'P2');
      setAssignee(initialIncident.assignee || 'Unassigned');
      setTagsText((initialIncident.tags || []).join(', '));
      setRunbookId(initialIncident.runbookId || initialIncident.runbook?.id || '');
    } else {
      setTitle('');
      setSummary('');
      setService('');
      setEnvironment('prod');
      setSeverity('P2');
      setAssignee('Abdul Majeed');
      setTagsText('');
      setRunbookId('');
    }
  }, [open, initialIncident]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const tags = tagsText
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 8);

    try {
      await onSubmit({
        title,
        summary,
        service,
        environment,
        severity,
        assignee: assignee.trim() || 'Unassigned',
        tags,
        runbookId: runbookId || null,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={isEditing ? `Edit ${initialIncident.incidentKey}` : 'Report New Incident'}
    >
      {error && (
        <div role="alert" className="alert-banner alert-error">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="field" style={{ gap: '0.9rem' }}>
        <div className="field">
          <label htmlFor="inc-title">Incident title *</label>
          <span id="inc-title-hint" className="hint">Concise symptom summary (4–160 characters).</span>
          <input
            id="inc-title"
            name="title"
            type="text"
            required
            minLength={4}
            maxLength={160}
            autoFocus
            aria-describedby="inc-title-hint"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <span className="error-msg">Error: Title must be between 4 and 160 characters.</span>
        </div>

        <div className="two-col-grid">
          <div className="field">
            <label htmlFor="inc-service">Affected service *</label>
            <input
              id="inc-service"
              name="service"
              type="text"
              required
              minLength={2}
              maxLength={80}
              placeholder="e.g. api-gateway"
              value={service}
              onChange={(e) => setService(e.target.value)}
            />
            <span className="error-msg">Error: Provide the affected service name.</span>
          </div>

          <div className="field">
            <label htmlFor="inc-assignee">Assignee</label>
            <input
              id="inc-assignee"
              name="assignee"
              type="text"
              maxLength={80}
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            />
          </div>
        </div>

        <div className="two-col-grid">
          <fieldset className="radio-group">
            <legend>Severity</legend>
            <div className="radio-row">
              {SEVERITIES.map((sev) => (
                <label key={sev} className="radio-pill">
                  <input
                    type="radio"
                    name="severity"
                    value={sev}
                    checked={severity === sev}
                    onChange={() => setSeverity(sev)}
                  />
                  <span>{sev}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="radio-group">
            <legend>Environment</legend>
            <div className="radio-row">
              {ENVIRONMENTS.map((envOpt) => (
                <label key={envOpt} className="radio-pill">
                  <input
                    type="radio"
                    name="environment"
                    value={envOpt}
                    checked={environment === envOpt}
                    onChange={() => setEnvironment(envOpt)}
                  />
                  <span>{envOpt}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="field">
          <label htmlFor="inc-summary">Impact & diagnostic summary *</label>
          <span id="inc-summary-hint" className="hint">At least 10 characters describing impact or alert context.</span>
          <textarea
            id="inc-summary"
            name="summary"
            required
            minLength={10}
            maxLength={2000}
            aria-describedby="inc-summary-hint"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
          <span className="error-msg">Error: Summary must be at least 10 characters.</span>
        </div>

        <div className="two-col-grid">
          <div className="field">
            <label htmlFor="inc-runbook">Linked Runbook</label>
            <select
              id="inc-runbook"
              name="runbookId"
              value={runbookId}
              onChange={(e) => setRunbookId(e.target.value)}
            >
              <option value="">No runbook attached</option>
              {runbooks.map((rb) => (
                <option key={rb.id} value={rb.id}>
                  [{rb.service}] {rb.title}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="inc-tags">Tags (comma-separated)</label>
            <input
              id="inc-tags"
              name="tags"
              type="text"
              placeholder="k8s, ingress, latency"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
            />
          </div>
        </div>

        <div className="dialog-footer" style={{ width: '100%' }}>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Open Incident'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
