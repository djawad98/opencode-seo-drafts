import assert from 'node:assert/strict';
import { Client } from 'pg';
import { openDraftStore } from '../src/store.ts';

const connectionString = process.env.TEST_DATABASE_URL;
if (!connectionString) throw new Error('Set TEST_DATABASE_URL to a disposable PostgreSQL database');

const preview = {
  title: 'Weekend rail travel',
  paragraphs: ['Routes & times'],
  evidenceIds: ['keyword-1'],
};
const store = openDraftStore(connectionString);
const reader = openDraftStore(connectionString);
const client = new Client({ connectionString });
try {
  await store.migrate();
  await client.connect();
  const ready = await store.save('train trips', { status: 'ready', draft: preview });
  const review = await store.save('unknown topic', { status: 'manual-review', reason: 'no evidence' });
  assert.equal(await reader.claim(review), null);
  const claims = await Promise.all([store.claim(ready), reader.claim(ready)]);
  assert.equal(claims.filter(Boolean).length, 1);
  assert.deepEqual(claims.find(Boolean), preview);
  await store.submitted(ready, 42);
  assert.equal(await reader.claim(ready), null);
  const { rows } = await client.query(
    'SELECT state, wordpress_post_id FROM draft_runs WHERE id = $1',
    [ready],
  );
  assert.deepEqual(rows, [{ state: 'submitted', wordpress_post_id: '42' }]);
  await client.query('DELETE FROM draft_runs WHERE id IN ($1, $2)', [ready, review]);
  console.log('PostgreSQL verified: saved preview, concurrent claim, manual review, WordPress ID.');
} finally {
  await Promise.all([store.close(), reader.close(), client.end()]);
}
