# ADR-006: No Vector Database in the Initial Release

**Status:** Accepted  
**Date:** 2026-12-01  

## Context
Topic deduplication is critical to avoid repeating subjects across editions, but at ~180 articles/month (~2,160/year), the corpus is small.

## Decision
Implement a layered deduplication strategy in PostgreSQL using normalized topic fingerprints, category/tag metadata overlap, and token-based similarity (Jaccard/trigram), behind a clean `DeduplicationService` interface so embeddings/pgvector can be added later without architectural changes.

## Consequences
- **Pros:** No extra infrastructure (Pinecone/Qdrant/etc.) to operate or pay for; fast, deterministic checks.
- **Cons:** Less nuanced semantic matching on paraphrased topics until embeddings are optionally enabled.
