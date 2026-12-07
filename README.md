# OpenCode SEO Draft Agent

Fetch keyword evidence from DataForSEO, draft an article with the OpenCode SDK, and optionally send it to WordPress for editor review. The command previews the draft by default. The optional write always creates a WordPress post with status `draft`.

```mermaid
flowchart LR
  Topic --> DataForSEO
  DataForSEO -->|Keyword records| OpenCode
  OpenCode -->|Structured article| Validation
  Validation --> Preview
  Validation -->|Missing evidence or invalid output| Review[Manual review]
  Preview -->|Explicit submit flag| WordPress[WordPress draft]
```

## Run

Requires Node.js 24, the `opencode` executable on PATH, and model-provider access configured in OpenCode. The SDK is pinned in package.json. The model snapshot is `anthropic/claude-haiku-4-5-20251001`.

```sh
npm ci
cp .env.example .env
npm run serve
```

In a second terminal, run from the same checkout:

```sh
node --env-file=.env src/cli.ts --topic "weekend rail trips"
node --env-file=.env src/cli.ts --topic "weekend rail trips" --submit
```

Set your DataForSEO API login and password locally. For submit, set the HTTPS WordPress site URL and use an application password for a user permitted to create drafts. The submit command generates a fresh draft for review in WordPress. If a WordPress request times out, check the editor for an existing draft before retrying. The integration uses Google Ads keyword volumes for English in the United States.

## Evaluation

```sh
npm test
npm run eval
npm run eval -- --live
```

The offline suite exercises the pipeline with eight labeled fixtures covering sparse evidence, unsupported numbers, unknown citations, markup, schema failures, and provider failure. The live suite sends synthetic evidence to the pinned model and records acceptance, per-call latency, model token counts and SDK-reported model cost in `eval-results.json`. The live suite does not send requests to DataForSEO or WordPress. Read the [evaluation rubric](evals/README.md) before interpreting the results.

## Data handling and limits

The model receives the topic and normalized keyword evidence only. The application never puts DataForSEO or WordPress credentials in the prompt. OpenCode has no research or publishing tools in this agent, and the application removes its local session after the call. Start OpenCode from this checkout so it loads the draft-only agent configuration. Provider retention follows the configured provider’s policy. The validator checks structure and references. A human editor still needs to check factual accuracy, usefulness and tone. Missing evidence or rejected output goes to manual review.
