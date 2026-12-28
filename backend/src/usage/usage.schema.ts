import { Schema } from 'mongoose';

/** How many requests all learners made on one day. */
export interface Usage {
  /** The date in India, such as 2026-12-28. */
  _id: string;
  requests: number;
}

export const USAGE_MODEL = 'Usage';

export const usageSchema = new Schema<Usage>(
  {
    _id: { type: String, required: true },
    requests: { type: Number, required: true },
  },
  { versionKey: false },
);
