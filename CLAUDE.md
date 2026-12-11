# Agent rules for this fork

This repository is AI-managed.

- This is a fork of Wingysam/Christmas-Community (remote `upstream`). Every change that makes it differ from upstream is recorded in `FORK.md`, in the same change.
- No pull requests to upstream: its README says the maintainer refuses LLM-generated contributions.
- `built/` is what runs: after changing anything under `src/` that TypeScript compiles, run `npm run build` (dependencies come from `npm install --ignore-scripts`; the postinstall script only links a theme library the image already has).
- The deployed image is upstream's published image at the version in `package.json`, with this checkout's `built/` and `src/` copied over it. A change to `package.json`'s dependencies is not picked up that way and needs the version bumped to an upstream release that has them.
