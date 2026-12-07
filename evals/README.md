# Evaluation rubric

A draft passes automated checks when it contains a title, at least two plain-text paragraphs, and at least one known evidence ID. Numbers, URLs, unknown citations, and markup fail. Missing evidence stops the run before invoking a model. Generation failures route to manual review.

The offline fixture report measures workflow decisions. Live runs use two synthetic inputs with usable evidence and one empty-input case. Compare passing drafts manually for readable structure, relevant intent and claims supported by the input. Review failed drafts for repetition, unsupported information and uncited copy.

Live latency is time inside the OpenCode prompt call. Cost is the SDK's reported model cost and excludes DataForSEO and WordPress. The live suite writes a local run report. This repository publishes the offline fixture results only until a credentialed model run is available.
