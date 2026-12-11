# Agent rules for this fork

This repository is AI-managed.

- This is a fork of Wingysam/Christmas-Community (remote `upstream`). Every change that makes it differ from upstream is recorded in `FORK.md`, in the same change.
- No pull requests to upstream: its README says the maintainer refuses LLM-generated contributions.
- `built/` is what runs: after changing anything under `src/` that TypeScript compiles, run `npm run build` (dependencies come from `npm ci`). Before each commit, `npm run check` must pass (types, lint and formatting).
- GitHub CI (`.github/workflows/ci.yml`) checks every push to `origin` (`kelno/no-peeking`), publishes its image to `ghcr.io/kelno/no-peeking` tagged `sha-` and the commit's full hash, and starts it on amd64 and arm64. The owner's deploy (kelno-infra's `christmas_community` task) pulls the tag it names, which must be from `main` and have passed CI. Dependencies come from `package-lock.json`, so change them with npm, never by hand.
