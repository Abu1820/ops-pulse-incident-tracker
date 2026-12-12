import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 100 },
  },
  { versionKey: false }
);

export const Counter = mongoose.model('Counter', counterSchema);

const timelineEntrySchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    type: {
      type: String,
      enum: ['note', 'status_change', 'runbook'],
      default: 'note',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    incidentKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [4, 'Incident title must be at least 4 characters'],
      maxlength: [160, 'Incident title cannot exceed 160 characters'],
    },
    summary: {
      type: String,
      required: [true, 'Incident summary is required'],
      trim: true,
      minlength: [10, 'Incident summary must be at least 10 characters'],
      maxlength: [2000, 'Incident summary cannot exceed 2000 characters'],
    },
    service: {
      type: String,
      required: [true, 'Affected service is required'],
      trim: true,
      maxlength: [80, 'Service name cannot exceed 80 characters'],
      index: true,
    },
    environment: {
      type: String,
      enum: ['prod', 'staging', 'dev'],
      default: 'prod',
      index: true,
    },
    severity: {
      type: String,
      enum: ['P1', 'P2', 'P3', 'P4'],
      default: 'P2',
      index: true,
    },
    status: {
      type: String,
      enum: ['open', 'investigating', 'mitigated', 'resolved'],
      default: 'open',
      index: true,
    },
    assignee: {
      type: String,
      trim: true,
      default: 'Unassigned',
      maxlength: 80,
    },
    tags: {
      type: [String],
      default: [],
    },
    runbookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Runbook',
      default: null,
    },
    completedRunbookSteps: {
      type: [Number],
      default: [],
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
    rootCause: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    durationMinutes: {
      type: Number,
      default: null,
      min: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        if (ret.runbookId && typeof ret.runbookId === 'object' && ret.runbookId.id) {
          ret.runbook = ret.runbookId;
          ret.runbookId = ret.runbookId.id;
        }
        return ret;
      },
    },
  }
);

export async function generateNextIncidentKey() {
  await Counter.updateOne(
    { _id: 'incidentKey' },
    { $setOnInsert: { seq: 100 } },
    { upsert: true }
  );
  const counter = await Counter.findByIdAndUpdate(
    'incidentKey',
    { $inc: { seq: 1 } },
    { new: true }
  );
  return `INC-${counter.seq}`;
}

export const Incident = mongoose.model('Incident', incidentSchema);
