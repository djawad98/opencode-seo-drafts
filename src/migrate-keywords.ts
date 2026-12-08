import { openKeywordArchive } from './keyword-archive.ts';

const url = process.env.KEYWORD_MYSQL_URL;
if (!url) throw new Error('Set KEYWORD_MYSQL_URL');
const archive = openKeywordArchive(url);
try {
  await archive.migrate();
} finally {
  await archive.close();
}
