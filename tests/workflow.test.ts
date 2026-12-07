import assert from 'node:assert/strict';
import test from 'node:test';
import { draftArticle } from '../src/workflow.ts';
import { research, submitDraft } from '../src/services.ts';

test('missing evidence stops before any model call', async () => {
  let calls = 0;
  const result = await draftArticle('train trips', [], async () => { calls++; });
  assert.equal(result.status, 'manual-review');
  assert.equal(calls, 0);
});

test('DataForSEO parses a successful response and preserves a nonreported volume', async () => {
  const mock = async (url: URL, init?: RequestInit) => {
    assert.equal(url.hostname, 'api.dataforseo.com');
    assert.equal(init?.redirect, 'error');
    assert.equal(JSON.parse(String(init?.body))[0].keywords[0], 'train trips');
    return Response.json({ status_code: 20000, tasks: [{ status_code: 20000, result: [
      { keyword: 'train trips', search_volume: null },
    ] }] });
  };
  assert.deepEqual(await research('train trips', 'example', 'test-only', mock as typeof fetch),
    [{ id: 'keyword-1', keyword: 'train trips', volume: null }]);
});

test('WordPress only receives a draft request and supports subfolder installs', async () => {
  const mock = async (url: URL, init?: RequestInit) => {
    assert.equal(url.href, 'https://example.com/blog/wp-json/wp/v2/posts');
    assert.equal(init?.redirect, 'error');
    assert.deepEqual(JSON.parse(String(init?.body)), {
      title: 'Weekend rail travel', content: '<p>Routes &amp; times</p>', status: 'draft',
    });
    return Response.json({ id: 7, status: 'draft' });
  };
  const draft = { title: 'Weekend rail travel', paragraphs: ['Routes & times'], evidenceIds: ['keyword-1'] };
  assert.deepEqual(await submitDraft('https://example.com/blog', 'example', 'test-only', draft, mock as typeof fetch),
    { id: 7, status: 'draft' });
  await assert.rejects(() => submitDraft('http://example.com', 'example', 'test-only', draft, mock as typeof fetch), /HTTPS/);
});
