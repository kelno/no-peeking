# Agent rules for this repository

This repository is AI-managed.

- The repo's decisions are numbered records in `docs/decisions/` (D-01 up), listed in its `README.md`. Before changing what a record covers, read it, and when a choice changes, change its record in the same piece of work.
- This is No Peeking, a project of its own. It started as a fork of Wingysam/Christmas-Community (v1.42.1), and the README credits that origin. It is not kept as a fork: nothing is synced from that project or sent to it, and how the two differ is not recorded (D-02).
- `built/` is what runs: after changing anything under `src/` that TypeScript compiles, run `npm run build` (dependencies come from `npm ci`). Before each commit, `npm run check` must pass (types, lint and formatting). Dependencies come from `package-lock.json`, so change them with npm, never by hand (D-16).
- GitHub CI (`.github/workflows/ci.yml`) builds and tests the image on every push to `origin` (`kelno/no-peeking`) and gives its digest in the run's summary, and the owner's deploy (kelno-infra's `christmas_community` task) pins that digest, which must come from a run on `main`. Node's version is in `ci.yml` (`NODE_VERSION`, and `NODE_IMAGE`, the base image pinned by digest) and the Dockerfile's `NODE_IMAGE`, all kept the same, and a new digest comes from the registry (`docker buildx imagetools inspect node:<version>-alpine`) (D-17).
