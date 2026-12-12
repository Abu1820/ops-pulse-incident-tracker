import { Download } from 'lucide-react';
import { downloadIncidentsCsv } from '../utils/csvExport.js';
import { formatDateTime, formatDuration, formatStatusLabel } from '../utils/formatters.js';

export function IncidentTable({
  incidents,
  services,
  filters,
  onFilterChange,
  onResetFilters,
  onSelectIncident,
  loading,
}) {
  return (
    <section aria-label="Incident queue" className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <search>
        <form
          className="filter-bar"
          onSubmit={(e) => e.preventDefault()}
          aria-label="Filter incidents"
        >
          <div className="field">
            <label htmlFor="filter-search">Search incidents</label>
            <input
              id="filter-search"
              name="search"
              type="search"
              placeholder="Key, title, service, tag..."
              spellCheck={false}
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              name="status"
              value={filters.status}
              onChange={(e) => onFilterChange('status', e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="active">Active (Non-resolved)</option>
              <option value="open">Open</option>
              <option value="investigating">Investigating</option>
              <option value="mitigated">Mitigated</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-severity">Severity</label>
            <select
              id="filter-severity"
              name="severity"
              value={filters.severity}
              onChange={(e) => onFilterChange('severity', e.target.value)}
            >
              <option value="">All severities</option>
              <option value="P1">P1 — Critical</option>
              <option value="P2">P2 — High</option>
              <option value="P3">P3 — Moderate</option>
              <option value="P4">P4 — Low</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-service">Service</label>
            <select
              id="filter-service"
              name="service"
              value={filters.service}
              onChange={(e) => onFilterChange('service', e.target.value)}
            >
              <option value="">All services</option>
              {services.map((svc) => (
                <option key={svc} value={svc}>
                  {svc}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-sort">Sort by</label>
            <select
              id="filter-sort"
              name="sort"
              value={filters.sort}
              onChange={(e) => onFilterChange('sort', e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="severity">Highest severity</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="btn" onClick={onResetFilters}>
              Reset
            </button>
            <button
              type="button"
              className="btn"
              disabled={incidents.length === 0}
              onClick={() => downloadIncidentsCsv(incidents)}
            >
              <Download size={15} aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </form>
      </search>

      {loading ? (
        <p aria-live="polite" style={{ margin: '1rem 0', color: 'var(--text-secondary)' }}>
          Loading incidents...
        </p>
      ) : incidents.length === 0 ? (
        <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          No incidents match the current filters.
        </div>
      ) : (
        <div tabIndex={0} role="region" aria-labelledby="incidents-table-caption" className="table-wrapper">
          <table className="incidents-table">
            <caption id="incidents-table-caption">
              Tracked Incidents ({incidents.length})
            </caption>
            <thead>
              <tr>
                <th scope="col">Key</th>
                <th scope="col">Incident</th>
                <th scope="col">Service</th>
                <th scope="col">Severity</th>
                <th scope="col">Status</th>
                <th scope="col">Assignee</th>
                <th scope="col">MTTR / Opened</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((incident) => (
                <tr key={incident.id}>
                  <th scope="row">{incident.incidentKey}</th>
                  <td data-label="Incident">
                    <button
                      type="button"
                      className="incident-title-btn"
                      onClick={() => onSelectIncident(incident)}
                    >
                      {incident.title}
                    </button>
                    {incident.tags?.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.3rem' }}>
                        {incident.tags.map((tag) => (
                          <span key={tag} className="tag-chip">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td data-label="Service">
                    <span>{incident.service}</span>{' '}
                    <span className="tag-chip">{incident.environment}</span>
                  </td>
                  <td data-label="Severity">
                    <span className={`badge badge-${incident.severity.toLowerCase()}`}>
                      {incident.severity}
                    </span>
                  </td>
                  <td data-label="Status">
                    <span className={`badge badge-${incident.status}`}>
                      {formatStatusLabel(incident.status)}
                    </span>
                  </td>
                  <td data-label="Assignee">{incident.assignee || 'Unassigned'}</td>
                  <td data-label="Opened">
                    {incident.status === 'resolved'
                      ? `Resolved (${formatDuration(incident.durationMinutes)})`
                      : formatDateTime(incident.createdAt)}
                  </td>
                  <td data-label="Action">
                    <button
                      type="button"
                      className="btn btn-sm"
                      aria-label={`Inspect ${incident.incidentKey}`}
                      onClick={() => onSelectIncident(incident)}
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
