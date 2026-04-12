---
Status: Accepted
Date: 2026-04-12
---

# ADR 0008: Branch protection on `main`

## Context
We want every change to `main` reviewed and auditable. Force-pushes and direct pushes undermine that audit trail. The repo is a solo project for now, so admin bypass must remain possible to avoid deadlock.

## Decision
GitHub branch protection on `main` with:

- Pull request required before merge.
- ≥ 1 approving review required.
- Stale reviews dismissed on new pushes.
- Force pushes: **disallowed**.
- Deletions: **disallowed**.
- Linear history: **required**.
- Conversation resolution: **required**.
- Enforce for admins: **disabled** (Option A — admins retain bypass to unblock solo work).

When CI exists (ADR 0009), its job becomes a required status check and this ADR gets a follow-up note.

## Consequences
- Every change gets a PR, even trivial ones.
- The solo maintainer retains an escape hatch for bootstrap and emergencies.
- Tightening protection later (Option B — `enforce_admins: true`) is a follow-up ADR, appropriate once a second collaborator exists.
