# Claim saved drafts before submitting

An editor should be able to approve the version they previewed. Saving the validated payload also avoids a second paid model call.

PostgreSQL stores each run as `ready` or `manual-review`. An atomic update claims a ready run as `submitting`. Only the process that wins this claim sends the saved payload to WordPress. On success, the CLI records the WordPress post ID and marks the run `submitted`.

WordPress's create-post endpoint gives this client no idempotency guarantee across network failures. A timeout or a process exit can leave a run in `submitting`. Check the WordPress drafts before changing its state. If the draft exists, reconcile the row with its post ID. If the request definitely failed, reset the row to `ready`. The CLI deliberately avoids automatic retries across this boundary.
