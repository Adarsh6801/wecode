import { Schema } from 'mongoose';

/** A problem statement in one language, translated once and then kept. */
export interface Translation {
  /** The problem, the language and a hash of the English it came from. */
  _id: string;
  text: string;
}

export const TRANSLATION_MODEL = 'Translation';

export const translationSchema = new Schema<Translation>(
  {
    _id: { type: String, required: true },
    text: { type: String, required: true },
  },
  { versionKey: false },
);
