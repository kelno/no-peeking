# Agent rules for this repository

This repository is AI-managed.

- This is No Peeking, a project of its own. It started as a fork of Wingysam/Christmas-Community (v1.42.1), and the README credits that origin. It is not kept as a fork: nothing is synced from that project or sent to it, and how the two differ is not recorded.
- `built/` is what runs: after changing anything under `src/` that TypeScript compiles, run `npm run build` (dependencies come from `npm ci`). Before each commit, `npm run check` must pass (types, lint and formatting).
- GitHub CI (`.github/workflows/ci.yml`) checks every push to `origin` (`kelno/no-peeking`), builds its image for amd64 and arm64, starts it on both as the owner's deploy runs it, and only then tags it in `ghcr.io/kelno/no-peeking` (`sha-` and the commit's full hash) and gives its digest in the run's summary. The owner's deploy (kelno-infra's `christmas_community` task) pins that digest, which must come from a run on `main`. Node's version is in `ci.yml` (`NODE_VERSION`, and `NODE_IMAGE`, the base image pinned by digest) and the Dockerfile's `NODE_IMAGE`, all kept the same; a new digest comes from the registry (`docker buildx imagetools inspect node:<version>-alpine`). Dependencies come from `package-lock.json`, so change them with npm, never by hand.
