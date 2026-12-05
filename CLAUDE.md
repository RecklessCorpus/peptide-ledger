# Peptide Ledger: working rules

- This repo is a static site: `public/index.html` plus assets, deployed by Cloudflare on every push to `main`.
- **Every change the owner asks for must bump `APP_VERSION`** (top of the script in `public/index.html`, shown as "vX.Y" next to the app title) **and add a matching entry at the top of `CHANGELOG.md`.** Use a minor bump (1.6 to 1.7) for features and a patch-style bump (1.6 to 1.6.1) for small fixes. Do this in the same commit as the change, so the version on screen always shows which build is live.
- Run the existing browser tests before pushing, and keep the Supabase URL and publishable key as they are. Never add a secret or service-role key.
- **Keep the Claude Artifact in sync.** The owner also uses the Claude Artifact version (slug `cb36cac9-9616-4464-8c45-fd606b1d32d0`, public). After every change, run `python3 artifact/build.py` from the repo root (it rebuilds `artifact/index.html` from `public/index.html`, swapping the Supabase account layer for the artifact's built-in Claude storage) and republish that file to the artifact with the same version number.
- `public/` is never served from `artifact/`; the `artifact/` folder is only the source for the Claude Artifact.
