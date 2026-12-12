import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ModalDialog } from './ModalDialog.jsx';

const emptyStep = (order) => ({
  order,
  title: '',
  command: '',
  expectedOutcome: '',
});

export function RunbookFormDialog({ open, onClose, initialRunbook, onSubmit }) {
  const isEditing = Boolean(initialRunbook);
  const [title, setTitle] = useState('');
  const [service, setService] = useState('');
  const [severityTarget, setSeverityTarget] = useState('P2');
  const [triggerSymptoms, setTriggerSymptoms] = useState('');
  const [rollbackPlan, setRollbackPlan] = useState('');
  const [ownerName, setOwnerName] = useState('Platform SRE');
  const [steps, setSteps] = useState([emptyStep(1)]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialRunbook) {
      setTitle(initialRunbook.title || '');
      setService(initialRunbook.service || '');
      setSeverityTarget(initialRunbook.severityTarget || 'P2');
      setTriggerSymptoms(initialRunbook.triggerSymptoms || '');
      setRollbackPlan(initialRunbook.rollbackPlan || '');
      setOwnerName(initialRunbook.ownerName || 'Platform SRE');
      setSteps(
        initialRunbook.steps?.length
          ? initialRunbook.steps.map((s, idx) => ({
              order: idx + 1,
              title: s.title || '',
              command: s.command || '',
              expectedOutcome: s.expectedOutcome || '',
            }))
          : [emptyStep(1)]
      );
    } else {
      setTitle('');
      setService('');
      setSeverityTarget('P2');
      setTriggerSymptoms('');
      setRollbackPlan('');
      setOwnerName('Platform SRE');
      setSteps([emptyStep(1)]);
    }
  }, [open, initialRunbook]);

  const updateStep = (index, field, value) => {
    setSteps((prev) =>
      prev.map((step, idx) => (idx === index ? { ...step, [field]: value } : step))
    );
  };

  const removeStep = (index) => {
    setSteps((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((step, idx) => ({ ...step, order: idx + 1 }))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        title,
        service,
        severityTarget,
        triggerSymptoms,
        rollbackPlan,
        ownerName,
        steps: steps.map((s, idx) => ({ ...s, order: idx + 1 })),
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
      title={isEditing ? 'Edit Runbook' : 'Create Remediation Runbook'}
    >
      {error && (
        <div role="alert" className="alert-banner alert-error">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="field" style={{ gap: '0.9rem' }}>
        <div className="field">
          <label htmlFor="rb-title">Runbook title *</label>
          <input
            id="rb-title"
            type="text"
            required
            minLength={3}
            maxLength={140}
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <span className="error-msg">Error: Title must be at least 3 characters.</span>
        </div>

        <div className="two-col-grid">
          <div className="field">
            <label htmlFor="rb-service">Target service *</label>
            <input
              id="rb-service"
              type="text"
              required
              minLength={2}
              value={service}
              onChange={(e) => setService(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="rb-severity">Target severity</label>
            <select
              id="rb-severity"
              value={severityTarget}
              onChange={(e) => setSeverityTarget(e.target.value)}
            >
              <option value="P1">P1 — Critical</option>
              <option value="P2">P2 — High</option>
              <option value="P3">P3 — Moderate</option>
              <option value="P4">P4 — Low</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="rb-symptoms">Trigger symptoms *</label>
          <textarea
            id="rb-symptoms"
            required
            minLength={5}
            value={triggerSymptoms}
            onChange={(e) => setTriggerSymptoms(e.target.value)}
          />
          <span className="error-msg">Error: Describe the symptoms that trigger this runbook.</span>
        </div>

        <fieldset className="radio-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <legend>Remediation steps ({steps.length})</legend>
          {steps.map((step, index) => (
            <div
              key={index}
              style={{
                padding: '0.75rem',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Step {index + 1}</strong>
                {steps.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => removeStep(index)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Remove
                  </button>
                )}
              </div>

              <div className="field">
                <label htmlFor={`rb-step-title-${index}`}>Action title *</label>
                <input
                  id={`rb-step-title-${index}`}
                  type="text"
                  required
                  minLength={2}
                  value={step.title}
                  onChange={(e) => updateStep(index, 'title', e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor={`rb-step-cmd-${index}`}>CLI command (optional)</label>
                <input
                  id={`rb-step-cmd-${index}`}
                  type="text"
                  value={step.command}
                  onChange={(e) => updateStep(index, 'command', e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor={`rb-step-outcome-${index}`}>Expected outcome (optional)</label>
                <input
                  id={`rb-step-outcome-${index}`}
                  type="text"
                  value={step.expectedOutcome}
                  onChange={(e) => updateStep(index, 'expectedOutcome', e.target.value)}
                />
              </div>
            </div>
          ))}

          <div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setSteps((prev) => [...prev, emptyStep(prev.length + 1)])}
            >
              <Plus size={14} aria-hidden="true" />
              Add step
            </button>
          </div>
        </fieldset>

        <div className="two-col-grid">
          <div className="field">
            <label htmlFor="rb-rollback">Rollback plan</label>
            <input
              id="rb-rollback"
              type="text"
              value={rollbackPlan}
              onChange={(e) => setRollbackPlan(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="rb-owner">Owning team</label>
            <input
              id="rb-owner"
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
            />
          </div>
        </div>

        <div className="dialog-footer" style={{ width: '100%' }}>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEditing ? 'Save Runbook' : 'Create Runbook'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
