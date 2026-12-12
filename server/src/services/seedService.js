import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Runbook } from '../models/Runbook.js';
import { Counter, Incident } from '../models/Incident.js';

export const DEMO_CREDENTIALS = Object.freeze({
  email: 'demo@opspulse.dev',
  password: 'OpsPulse!2026',
});

/**
 * Populate realistic DevOps incidents, runbooks, and a demo SRE account
 * only when the database is empty.
 */
export async function seedDemoDatabase() {
  const [userCount, runbookCount, incidentCount] = await Promise.all([
    User.countDocuments(),
    Runbook.countDocuments(),
    Incident.countDocuments(),
  ]);

  if (userCount > 0 || runbookCount > 0 || incidentCount > 0) {
    return;
  }

  const passwordHash = await bcrypt.hash(DEMO_CREDENTIALS.password, 10);
  const demoUser = await User.create({
    name: 'Abdul Majeed (Demo SRE)',
    email: DEMO_CREDENTIALS.email,
    passwordHash,
    role: 'sre',
  });

  const runbooks = await Runbook.insertMany([
    {
      title: 'Kubernetes Ingress 502 / Pod CrashLoopBackOff',
      service: 'api-gateway',
      severityTarget: 'P1',
      triggerSymptoms:
        'HTTP 502 spike above 2% on ingress-nginx or pods cycling in CrashLoopBackOff after rollout.',
      steps: [
        {
          order: 1,
          title: 'Inspect failing pods and recent events',
          command: 'kubectl get pods -n prod -l app=api-gateway && kubectl get events -n prod --sort-by=.lastTimestamp | tail -n 20',
          expectedOutcome: 'Identify OOMKilled, readiness probe failure, or bad image tag.',
        },
        {
          order: 2,
          title: 'Capture container logs from previous crash',
          command: 'kubectl logs -n prod deploy/api-gateway --previous --tail=100',
          expectedOutcome: 'Locate stack trace or missing environment variable.',
        },
        {
          order: 3,
          title: 'Roll back deployment if regression started on latest revision',
          command: 'kubectl rollout undo deployment/api-gateway -n prod',
          expectedOutcome: 'Pods stabilize to Ready 1/1 and 502 rate drops under 0.1%.',
        },
      ],
      rollbackPlan: 'Pin ingress upstream weight to previous healthy ReplicaSet and drain bad nodes.',
      ownerName: 'Platform SRE',
      createdBy: demoUser._id,
    },
    {
      title: 'MongoDB Atlas Connection Pool Saturation',
      service: 'billing-worker',
      severityTarget: 'P2',
      triggerSymptoms:
        'MongoServerSelectionError or connection pool queue wait exceeding 2500ms in worker pods.',
      steps: [
        {
          order: 1,
          title: 'Verify active connections and slow queries on cluster',
          command: 'mongosh "$MONGODB_URI" --eval "db.currentOp({ active: true, secs_running: { $gt: 3 } })"',
          expectedOutcome: 'Spot unindexed aggregation or stalled transactions.',
        },
        {
          order: 2,
          title: 'Throttle worker concurrency and recycle idle pools',
          command: 'kubectl set env deployment/billing-worker DB_MAX_POOL_SIZE=25 -n prod',
          expectedOutcome: 'Connection count drops below 70% cluster tier limit.',
        },
      ],
      rollbackPlan: 'Scale billing-worker replicas down to 2 and pause non-critical backfill queues.',
      ownerName: 'Database Reliability',
      createdBy: demoUser._id,
    },
    {
      title: 'Redis Cache Eviction & Auth Session Latency',
      service: 'auth-service',
      severityTarget: 'P2',
      triggerSymptoms:
        'Session validation p99 latency > 400ms and Redis memory fragmentation > 1.8.',
      steps: [
        {
          order: 1,
          title: 'Check Redis memory stats and evicted_keys counter',
          command: 'redis-cli INFO memory && redis-cli INFO stats | grep evicted_keys',
          expectedOutcome: 'Confirm whether maxmemory policy is evicting active session keys.',
        },
        {
          order: 2,
          title: 'Flush stale ephemeral rate-limit keys and verify TTL',
          command: 'redis-cli --scan --pattern "ratelimit:*" | head -n 500',
          expectedOutcome: 'Free memory headroom and restore p99 < 40ms.',
        },
      ],
      rollbackPlan: 'Fail over auth-service session read path to JWT stateless verification.',
      ownerName: 'Core Identity',
      createdBy: demoUser._id,
    },
  ]);

  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 3600 * 1000);

  await Counter.findByIdAndUpdate('incidentKey', { $set: { seq: 104 } }, { upsert: true });

  await Incident.insertMany([
    {
      incidentKey: 'INC-101',
      title: 'Elevated 502 Bad Gateway responses on eu-west ingress',
      summary:
        'Synthetic probes and customer traffic are seeing 4.8% HTTP 502 responses from api-gateway following release v2.14.3.',
      service: 'api-gateway',
      environment: 'prod',
      severity: 'P1',
      status: 'investigating',
      assignee: 'Abdul Majeed',
      tags: ['ingress', 'k8s', '502'],
      runbookId: runbooks[0]._id,
      completedRunbookSteps: [1],
      timeline: [
        {
          message: 'Incident INC-101 opened for api-gateway (prod) at severity P1.',
          authorName: 'Alertmanager',
          type: 'status_change',
          createdAt: hoursAgo(2.5),
        },
        {
          message: 'Completed runbook step #1: Inspect failing pods and recent events',
          authorName: 'Abdul Majeed',
          type: 'runbook',
          createdAt: hoursAgo(2.1),
        },
        {
          message: 'Two pods OOMKilled during TLS handshake burst; preparing rollback to v2.14.2.',
          authorName: 'Abdul Majeed',
          type: 'note',
          createdAt: hoursAgo(1.6),
        },
      ],
      createdBy: demoUser._id,
      createdAt: hoursAgo(2.5),
      updatedAt: hoursAgo(1.6),
    },
    {
      incidentKey: 'INC-102',
      title: 'Billing invoice webhook queue lag exceeding 15 minutes',
      summary:
        'Worker pool saturation on MongoDB secondary reads caused invoice retry queues to back up for EU merchants.',
      service: 'billing-worker',
      environment: 'prod',
      severity: 'P2',
      status: 'mitigated',
      assignee: 'Priya Nair',
      tags: ['mongodb', 'queue-lag'],
      runbookId: runbooks[1]._id,
      completedRunbookSteps: [1, 2],
      timeline: [
        {
          message: 'Incident INC-102 opened for billing-worker (prod) at severity P2.',
          authorName: 'Priya Nair',
          type: 'status_change',
          createdAt: hoursAgo(6),
        },
        {
          message: 'Status changed from investigating to mitigated: Capped DB_MAX_POOL_SIZE=25 and added compound index.',
          authorName: 'Priya Nair',
          type: 'status_change',
          createdAt: hoursAgo(4.8),
        },
      ],
      createdBy: demoUser._id,
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(4.8),
    },
    {
      incidentKey: 'INC-103',
      title: 'Staging Redis session cache eviction spike during load test',
      summary:
        'Nightly k6 soak test filled staging Redis memory limit, causing intermittent 401 session misses.',
      service: 'auth-service',
      environment: 'staging',
      severity: 'P3',
      status: 'resolved',
      assignee: 'Abdul Majeed',
      tags: ['redis', 'staging', 'cache'],
      runbookId: runbooks[2]._id,
      completedRunbookSteps: [1, 2],
      rootCause: 'Rate-limit keys lacked TTL expiration under synthetic load test.',
      resolutionNotes: 'Set 15-minute TTL on ratelimit:* keys and bumped staging cache tier.',
      resolvedAt: hoursAgo(18),
      durationMinutes: 42,
      timeline: [
        {
          message: 'Incident INC-103 opened for auth-service (staging) at severity P3.',
          authorName: 'Abdul Majeed',
          type: 'status_change',
          createdAt: hoursAgo(18.7),
        },
        {
          message: 'Status changed from mitigated to resolved: Cache TTL patch deployed and verified.',
          authorName: 'Abdul Majeed',
          type: 'status_change',
          createdAt: hoursAgo(18),
        },
      ],
      createdBy: demoUser._id,
      createdAt: hoursAgo(18.7),
      updatedAt: hoursAgo(18),
    },
    {
      incidentKey: 'INC-104',
      title: 'CDN edge purge webhook returning 429 rate-limit errors',
      summary:
        'Automated asset invalidation bursts after docs publish are hitting upstream CDN API rate limits.',
      service: 'edge-cdn',
      environment: 'prod',
      severity: 'P3',
      status: 'open',
      assignee: 'Unassigned',
      tags: ['cdn', 'rate-limit'],
      runbookId: null,
      completedRunbookSteps: [],
      timeline: [
        {
          message: 'Incident INC-104 opened for edge-cdn (prod) at severity P3.',
          authorName: 'CI Pipeline',
          type: 'status_change',
          createdAt: hoursAgo(0.8),
        },
      ],
      createdBy: demoUser._id,
      createdAt: hoursAgo(0.8),
      updatedAt: hoursAgo(0.8),
    },
  ]);

  console.log('[seed] Seeded demo SRE user, 3 runbooks, and 4 incidents');
}
