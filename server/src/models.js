import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  nameLower: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true });

const interviewSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  fieldId: String,
  fieldTitle: String,
  language: String,
  status: { type: String, enum: ['active', 'finished'], default: 'active' },
  startedAt: Date,
  endedAt: Date,
  dayKey: String, // YYYY-MM-DD, UTC+5
  durationSec: Number,
  transcript: [{ role: { type: String, enum: ['ai', 'user'] }, text: String, at: Date, _id: false }],
}, { timestamps: true });

// Foydalanuvchi qo'ygan kasb rasmlari: rasm baytlari to'g'ridan-to'g'ri MongoDB'da (har bir foydalanuvchi + kasb uchun bitta hujjat)
const avatarSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  fieldId: { type: String, required: true },
  contentType: { type: String, required: true },
  data: { type: Buffer, required: true },
  size: Number,
}, { timestamps: true });
avatarSchema.index({ user: 1, fieldId: 1 }, { unique: true });

export const User = model('User', userSchema);
export const Avatar = model('Avatar', avatarSchema);
export const Interview = model('Interview', interviewSchema);
