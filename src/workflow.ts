export type Keyword = { id: string; keyword: string; volume: number | null };
export type Draft = { title: string; paragraphs: string[]; evidenceIds: string[] };

export const schema = {
  type: 'object', additionalProperties: false, required: ['title', 'paragraphs', 'evidenceIds'],
  properties: {
    title: { type: 'string', minLength: 5, maxLength: 120 },
    paragraphs: { type: 'array', minItems: 2, maxItems: 8, items: { type: 'string', minLength: 15, maxLength: 1200 } },
    evidenceIds: { type: 'array', minItems: 1, maxItems: 10, uniqueItems: true, items: { type: 'string' } },
  },
} as const;

export function validateDraft(value: unknown, evidence: Keyword[]): Draft | null {
  if (!value || typeof value !== 'object') return null;
  const { title, paragraphs, evidenceIds } = value as Partial<Draft>;
  const known = new Set(evidence.map(row => row.id));
  if (typeof title !== 'string' || title.trim().length < 5 || title.length > 120 ||
    !Array.isArray(paragraphs) || paragraphs.length < 2 || paragraphs.length > 8 ||
    !Array.isArray(evidenceIds) || evidenceIds.length < 1 || evidenceIds.length > 10 ||
    new Set(evidenceIds).size !== evidenceIds.length || !evidenceIds.every(id => known.has(id))) return null;
  const plain = (text: unknown) => typeof text === 'string' && !/[<>\p{N}]/u.test(text) && !/https?:\/\//i.test(text);
  if (!plain(title) || !paragraphs.every(p => typeof p === 'string' && p.trim().length >= 15 && p.length <= 1200 && plain(p))) return null;
  return { title: title.trim(), paragraphs: paragraphs.map(p => p.trim()), evidenceIds };
}

export async function draftArticle(
  topic: string,
  evidence: Keyword[],
  generate: (topic: string, evidence: Keyword[]) => Promise<unknown>,
) {
  if (!evidence.length) return { status: 'manual-review' as const, reason: 'no-keyword-evidence' };
  try {
    const draft = validateDraft(await generate(topic, evidence), evidence);
    return draft ? { status: 'ready' as const, draft } : { status: 'manual-review' as const, reason: 'invalid-draft' };
  } catch {
    return { status: 'manual-review' as const, reason: 'generation-failed' };
  }
}
