import { InvalidTrackerIdError } from '../errors';

const MIN_TRACKER_ID_LENGTH = 8;

/**
 * Splits a raw path param into one or more tracker ids and validates each
 * individually. Centralizes what was previously duplicated per-controller
 * (comma-split + length check) in the old NestJS repo.
 */
export function parseTrackerIds(raw: string): string[] {
  const ids = raw
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id.length > 0);

  if (ids.length === 0) {
    throw new InvalidTrackerIdError('trackerId must not be empty.');
  }

  for (const id of ids) {
    if (id.length < MIN_TRACKER_ID_LENGTH) {
      throw new InvalidTrackerIdError(
        `Invalid tracker id "${id}": must be at least ${MIN_TRACKER_ID_LENGTH} characters.`,
      );
    }
  }

  return ids;
}
