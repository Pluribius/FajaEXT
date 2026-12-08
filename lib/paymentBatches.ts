import { PaymentBatch } from '@/lib/types';

/**
 * Evaluates whether an open payment batch should auto-close based on optional
 * maxUsers and optional autoCloseAt date using the configured AND/OR combiner.
 */
export function shouldBatchAutoClose(
  batch: PaymentBatch,
  assignedUserCount: number,
  now: Date = new Date()
): boolean {
  if (batch.status !== 'open') return false;

  const hasMaxUsers = typeof batch.maxUsers === 'number' && batch.maxUsers > 0;
  const hasCloseDate = Boolean(batch.autoCloseAt);

  if (!hasMaxUsers && !hasCloseDate) {
    return false;
  }

  const maxReached = hasMaxUsers ? assignedUserCount >= (batch.maxUsers as number) : false;
  const dateReached = hasCloseDate
    ? now.getTime() >= new Date(batch.autoCloseAt as string).getTime()
    : false;

  if (hasMaxUsers && hasCloseDate) {
    return batch.ruleCombiner === 'AND' ? maxReached && dateReached : maxReached || dateReached;
  }

  return maxReached || dateReached;
}
