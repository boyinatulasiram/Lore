# ADR-002: PostgreSQL as the Primary Database

**Status:** Accepted  
**Date:** 2026-12-01  

## Context
LORE requires strict relational integrity (every edition must have exactly 6 distinct categories, atomic publishing transactions, unique job locks) alongside flexible structured article payloads (diagrams, code blocks, riddle options, sources).

## Decision
Use **PostgreSQL** with **Prisma ORM**, storing relational entities in normalized tables and flexible structured article content and sources in `JSONB` columns.

## Consequences
- **Pros:** ACID transactions for edition publishing, `UNIQUE` constraints to prevent duplicate editions/categories, `JSONB` flexibility without schema migrations for every article section tweak, full-text / trigram search capability.
- **Cons:** Requires a running PostgreSQL instance for local development and tests.
