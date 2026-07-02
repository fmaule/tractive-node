import { describe, expect, it } from 'vitest';
import { InvalidTrackerIdError } from '../errors';
import { parseTrackerIds } from './tracker-id';

describe('parseTrackerIds', () => {
  it('returns a single-element array for a single valid id', () => {
    expect(parseTrackerIds('MDQYACER')).toEqual(['MDQYACER']);
  });

  it('splits a comma-separated string into multiple ids, trimming whitespace', () => {
    expect(parseTrackerIds('MDQYACER, ABCDEFGH')).toEqual(['MDQYACER', 'ABCDEFGH']);
  });

  it('throws InvalidTrackerIdError for an empty string', () => {
    expect(() => parseTrackerIds('')).toThrow(InvalidTrackerIdError);
  });

  it('throws InvalidTrackerIdError when any individual id is too short', () => {
    expect(() => parseTrackerIds('MDQYACER,short')).toThrow(InvalidTrackerIdError);
  });

  it('throws InvalidTrackerIdError for a single too-short id', () => {
    expect(() => parseTrackerIds('abc')).toThrow(InvalidTrackerIdError);
  });
});
