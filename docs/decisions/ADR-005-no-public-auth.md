# ADR-005: No Public User Authentication

**Status:** Accepted  
**Date:** 2026-12-01  

## Context
LORE's mission is frictionless daily learning. Collecting emails, passwords, or personal profiles adds privacy liability and friction for readers.

## Decision
Do **not** implement public user registration, login, or a `Users` table. Store local reading progress and riddle attempts in browser `localStorage`. Restrict authentication strictly to the private administrator area.

## Consequences
- **Pros:** Zero PII collected, instant reading experience, simpler security surface.
- **Cons:** Reading progress is device-local rather than synced across devices.
