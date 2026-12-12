import { formatDuration } from '../utils/formatters.js';

export function MetricsBar({ metrics }) {
  if (!metrics) return null;

  return (
    <section aria-label="Operational metrics" className="metrics-grid">
      <article className="metric-card">
        <span className="metric-label">Active Incidents</span>
        <strong className="metric-value">{metrics.activeIncidents}</strong>
        <span className="metric-foot">
          {metrics.byStatus?.open || 0} open · {metrics.byStatus?.investigating || 0} investigating
        </span>
      </article>

      <article className="metric-card">
        <span className="metric-label">Critical P1 Open</span>
        <strong className="metric-value" style={{ color: metrics.criticalOpen > 0 ? 'var(--p1-fg)' : undefined }}>
          {metrics.criticalOpen}
        </strong>
        <span className="metric-foot">{metrics.bySeverity?.P1 || 0} total P1 recorded</span>
      </article>

      <article className="metric-card">
        <span className="metric-label">High-Priority (P1 + P2) Open</span>
        <strong className="metric-value">
          {metrics.highPriorityOpen ?? metrics.criticalOpen ?? 0}
        </strong>
        <span className="metric-foot">Active incidents at P1 or P2 severity</span>
      </article>

      <article className="metric-card">
        <span className="metric-label">Average MTTR</span>
        <strong className="metric-value">{formatDuration(metrics.avgMttrMinutes)}</strong>
        <span className="metric-foot">{metrics.resolvedIncidents} resolved incidents</span>
      </article>

      <article className="metric-card">
        <span className="metric-label">Runbook Coverage</span>
        <strong className="metric-value">{metrics.runbookCoveragePct}%</strong>
        <span className="metric-foot">{metrics.totalRunbooks} runbooks in library</span>
      </article>
    </section>
  );
}
