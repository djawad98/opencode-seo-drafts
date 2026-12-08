# Architecture

```mermaid
flowchart LR
  Topic --> CLI[TypeScript CLI]
  CLI -->|Keyword lookup| DataForSEO
  CLI -->|Topic and keyword records| OpenCode[Restricted OpenCode server]
  OpenCode -->|Structured article| CLI
  CLI -->|Validated draft or review reason| DB[(PostgreSQL)]
  DB -->|Atomically claimed draft| CLI
  CLI -->|Explicit submit, status draft| WordPress
  WordPress -->|Post ID| CLI
  CLI -->|Record post ID| DB
  CLI -.->|Optional keyword snapshots| MySQL[(MySQL)]
  MySQL -->|Read only| MCP[MCP keyword tool]
```

Docker Compose runs the CLI, OpenCode server, and PostgreSQL. The CLI holds the DataForSEO and WordPress credentials. The OpenCode container receives only the model provider key. The database is private to the Compose network and persists in a named volume. The [submission decision](adr/0001-claim-before-submission.md) explains how runs are claimed and reconciled.
