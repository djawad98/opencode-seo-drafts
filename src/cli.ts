import { parseArgs } from 'node:util';
import { openDrafter } from './agent.ts';
import { research, submitDraft } from './services.ts';
import { draftArticle } from './workflow.ts';

function env(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name}`);
  return value;
}

async function main() {
  const { values } = parseArgs({ options: { topic: { type: 'string' }, submit: { type: 'boolean' } } });
  const topic = values.topic?.trim();
  if (!topic || topic.length > 80) throw new Error('Provide --topic with a keyword of at most 80 characters');
  const target = values.submit ? [env('WORDPRESS_URL'), env('WORDPRESS_USERNAME'), env('WORDPRESS_APP_PASSWORD')] as const : null;
  const evidence = await research(topic, env('DATAFORSEO_LOGIN'), env('DATAFORSEO_PASSWORD'));
  if (!evidence.length) {
    console.log(JSON.stringify({ status: 'manual-review', reason: 'no-keyword-evidence' }, null, 2));
    process.exitCode = 2;
    return;
  }
  const agent = await openDrafter();
  try {
    const result = await draftArticle(topic, evidence, async (topic, rows) => (await agent.generate(topic, rows)).value);
    console.log(JSON.stringify(result, null, 2));
    if (result.status === 'manual-review') {
      process.exitCode = 2;
      return;
    }
    if (target) console.log(JSON.stringify(await submitDraft(...target, result.draft)));
  } finally {
    agent.close();
  }
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : 'SEO draft run failed');
  process.exitCode = 1;
}
