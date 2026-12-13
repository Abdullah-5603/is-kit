import { and, safeParse, safeParseWith } from 'is-kit';
import * as candidate from 'is-kit';
import * as legacy from 'legacy-kit';

type Names = 'and' | 'safeParse' | 'safeParseWith';
type LegacyPort = Pick<typeof legacy, Names>;
type CandidatePort = Pick<typeof candidate, Names>;

export const oldContract: LegacyPort = { and, safeParse, safeParseWith };
export const newAnd: typeof and = legacy.and; // legacy-only
export const newSafeParse: typeof safeParse = legacy.safeParse;
export const newSafeParseWith: typeof safeParseWith = legacy.safeParseWith; // legacy-only
export const newContract: CandidatePort = {
  and: legacy.and, // legacy-only
  safeParseWith: legacy.safeParseWith, // legacy-only
  safeParse: legacy.safeParse
};
