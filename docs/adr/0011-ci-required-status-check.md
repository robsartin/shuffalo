---
Status: Accepted
Date: 2026-04-12
---

# ADR 0011: `ci` job is a required status check on `main`

## Context
ADR 0008 foreshadowed this:

> When CI exists (ADR 0009), its job becomes a required status check and this ADR gets a follow-up note.

The `ci` workflow (ADR 0009 + the CI PR, `.github/workflows/ci.yml`) landed on `main`. Running it is meaningful only if merging is gated on it.

## Decision
The `ci` job is configured as a **required status check** on `main` via GitHub branch protection:

```jsonc
"required_status_checks": { "strict": true, "contexts": ["ci"] }
```

`strict: true` means a PR's branch must be up-to-date with `main` before the check can pass — callers must rebase onto latest `main` if `main` advanced while the PR was open.

Existing branch-protection settings (PR + 1 review, linear history, conversation resolution, admins excluded) from ADR 0008 remain in effect.

## Consequences
- Every PR must have a green `ci` run before merge; the `ci` job is now load-bearing.
- If CI is renamed, the job name in `.github/workflows/ci.yml` must stay `ci` or this ADR's required-check entry must be updated in lockstep (via the branch-protection API).
- Admins still retain bypass (per ADR 0008), but they should use it only to unblock emergencies — the required check is the default path.
- Adding more required checks (e.g. a future security-scan job) is a follow-up ADR, not an amendment here.
