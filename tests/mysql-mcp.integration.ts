import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { openKeywordArchive } from '../src/keyword-archive.ts';

const url = process.env.TEST_MYSQL_URL;
if (!url) throw new Error('Set TEST_MYSQL_URL to a disposable MySQL database');
const archive = openKeywordArchive(url);
const topic = 'rail travel ' + randomUUID();
const evidence = [{ id: 'keyword-1', keyword: 'train trips', volume: 42 }];
const client = new Client({ name: 'seo-evidence-test', version: '1.0.0' });
try {
  await archive.migrate();
  await archive.save(topic, []);
  await archive.save(topic, evidence);
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: ['src/mcp.ts'],
    env: { KEYWORD_MYSQL_URL: url, KEYWORD_MYSQL_CA: process.env.KEYWORD_MYSQL_CA ?? '' },
  }));
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name), ['get_keyword_evidence']);
  assert.equal(tools[0].annotations?.readOnlyHint, true);
  for (const [key, expected] of [[topic, evidence], ['missing ' + randomUUID(), null]] as const) {
    const result = await client.callTool({ name: 'get_keyword_evidence', arguments: { topic: key } });
    assert.equal(result.isError, undefined);
    assert.deepEqual(result.content, [{ type: 'text', text: JSON.stringify({ topic: key, evidence: expected }) }]);
  }
  console.log('MySQL and MCP verified: snapshot replacement, read-only tool, and missing topic.');
} finally {
  await client.close();
  await archive.close();
}
