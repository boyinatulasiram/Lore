# ADR-003: Background Generation Instead of Request-Time Generation

**Status:** Accepted  
**Date:** 2026-12-01  

## Context
Generating six high-quality technical articles with research, validation, and deduplication takes tens of seconds and depends on external AI APIs.

## Decision
Run content generation asynchronously via a **background job pipeline** (`GenerationJobs` + `node-cron` / manual admin trigger) and serve only pre-generated, stored editions to public visitors.

## Consequences
- **Pros:** Fast page loads, zero exposure of AI latency or outages to visitors, predictable AI token costs (once per day instead of per request).
- **Cons:** Requires job state management, idempotency locks, and retry handling.
