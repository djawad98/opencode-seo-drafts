import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { openKeywordArchive } from './keyword-archive.ts';

const url = process.env.KEYWORD_MYSQL_URL;
if (!url) throw new Error('Set KEYWORD_MYSQL_URL');

const archive = openKeywordArchive(url);
const server = new McpServer({ name: 'seo-keyword-evidence', version: '1.0.0' });
server.registerTool('get_keyword_evidence', {
  description: 'Read the last saved DataForSEO keyword snapshot for an exact topic.',
  inputSchema: { topic: z.string().trim().min(1).max(80) },
  annotations: { readOnlyHint: true },
}, async ({ topic }) => {
  try {
    const evidence = await archive.read(topic);
    return { content: [{ type: 'text', text: JSON.stringify({ topic, evidence }) }] };
  } catch {
    return { content: [{ type: 'text', text: 'Could not read the keyword evidence archive.' }], isError: true };
  }
});
server.server.onclose = () => { void archive.close(); };
await server.connect(new StdioServerTransport());
