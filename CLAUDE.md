# Peptide Ledger: working rules

- This repo is a static site: `public/index.html` plus assets, deployed by Cloudflare on every push to `main`.
- **Every change the owner asks for must bump `APP_VERSION`** (top of the script in `public/index.html`, shown as "vX.Y" next to the app title) **and add a matching entry at the top of `CHANGELOG.md`.** Use a minor bump (1.6 to 1.7) for features and a patch-style bump (1.6 to 1.6.1) for small fixes. Do this in the same commit as the change, so the version on screen always shows which build is live.
- Run the existing browser tests before pushing, and keep the Supabase URL and publishable key as they are. Never add a secret or service-role key.
- Beta tag: `IS_BETA` near `APP_VERSION` in `public/index.html`. When the owner says "remove beta", set it to false and delete the Beta line at the top of `README.md`, and update `supabase/email-templates/invite-user.html` to drop "beta" (subject comment and heading text), then give the owner the new template and subject to paste into Supabase → Invite user.
- Keep the quick start guide (`public/guide.html`, linked from More → About → Help) up to date: when a change adds, removes or renames something users see, update the guide in the same commit and set its "for vX.Y" line to the new version. The Claude doc copy is retired.
