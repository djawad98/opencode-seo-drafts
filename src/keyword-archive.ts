import { createPool, type RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import type { Keyword } from './workflow.ts';

const evidenceSchema = z.array(z.object({
  id: z.string(),
  keyword: z.string(),
  volume: z.number().int().nonnegative().nullable(),
})).max(10);

export function openKeywordArchive(connectionString: string) {
  if (new URL(connectionString).protocol !== 'mysql:') {
    throw new Error('KEYWORD_MYSQL_URL must use mysql://');
  }
  const ca = process.env.KEYWORD_MYSQL_CA;
  const pool = createPool({
    uri: connectionString,
    connectionLimit: 2,
    connectTimeout: 5_000,
    ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
  });
  return {
    async migrate() {
      // ponytail: retain the latest snapshot per topic. Add snapshot IDs if editors need history.
      await pool.query(`CREATE TABLE IF NOT EXISTS keyword_evidence (
        topic VARCHAR(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin PRIMARY KEY,
        evidence JSON NOT NULL
      )`);
    },
    async save(topic: string, evidence: Keyword[]) {
      await pool.execute(
        'INSERT INTO keyword_evidence (topic, evidence) VALUES (?, ?) ON DUPLICATE KEY UPDATE evidence = ?',
        [topic, JSON.stringify(evidence), JSON.stringify(evidence)],
      );
    },
    async read(topic: string): Promise<Keyword[] | null> {
      const [rows] = await pool.execute<(RowDataPacket & { evidence: unknown })[]>(
        'SELECT evidence FROM keyword_evidence WHERE topic = ?', [topic],
      );
      if (!rows[0]) return null;
      const { evidence } = rows[0];
      return evidenceSchema.parse(typeof evidence === 'string' ? JSON.parse(evidence) : evidence);
    },
    close: () => pool.end(),
  };
}
