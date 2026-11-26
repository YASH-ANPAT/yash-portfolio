# YASH AI Phase 1 — Audited Knowledge Base

This package replaces the initial draft with a source-backed snapshot of public information reviewed on 2026-10-13 and reconciled against the current local application data on 2026-10-28. Profile facts were reconciled with the public About page on 2026-11-26.

## Contents
- `data/profile.json` — verified profile basics and unresolved fields
- `data/projects/*.json` — project facts, technologies, source URLs, limitations and unknowns
- `data/ai-labs.json` — current public AI Labs statuses
- `audit/report.md` — full audit summary
- `audit/link-status.json` — deployment and public-link verification status
- `schema.json` — base record schema
- `policies/answer-policy.md` — grounding and honesty rules

## Important
This is an audit artifact, not a deployed chatbot. `src/data/profile.json` is the canonical profile record consumed by both the About page and the serverless assistant runtime; `data/profile.json` mirrors it for schema-backed audit history. Project and AI Labs records in this package remain the assistant's audited source records. Application data may contain local planned items absent from the audited public source. Some facts and links remain unresolved or not live-tested. Do not label demos as verified live unless a separate browser smoke test succeeds. Do not add unverified profile claims.
