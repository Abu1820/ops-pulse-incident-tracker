import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext.jsx';
import { App } from '../App.jsx';
import { buildIncidentsCsv } from '../utils/csvExport.js';

const mockIncidents = [
  {
    id: 'inc1',
    incidentKey: 'INC-101',
    title: 'Ingress 502 spike',
    summary: 'Elevated 502 responses on eu-west ingress',
    service: 'api-gateway',
    environment: 'prod',
    severity: 'P1',
    status: 'investigating',
    assignee: 'Abdul Majeed',
    tags: ['ingress', 'k8s'],
    createdAt: '2026-12-12T05:00:00.000Z',
    timeline: [],
    completedRunbookSteps: [],
  },
];

const mockMetrics = {
  totalIncidents: 1,
  activeIncidents: 1,
  criticalOpen: 1,
  highPriorityOpen: 1,
  resolvedIncidents: 0,
  avgMttrMinutes: null,
  runbookCoveragePct: 100,
  totalRunbooks: 1,
  byStatus: { open: 0, investigating: 1, mitigated: 0, resolved: 0 },
  bySeverity: { P1: 1, P2: 0, P3: 0, P4: 0 },
  services: ['api-gateway'],
};

const mockRunbooks = [
  {
    id: 'rb1',
    title: 'Kubernetes Ingress 502 Recovery',
    service: 'api-gateway',
    severityTarget: 'P1',
    triggerSymptoms: 'HTTP 502 spike > 2%',
    ownerName: 'Platform SRE',
    steps: [{ order: 1, title: 'Check pods', command: 'kubectl get pods' }],
  },
];

function createFetchMock() {
  return vi.fn(async (url, options = {}) => {
    const path = String(url);
    if (path.includes('/api/incidents/metrics')) {
      return { ok: true, json: async () => ({ metrics: mockMetrics }) };
    }
    if (path.includes('/api/incidents')) {
      const searchMatch = path.includes('search=billing');
      return {
        ok: true,
        json: async () => ({ incidents: searchMatch ? [] : mockIncidents }),
      };
    }
    if (path.includes('/api/runbooks')) {
      return { ok: true, json: async () => ({ runbooks: mockRunbooks }) };
    }
    if (path.includes('/api/auth/login') && options.method === 'POST') {
      return {
        ok: true,
        json: async () => ({
          token: 'fake-jwt-token',
          user: { id: 'u1', name: 'Abdul Majeed (Demo SRE)', email: 'demo@opspulse.dev', role: 'sre' },
        }),
      };
    }
    return { ok: true, json: async () => ({}) };
  });
}

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('OpsPulse App UI', () => {
  it('renders metrics, incident table, and switches to runbooks tab', async () => {
    globalThis.fetch = createFetchMock();

    render(
      <AuthProvider>
        <App />
      </AuthProvider>
    );

    expect(await screen.findByText('Ingress 502 spike')).toBeInTheDocument();
    expect(screen.getByText('INC-101')).toBeInTheDocument();
    expect(screen.getByText('High-Priority (P1 + P2) Open')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /runbooks/i }));
    expect(await screen.findByText('Kubernetes Ingress 502 Recovery')).toBeInTheDocument();
  });

  it('supports one-click Demo SRE login from banner', async () => {
    globalThis.fetch = createFetchMock();

    render(
      <AuthProvider>
        <App />
      </AuthProvider>
    );

    const demoBtn = await screen.findByRole('button', { name: /one-click demo sre login/i });
    fireEvent.click(demoBtn);

    await waitFor(() => {
      expect(screen.getByText('Abdul Majeed (Demo SRE)')).toBeInTheDocument();
    });
  });

  it('builds RFC-4180 CSV output with proper comma/quote escaping', () => {
    const csv = buildIncidentsCsv([
      {
        incidentKey: 'INC-101',
        title: 'Ingress "502", burst',
        service: 'api-gateway',
        environment: 'prod',
        severity: 'P1',
        status: 'investigating',
        assignee: 'Abdul Majeed',
        durationMinutes: null,
        tags: ['ingress', 'k8s'],
        createdAt: '2026-12-12T05:00:00.000Z',
      },
    ]);
    expect(csv).toContain('Key,Title,Service,Environment,Severity,Status,Assignee,MTTR (min),Tags,Created At');
    expect(csv).toContain('"Ingress ""502"", burst"');
    expect(csv).toContain('ingress; k8s');
  });
});
