import mongoose from 'mongoose';
import { AppError } from './errors.js';

export function requireObjectId(value, label = 'id') {
  if (!mongoose.isValidObjectId(value)) throw new AppError(`Invalid ${label}.`, 400, 'VALIDATION_ERROR');
  return new mongoose.Types.ObjectId(value);
}

export async function inTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => { result = await work(session); });
    return result;
  } finally {
    await session.endSession();
  }
}

export const idString = (value) => value == null ? null : String(value._id || value);
