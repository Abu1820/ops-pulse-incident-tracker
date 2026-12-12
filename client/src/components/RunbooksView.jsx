import { Pencil, Trash2 } from 'lucide-react';

export function RunbooksView({ runbooks, onEdit, onDeleteRequest, isAuthenticated, onRequireAuth }) {
  if (runbooks.length === 0) {
    return (
      <div className="panel" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
        No runbooks created yet. Add one to standardize incident remediation.
      </div>
    );
  }

  return (
    <section aria-label="Runbook library" className="runbooks-grid">
      {runbooks.map((rb) => (
        <article key={rb.id} className="runbook-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
            <div>
              <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                <span className={`badge badge-${rb.severityTarget.toLowerCase()}`}>{rb.severityTarget}</span>
                <span className="tag-chip">{rb.service}</span>
                <span className="tag-chip">{rb.ownerName}</span>
              </div>
              <h2>{rb.title}</h2>
            </div>

            <div style={{ display: 'flex', gap: '0.35rem' }}>
              <button
                type="button"
                className="btn btn-sm"
                aria-label={`Edit ${rb.title}`}
                onClick={() => (isAuthenticated ? onEdit(rb) : onRequireAuth())}
              >
                <Pencil size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                aria-label={`Delete ${rb.title}`}
                onClick={() => (isAuthenticated ? onDeleteRequest(rb) : onRequireAuth())}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            <strong>Symptoms:</strong> {rb.triggerSymptoms}
          </p>

          <ol style={{ margin: 0, paddingInlineStart: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {rb.steps?.map((step) => (
              <li key={step.order} style={{ fontSize: '0.88rem' }}>
                <strong>{step.title}</strong>
                {step.command && <pre className="code-snippet">{step.command}</pre>}
              </li>
            ))}
          </ol>

          {rb.rollbackPlan && (
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              <strong>Rollback:</strong> {rb.rollbackPlan}
            </p>
          )}
        </article>
      ))}
    </section>
  );
}
