import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import { type Draft, type draftArticle } from './workflow.ts';

type Outcome = Awaited<ReturnType<typeof draftArticle>>;

export function openDraftStore(connectionString?: string) {
  const pool = new Pool({ connectionString, max: 2, connectionTimeoutMillis: 5_000 });
  return {
    async migrate() {
      await pool.query(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'));
    },
    async save(topic: string, outcome: Outcome): Promise<string> {
      const draft = outcome.status === 'ready' ? JSON.stringify(outcome.draft) : null;
      const reason = outcome.status === 'manual-review' ? outcome.reason : null;
      const { rows } = await pool.query<{ id: string }>(
        'INSERT INTO draft_runs (topic, state, draft, reason) VALUES ($1, $2, $3, $4) RETURNING id',
        [topic, outcome.status, draft, reason],
      );
      return rows[0].id;
    },
    async claim(id: string): Promise<Draft | null> {
      const { rows } = await pool.query<{ draft: Draft }>(
        "UPDATE draft_runs SET state = 'submitting' WHERE id = $1 AND state = 'ready' RETURNING draft",
        [id],
      );
      return rows[0]?.draft ?? null;
    },
    async submitted(id: string, postId: number) {
      const result = await pool.query(
        "UPDATE draft_runs SET state = 'submitted', wordpress_post_id = $2 WHERE id = $1 AND state = 'submitting'",
        [id, postId],
      );
      if (result.rowCount !== 1) throw new Error('WordPress draft created, but the run could not be updated');
    },
    close: () => pool.end(),
  };
}
