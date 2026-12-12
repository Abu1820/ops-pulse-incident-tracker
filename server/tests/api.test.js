import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';

let mongoServer;
let app;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
}, 300000);

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

async function registerTestUser(overrides = {}) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Test SRE',
      email: 'sre@opspulse.dev',
      password: 'Password!123',
      role: 'sre',
      ...overrides,
    });
  return res.body;
}

describe('OpsPulse API integration tests', () => {
  it('returns healthy status from GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('registers, logs in, rejects duplicate emails, and protects /api/auth/me', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const created = await registerTestUser();
    expect(created.token).toBeTruthy();
    expect(created.user.email).toBe('sre@opspulse.dev');
    expect(created.user.passwordHash).toBeUndefined();

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Duplicate',
      email: 'sre@opspulse.dev',
      password: 'Password!123',
    });
    expect(dup.status).toBe(409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'sre@opspulse.dev',
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'sre@opspulse.dev',
      password: 'Password!123',
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.token).toBeTruthy();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${goodLogin.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('sre@opspulse.dev');
  });

  it('enforces validation and full incident + runbook lifecycle workflows', async () => {
    const unauthCreate = await request(app).post('/api/incidents').send({
      title: 'Unauthenticated outage',
      summary: 'Should be blocked by auth middleware.',
      service: 'api-gateway',
    });
    expect(unauthCreate.status).toBe(401);

    const { token } = await registerTestUser();
    const authHeader = { Authorization: `Bearer ${token}` };

    // Create a runbook
    const rbRes = await request(app)
      .post('/api/runbooks')
      .set(authHeader)
      .send({
        title: 'API Gateway 502 Recovery',
        service: 'api-gateway',
        severityTarget: 'P1',
        triggerSymptoms: 'HTTP 502 error rate exceeds 2% across ingress pods',
        steps: [
          { order: 2, title: 'Rollback deployment', command: 'kubectl rollout undo deploy/api' },
          { order: 1, title: 'Check pod status', command: 'kubectl get pods' },
        ],
      });
    expect(rbRes.status).toBe(201);
    expect(rbRes.body.runbook.steps[0].title).toBe('Check pod status');
    const runbookId = rbRes.body.runbook.id;

    // Reject invalid incident payload
    const badInc = await request(app)
      .post('/api/incidents')
      .set(authHeader)
      .send({
        title: 'Bad',
        summary: 'Too short',
        service: 'api-gateway',
      });
    expect(badInc.status).toBe(400);
    expect(badInc.body.error.details.length).toBeGreaterThan(0);

    // Create valid incident linked to runbook
    const incRes = await request(app)
      .post('/api/incidents')
      .set(authHeader)
      .send({
        title: 'Ingress 502 spike in eu-west',
        summary: 'Synthetic monitors report 4% 502 responses after release.',
        service: 'api-gateway',
        environment: 'prod',
        severity: 'P1',
        tags: ['Ingress', 'K8s'],
        runbookId,
      });
    expect(incRes.status).toBe(201);
    const incident = incRes.body.incident;
    expect(incident.incidentKey).toBe('INC-101');
    expect(incident.tags).toEqual(['ingress', 'k8s']);
    expect(incident.runbook.title).toBe('API Gateway 502 Recovery');

    // Toggle runbook step #1
    const stepRes = await request(app)
      .patch(`/api/incidents/${incident.id}/runbook-steps`)
      .set(authHeader)
      .send({ stepOrder: 1, completed: true });
    expect(stepRes.status).toBe(200);
    expect(stepRes.body.incident.completedRunbookSteps).toEqual([1]);

    // Add timeline note
    const noteRes = await request(app)
      .post(`/api/incidents/${incident.id}/timeline`)
      .set(authHeader)
      .send({ message: 'Confirmed OOMKilled in two pods.' });
    expect(noteRes.status).toBe(201);
    expect(noteRes.body.incident.timeline.some((t) => t.message.includes('OOMKilled'))).toBe(true);

    // Transition open -> resolved
    const resolveRes = await request(app)
      .patch(`/api/incidents/${incident.id}/status`)
      .set(authHeader)
      .send({
        status: 'resolved',
        note: 'Rolled back deployment.',
        rootCause: 'Memory limit regression in v2.14',
        resolutionNotes: 'Rolled back to v2.13',
      });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.incident.status).toBe('resolved');
    expect(resolveRes.body.incident.durationMinutes).toBeGreaterThanOrEqual(1);

    // Reject invalid transition resolved -> open
    const invalidTransition = await request(app)
      .patch(`/api/incidents/${incident.id}/status`)
      .set(authHeader)
      .send({ status: 'open', note: 'Trying invalid skip' });
    expect(invalidTransition.status).toBe(400);

    // Reject reopening without reason
    const reopenNoNote = await request(app)
      .patch(`/api/incidents/${incident.id}/status`)
      .set(authHeader)
      .send({ status: 'investigating', note: '' });
    expect(reopenNoNote.status).toBe(400);

    // Allow reopening with note
    const reopenWithNote = await request(app)
      .patch(`/api/incidents/${incident.id}/status`)
      .set(authHeader)
      .send({ status: 'investigating', note: '502s recurred after traffic surge' });
    expect(reopenWithNote.status).toBe(200);
    expect(reopenWithNote.body.incident.resolvedAt).toBeNull();

    // Verify metrics aggregation
    const metricsRes = await request(app).get('/api/incidents/metrics');
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.metrics.totalIncidents).toBe(1);
    expect(metricsRes.body.metrics.criticalOpen).toBe(1);
    expect(metricsRes.body.metrics.highPriorityOpen).toBe(1);
    expect(metricsRes.body.metrics.runbookCoveragePct).toBe(100);

    // Deleting runbook unlinks it from the incident
    const delRb = await request(app)
      .delete(`/api/runbooks/${runbookId}`)
      .set(authHeader);
    expect(delRb.status).toBe(200);

    const afterDel = await request(app).get(`/api/incidents/${incident.id}`);
    expect(afterDel.body.incident.runbookId).toBeNull();
  });
});
