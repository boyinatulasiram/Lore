# ADR-004: Human Approval Before Publication

**Status:** Accepted  
**Date:** 2026-12-01  

## Context
AI-generated technical explanations and news dispatches can occasionally contain subtle inaccuracies, weak explanations, or broken source links.

## Decision
All generated editions enter an `IN_REVIEW` state. An administrator must review, optionally edit, and explicitly approve all six articles before an edition can be atomically published.

## Consequences
- **Pros:** High editorial quality, zero unverified news or hallucinated facts published to readers.
- **Cons:** Requires an admin review workflow and dashboard before daily content goes live.
