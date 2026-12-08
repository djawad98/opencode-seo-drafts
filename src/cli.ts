import { parseArgs } from 'node:util';
import { openDrafter } from './agent.ts';
import { research, submitDraft, wordpressDraftEndpoint } from './services.ts';
import { openKeywordArchive } from './keyword-archive.ts';
import { openDraftStore } from './store.ts';
import { draftArticle, type Draft } from './workflow.ts';

type Store = ReturnType<typeof openDraftStore>;

function env(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name}`);
  return value;
}

function wordpressTarget() {
  return [wordpressDraftEndpoint(env('WORDPRESS_URL')), env('WORDPRESS_USERNAME'), env('WORDPRESS_APP_PASSWORD')] as const;
}

async function sendDraft(target: ReturnType<typeof wordpressTarget>, draft: Draft, store?: Store, id?: string) {
  try {
    const post = await submitDraft(...target, draft);
    if (store && id) await store.submitted(id, post.id);
    console.log(JSON.stringify({ ...post, ...(id && { runId: id }) }));
  } catch (error) {
    if (id) console.error(`Run ${id} is marked submitting. Check WordPress before retrying.`);
    throw error;
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    topic: { type: 'string' }, submit: { type: 'boolean' }, 'submit-id': { type: 'string' },
  } });
  const topic = values.topic?.trim();
  const savedId = values['submit-id'];
  const store = (process.env.DATABASE_URL || process.env.PGHOST)
    ? openDraftStore(process.env.DATABASE_URL)
    : undefined;
  try {
    if (savedId !== undefined) {
      if (topic || values.submit || !store) throw new Error('--submit-id requires a database and cannot be combined with --topic or --submit');
      if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(savedId)) throw new Error('Provide a valid run ID');
      const target = wordpressTarget();
      const draft = await store.claim(savedId);
      if (!draft) throw new Error('The run was not found or is no longer ready to submit');
      await sendDraft(target, draft, store, savedId);
      return;
    }

    if (!topic || topic.length > 80) throw new Error('Provide --topic with a keyword of at most 80 characters');
    const target = values.submit ? wordpressTarget() : null;
    const evidence = await research(topic, env('DATAFORSEO_LOGIN'), env('DATAFORSEO_PASSWORD'));
    const archiveURL = process.env.KEYWORD_MYSQL_URL;
    if (archiveURL) {
      const archive = openKeywordArchive(archiveURL);
      try {
        await archive.save(topic, evidence);
      } finally {
        await archive.close();
      }
    }

    const result = await draftArticle(topic, evidence, async (topic, rows) => {
      const agent = await openDrafter();
      return (await agent.generate(topic, rows)).value;
    });
    const runId = await store?.save(topic, result);
    console.log(JSON.stringify({ ...result, ...(runId && { runId }) }, null, 2));
    if (result.status === 'manual-review') {
      process.exitCode = 2;
      return;
    }
    if (target) {
      const draft = store && runId ? await store.claim(runId) : result.draft;
      if (!draft) throw new Error('The run is no longer ready to submit');
      await sendDraft(target, draft, store, runId);
    }
  } finally {
    await store?.close();
  }
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : 'SEO draft run failed');
  process.exitCode = 1;
}
