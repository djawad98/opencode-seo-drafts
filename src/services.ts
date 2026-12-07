import type { Draft, Keyword } from './workflow.ts';

const authorization = (user: string, secret: string) =>
  'Basic ' + Buffer.from(user + ':' + secret).toString('base64');

async function post(url: URL, authorizationHeader: string, body: unknown, label: string, request = fetch) {
  const response = await request(url, {
    method: 'POST',
    headers: { Authorization: authorizationHeader, 'Content-Type': 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(30_000),
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${label} returned HTTP ${response.status}`);
  return response.json();
}

export async function research(topic: string, login: string, password: string, request = fetch): Promise<Keyword[]> {
  const data = await post(new URL('https://api.dataforseo.com/v3/keywords_data/google_ads/search_volume/live'),
    authorization(login, password), [{ keywords: [topic], location_code: 2840, language_code: 'en' }], 'DataForSEO', request);
  const task = data.tasks?.[0];
  if (data.status_code !== 20000 || task?.status_code !== 20000) throw new Error('DataForSEO did not complete the keyword task');
  return (Array.isArray(task.result) ? task.result : []).flatMap((row: any, index: number) =>
    typeof row.keyword === 'string' && row.keyword.length <= 120 ? [{
      id: `keyword-${index + 1}`,
      keyword: row.keyword,
      volume: Number.isSafeInteger(row.search_volume) && row.search_volume >= 0 ? row.search_volume : null,
    }] : [],
  ).slice(0, 10);
}

export function wordpressDraftEndpoint(site: string) {
  const root = new URL(site);
  if (root.protocol !== 'https:' || root.username || root.password || root.search || root.hash) {
    throw new Error('WORDPRESS_URL must be an HTTPS site URL without credentials, query, or fragment');
  }
  if (!root.pathname.endsWith('/')) root.pathname += '/';
  return new URL('wp-json/wp/v2/posts', root);
}

export async function submitDraft(endpoint: URL, username: string, password: string, draft: Draft, request = fetch) {
  const content = draft.paragraphs.map(p => `<p>${p.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</p>`).join('\n');
  const data = await post(endpoint, authorization(username, password),
    { title: draft.title, content, status: 'draft' }, 'WordPress', request);
  if (!Number.isSafeInteger(data.id) || data.id < 1 || data.status !== 'draft') {
    throw new Error('WordPress did not confirm a draft; check the admin before retrying');
  }
  return { id: data.id, status: 'draft' };
}
