import mongoose from 'mongoose';

const runbookStepSchema = new mongoose.Schema(
  {
    order: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: [true, 'Step title is required'],
      trim: true,
      maxlength: 140,
    },
    command: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    expectedOutcome: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
  },
  { _id: false }
);

const runbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Runbook title is required'],
      trim: true,
      minlength: [3, 'Runbook title must be at least 3 characters'],
      maxlength: [140, 'Runbook title cannot exceed 140 characters'],
    },
    service: {
      type: String,
      required: [true, 'Target service is required'],
      trim: true,
      maxlength: [80, 'Service name cannot exceed 80 characters'],
      index: true,
    },
    severityTarget: {
      type: String,
      enum: ['P1', 'P2', 'P3', 'P4'],
      default: 'P2',
    },
    triggerSymptoms: {
      type: String,
      required: [true, 'Trigger symptoms are required'],
      trim: true,
      maxlength: [1000, 'Trigger symptoms cannot exceed 1000 characters'],
    },
    steps: {
      type: [runbookStepSchema],
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: 'Runbook must contain at least one remediation step',
      },
    },
    rollbackPlan: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Rollback plan cannot exceed 1000 characters'],
    },
    ownerName: {
      type: String,
      trim: true,
      default: 'Platform SRE',
      maxlength: 80,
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
        return ret;
      },
    },
  }
);

export const Runbook = mongoose.model('Runbook', runbookSchema);
