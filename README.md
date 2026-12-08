# OpenCode SEO Draft Agent

Generate an editable WordPress article draft from DataForSEO keyword evidence. PostgreSQL saves the reviewed version so submitting it doesn't repeat keyword research or model calls.

```mermaid
flowchart LR
  DataForSEO -->|Keyword evidence| OpenCode
  OpenCode --> Validator
  Validator -->|Draft or manual review| Postgres[(PostgreSQL)]
  Postgres -->|Editor submits saved draft| WordPress[WordPress draft]
```

[Project demo](https://seo-agents.djawadg.ir/) · [Architecture](docs/architecture.md) · [Submission decision](docs/adr/0001-claim-before-submission.md)

## Run with Docker Compose

```sh
cp .env.example .env
# Set a database password and API credentials in .env.
docker compose up --build -d --wait
docker compose run --rm agent --topic "weekend rail trips"
docker compose run --rm agent --submit-id <run-id>
```

The first command that runs the agent prints the draft and its run ID. Review the JSON, then pass that ID to send the saved text to WordPress with status `draft`. The database keeps the WordPress post ID. If a run stays in `submitting`, [check WordPress before retrying](docs/adr/0001-claim-before-submission.md).

Set `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD`, and an `ANTHROPIC_API_KEY` with access to `claude-haiku-4-5-20251001`. For submission, configure your HTTPS WordPress site and an application password for a user who can create drafts. The keyword lookup uses Google Ads volumes for English in the United States. Run `docker compose down` to stop services and keep saved drafts. Docker Compose exposes no host ports.

For native development, install dependencies with Node.js 24 and start the restricted server with `npm run serve`. Set `DATABASE_URL` and run `npm run db:migrate` to set up PostgreSQL. Use `node --env-file=.env src/cli.ts --topic "weekend rail trips"` or pass `--submit-id <run-id>` to the same CLI.

## Optional MySQL archive and MCP tool

Set `KEYWORD_MYSQL_URL` to an existing MySQL 8.4 database. Set `KEYWORD_MYSQL_CA` to the PEM of its dedicated trusted CA to connect over TLS. Initialize the table with `node --env-file=.env src/migrate-keywords.ts`. The CLI then writes the latest DataForSEO keyword snapshot for each topic. PostgreSQL still owns draft state and WordPress submission.

Run `node src/mcp.ts` as a local stdio MCP server from this checkout. Give the client a `KEYWORD_MYSQL_URL` for a separate account with SELECT access to `keyword_evidence`. The only tool, `get_keyword_evidence`, reads the snapshot for an exact topic. It does not create drafts, call DataForSEO, or write to MySQL. The restricted OpenCode drafting server has no access to the MCP process.

## Checks

```sh
npm ci
npm run typecheck
npm test
npm run eval
TEST_DATABASE_URL=postgresql://user:password@localhost/testdb npm run test:postgres
TEST_MYSQL_URL=mysql://user:password@localhost/testdb npm run test:mysql-mcp
```

Eight offline fixtures exercise evidence checks, malformed output, and the manual-review fallback. The database check verifies persisted previews, concurrent claims, review blocking, and stored WordPress IDs. The [optional live model suite](evals/README.md) records latency, token usage, and SDK-reported cost against synthetic evidence. No DataForSEO or WordPress requests are made by the live suite.

The model receives the topic and normalized keyword rows. It cannot call research or publishing tools. A human editor still checks factual accuracy, usefulness, and tone before publication.
