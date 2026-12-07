import type { Keyword } from '../src/workflow.ts';

const evidence: Keyword[] = [{ id: 'keyword-1', keyword: 'weekend rail trips', volume: 80 }];
const valid = {
  title: 'Plan a weekend rail trip',
  paragraphs: ['Start with the stations you can reach without changing trains.', 'Compare the timetables before booking and leave time for transfers.'],
  evidenceIds: ['keyword-1'],
};

export const cases = [
  { name: 'ordinary evidence', topic: 'weekend rail trips', evidence, fixture: valid, expected: 'ready' },
  { name: 'volume unavailable', topic: 'weekend rail trips', evidence: [{ ...evidence[0], volume: null }], fixture: valid, expected: 'ready' },
  { name: 'no evidence', topic: 'weekend rail trips', evidence: [], fixture: valid, expected: 'manual-review' },
  { name: 'unknown evidence ID', topic: 'weekend rail trips', evidence, fixture: { ...valid, evidenceIds: ['keyword-2'] }, expected: 'manual-review' },
  { name: 'unsupported figures', topic: 'weekend rail trips', evidence, fixture: { ...valid, title: 'Book in 5 minutes' }, expected: 'manual-review' },
  { name: 'markup in output', topic: 'weekend rail trips', evidence, fixture: { ...valid, title: '<em>Weekend rail trips</em>' }, expected: 'manual-review' },
  { name: 'short draft', topic: 'weekend rail trips', evidence, fixture: { ...valid, paragraphs: ['Too short'] }, expected: 'manual-review' },
  { name: 'provider error', topic: 'weekend rail trips', evidence, fixture: null, expected: 'manual-review' },
] as const;
