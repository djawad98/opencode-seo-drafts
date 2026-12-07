import { createOpencode } from '@opencode-ai/sdk/v2';
import { readFile } from 'node:fs/promises';
import { schema, type Keyword } from './workflow.ts';

export const model = { providerID: 'anthropic', modelID: 'claude-haiku-4-5-20251001' };

export async function openDrafter() {
  const system = await readFile(new URL('../prompts/article.md', import.meta.url), 'utf8');
  const { client, server } = await createOpencode({
    hostname: '127.0.0.1', port: 0, timeout: 20_000,
    config: { agent: { 'seo-drafter': { mode: 'primary', permission: 'deny' } }, default_agent: 'seo-drafter', permission: 'deny' },
  });
  return {
    close: () => server.close(),
    async generate(topic: string, evidence: Keyword[]) {
      const session = await client.session.create({ title: 'SEO article draft' });
      if (!session.data) throw new Error('Could not open an OpenCode session');
      const sessionID = session.data.id;
      const start = performance.now();
      try {
        const result = await client.session.prompt({
          sessionID, model, agent: 'seo-drafter', system,
          format: { type: 'json_schema', schema, retryCount: 0 },
          parts: [{ type: 'text', text: JSON.stringify({ topic, evidence }) }],
        }, { signal: AbortSignal.timeout(90_000) });
        if (!result.data || result.data.info.error) throw new Error('OpenCode did not produce a draft');
        return {
          value: result.data.info.structured,
          latencyMs: Math.round(performance.now() - start),
          sdkCostUsd: result.data.info.cost,
          tokens: result.data.info.tokens,
        };
      } finally {
        await client.session.delete({ sessionID }, { signal: AbortSignal.timeout(5_000) }).catch(() => {});
      }
    },
  };
}
