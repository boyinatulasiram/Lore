# ADR-001: Modular Monolith Instead of Microservices

**Status:** Accepted  
**Date:** 2026-12-01  

## Context
LORE is a daily technology knowledge platform targeting ~1,000 daily visitors and ~180 articles per month, with a small team/solo maintainer.

## Decision
Build LORE as a **modular monolith** with clear internal module boundaries (`edition`, `article`, `research`, `ai`, `dedup`, `publishing`, `admin`) rather than separate microservices or message brokers like Kafka.

## Consequences
- **Pros:** Simple local development, single deployment unit, atomic ACID database transactions across editions and articles, low operational cost.
- **Cons:** API and background worker share a codebase (though they can be run as separate processes if needed).
- **Mitigation:** Keep business logic strictly separated into independent service modules so any module can be extracted later if scale demands it.
