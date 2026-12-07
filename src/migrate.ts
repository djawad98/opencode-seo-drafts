import { openDraftStore } from './store.ts';

const url = process.env.DATABASE_URL;
if (!url && !process.env.PGHOST) throw new Error('Set DATABASE_URL or PGHOST');
const store = openDraftStore(url);
try {
  await store.migrate();
  console.log('Draft runs schema ready.');
} finally {
  await store.close();
}
