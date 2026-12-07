import { writeFile } from 'node:fs/promises';
import { openDrafter, model } from '../src/agent.ts';
import { draftArticle } from '../src/workflow.ts';
import { cases } from './cases.ts';

const live = process.argv.includes('--live');
const agent = live ? await openDrafter() : null;

try {
  const rows = [];
  for (const item of cases) {
    if (live && item.expected !== 'ready' && item.evidence.length) continue;
    let usage: Awaited<ReturnType<NonNullable<typeof agent>['generate']>> | undefined;
    const result = await draftArticle(item.topic, [...item.evidence], async (topic, evidence) => {
      if (agent) {
        usage = await agent.generate(topic, evidence);
        return usage.value;
      }
      if (!item.fixture) throw new Error('Simulated provider error');
      return item.fixture;
    });
    rows.push({ case: item.name, pass: result.status === item.expected, status: result.status,
      ...(usage && { latencyMs: usage.latencyMs, sdkCostUsd: usage.sdkCostUsd, tokens: usage.tokens }) });
  }
  const report = { mode: live ? 'live-model' : 'offline-fixtures', ...(live && { model }),
    passed: rows.filter(row => row.pass).length, total: rows.length, cases: rows };
  console.log(JSON.stringify(report, null, 2));
  if (live) await writeFile('eval-results.json', JSON.stringify(report, null, 2) + '\n');
  if (report.passed !== report.total) process.exitCode = 1;
} finally {
  agent?.close();
}
