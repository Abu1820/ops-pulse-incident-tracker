import { useCallback, useEffect, useState } from 'react';
import { BookOpen, LogIn, LogOut, Plus, ShieldAlert } from 'lucide-react';
import { api } from './api/client.js';
import { useAuth } from './context/AuthContext.jsx';
import { ThemeToggle } from './components/ThemeToggle.jsx';
import { MetricsBar } from './components/MetricsBar.jsx';
import { IncidentTable } from './components/IncidentTable.jsx';
import { IncidentFormDialog } from './components/IncidentFormDialog.jsx';
import { IncidentDetailDialog } from './components/IncidentDetailDialog.jsx';
import { RunbooksView } from './components/RunbooksView.jsx';
import { RunbookFormDialog } from './components/RunbookFormDialog.jsx';
import { AuthDialog } from './components/AuthDialog.jsx';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';

const INITIAL_FILTERS = {
  search: '',
  status: '',
  severity: '',
  service: '',
  sort: 'newest',
};

export function App() {
  const { user, logout, login } = useAuth();
  const [activeTab, setActiveTab] = useState('incidents');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [incidents, setIncidents] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [runbooks, setRunbooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [incidentFormOpen, setIncidentFormOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);

  const [runbookFormOpen, setRunbookFormOpen] = useState(false);
  const [editingRunbook, setEditingRunbook] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const notify = useCallback((message) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    document.title =
      activeTab === 'incidents'
        ? 'Incident Queue | OpsPulse'
        : 'Runbook Library | OpsPulse';
  }, [activeTab]);

  const loadAllData = useCallback(async () => {
    setApiError('');
    try {
      const [incidentsRes, metricsRes, runbooksRes] = await Promise.all([
        api.incidents.list(filters),
        api.incidents.metrics(),
        api.runbooks.list(),
      ]);
      setIncidents(incidentsRes.incidents);
      setMetrics(metricsRes.metrics);
      setRunbooks(runbooksRes.runbooks);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveIncident = async (payload) => {
    if (editingIncident) {
      const res = await api.incidents.update(editingIncident.id, payload);
      setSelectedIncident(res.incident);
      notify(`Updated ${res.incident.incidentKey}.`);
    } else {
      const res = await api.incidents.create(payload);
      notify(`Opened ${res.incident.incidentKey}.`);
    }
    setEditingIncident(null);
    await loadAllData();
  };

  const handleTransitionStatus = async (incidentId, payload) => {
    const res = await api.incidents.updateStatus(incidentId, payload);
    setSelectedIncident(res.incident);
    notify(`Status updated to ${res.incident.status}.`);
    await loadAllData();
  };

  const handleAddNote = async (incidentId, message) => {
    const res = await api.incidents.addTimelineNote(incidentId, message);
    setSelectedIncident(res.incident);
    notify('Timeline note added.');
    await loadAllData();
  };

  const handleToggleRunbookStep = async (incidentId, stepOrder, completed) => {
    const res = await api.incidents.toggleRunbookStep(incidentId, stepOrder, completed);
    setSelectedIncident(res.incident);
    await loadAllData();
  };

  const handleSaveRunbook = async (payload) => {
    if (editingRunbook) {
      await api.runbooks.update(editingRunbook.id, payload);
      notify('Runbook updated.');
    } else {
      await api.runbooks.create(payload);
      notify('Runbook created.');
    }
    setEditingRunbook(null);
    await loadAllData();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      if (deleteTarget.type === 'incident') {
        await api.incidents.remove(deleteTarget.item.id);
        setSelectedIncident(null);
        notify(`Deleted ${deleteTarget.item.incidentKey}.`);
      } else {
        await api.runbooks.remove(deleteTarget.item.id);
        notify(`Deleted runbook "${deleteTarget.item.title}".`);
      }
      setDeleteTarget(null);
      await loadAllData();
    } catch (err) {
      setApiError(err.message);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleQuickDemoSignIn = async () => {
    try {
      await login({ email: 'demo@opspulse.dev', password: 'OpsPulse!2026' });
      notify('Signed in as Demo SRE.');
    } catch (err) {
      setApiError(err.message);
    }
  };

  const openNewIncident = () => {
    if (!user) {
      setAuthDialogOpen(true);
      return;
    }
    setEditingIncident(null);
    setIncidentFormOpen(true);
  };

  const openNewRunbook = () => {
    if (!user) {
      setAuthDialogOpen(true);
      return;
    }
    setEditingRunbook(null);
    setRunbookFormOpen(true);
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <header className="site-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              OP
            </span>
            <div>
              <span className="brand-title">OpsPulse</span>
              <span className="brand-subtitle">Incident &amp; Runbook Command Center</span>
            </div>
          </div>

          <nav aria-label="Primary" className="nav-tabs">
            <button
              type="button"
              className="btn btn-sm btn-tab"
              aria-current={activeTab === 'incidents' ? 'page' : undefined}
              onClick={() => setActiveTab('incidents')}
            >
              <ShieldAlert size={16} aria-hidden="true" />
              Incidents
            </button>
            <button
              type="button"
              className="btn btn-sm btn-tab"
              aria-current={activeTab === 'runbooks' ? 'page' : undefined}
              onClick={() => setActiveTab('runbooks')}
            >
              <BookOpen size={16} aria-hidden="true" />
              Runbooks
            </button>
          </nav>

          <div className="header-actions">
            <ThemeToggle />
            {user ? (
              <>
                <span className="tag-chip">{user.name}</span>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    logout();
                    notify('Signed out.');
                  }}
                >
                  <LogOut size={15} aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setAuthDialogOpen(true)}
              >
                <LogIn size={15} aria-hidden="true" />
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="main-container">
        <div className="page-title-row">
          <div>
            <h1 id="main-content" tabIndex={-1}>
              {activeTab === 'incidents' ? 'Production Incident Queue' : 'SRE Runbook Library'}
            </h1>
            <p className="page-subtitle">
              {activeTab === 'incidents'
                ? 'Triage active outages, enforce response workflows, and track MTTR.'
                : 'Standardized diagnostic commands, remediation steps, and rollback plans.'}
            </p>
          </div>

          {activeTab === 'incidents' ? (
            <button type="button" className="btn btn-primary" onClick={openNewIncident}>
              <Plus size={16} aria-hidden="true" />
              Report Incident
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={openNewRunbook}>
              <Plus size={16} aria-hidden="true" />
              New Runbook
            </button>
          )}
        </div>

        {!user && (
          <div className="alert-banner alert-info">
            <span>
              Viewing in read-only mode. Sign in as Demo SRE to create incidents, update statuses, or execute runbooks.
            </span>
            <button type="button" className="btn btn-sm btn-primary" onClick={handleQuickDemoSignIn}>
              One-Click Demo SRE Login
            </button>
          </div>
        )}

        {apiError && (
          <div role="alert" className="alert-banner alert-error">
            {apiError}
          </div>
        )}

        <MetricsBar metrics={metrics} />

        {activeTab === 'incidents' ? (
          <IncidentTable
            incidents={incidents}
            services={metrics?.services || []}
            filters={filters}
            onFilterChange={handleFilterChange}
            onResetFilters={() => setFilters(INITIAL_FILTERS)}
            onSelectIncident={(inc) => setSelectedIncident(inc)}
            loading={loading}
          />
        ) : (
          <RunbooksView
            runbooks={runbooks}
            isAuthenticated={Boolean(user)}
            onRequireAuth={() => setAuthDialogOpen(true)}
            onEdit={(rb) => {
              setEditingRunbook(rb);
              setRunbookFormOpen(true);
            }}
            onDeleteRequest={(rb) => setDeleteTarget({ type: 'runbook', item: rb })}
          />
        )}
      </main>

      <footer className="site-footer">
        OpsPulse MERN Assessment · MongoDB + Express + React + Node.js
      </footer>

      <AuthDialog
        open={authDialogOpen}
        onClose={() => setAuthDialogOpen(false)}
        onSuccess={notify}
      />

      <IncidentFormDialog
        open={incidentFormOpen}
        onClose={() => {
          setIncidentFormOpen(false);
          setEditingIncident(null);
        }}
        initialIncident={editingIncident}
        runbooks={runbooks}
        onSubmit={handleSaveIncident}
      />

      <IncidentDetailDialog
        incident={selectedIncident}
        open={Boolean(selectedIncident)}
        onClose={() => setSelectedIncident(null)}
        isAuthenticated={Boolean(user)}
        onRequireAuth={() => setAuthDialogOpen(true)}
        onEdit={(inc) => {
          setSelectedIncident(null);
          setEditingIncident(inc);
          setIncidentFormOpen(true);
        }}
        onDeleteRequest={(inc) => setDeleteTarget({ type: 'incident', item: inc })}
        onTransitionStatus={handleTransitionStatus}
        onAddNote={handleAddNote}
        onToggleRunbookStep={handleToggleRunbookStep}
      />

      <RunbookFormDialog
        open={runbookFormOpen}
        onClose={() => {
          setRunbookFormOpen(false);
          setEditingRunbook(null);
        }}
        initialRunbook={editingRunbook}
        onSubmit={handleSaveRunbook}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={
          deleteTarget?.type === 'incident'
            ? `Delete ${deleteTarget.item.incidentKey}?`
            : 'Delete runbook?'
        }
        message={
          deleteTarget?.type === 'incident'
            ? `This will permanently remove incident "${deleteTarget.item.title}" and its timeline.`
            : `This will permanently delete "${deleteTarget?.item?.title}" and unlink it from any incidents.`
        }
        confirmLabel="Confirm Delete"
        busy={deleteBusy}
        onConfirm={handleConfirmDelete}
      />

      <div aria-live="polite" className={toastMessage ? 'toast-banner' : 'visually-hidden'}>
        {toastMessage}
      </div>
    </div>
  );
}

export default App;
