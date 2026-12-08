# Security policy

Peptide Ledger stores health-related records for its users, so security reports are taken seriously.

## Reporting a vulnerability

Please report security problems **privately**. Do not open a public issue.

- **Preferred:** use GitHub's private reporting. Go to the **Security** tab of this repository and click **Report a vulnerability**.
- **Or email:** kris@recklesscorpus.com with "Security" in the subject.

Include what you found, the steps to reproduce it, and what an attacker could do with it. Screenshots or a short proof of concept help.

## What to expect

- A reply within **7 days** confirming the report was received.
- An update once it's been investigated, and a fix as soon as practical for confirmed issues.
- Credit in the release notes if you'd like it.

## Scope

In scope: the web app in this repository, its Cloudflare Worker (`src/worker.js`) and the backup worker (`backup-worker/`), and how the app uses Supabase (authentication, row-level security on user data).

Out of scope: problems in Supabase, Cloudflare or other third-party services themselves (report those to the provider), denial-of-service and spam testing, and social engineering.

Please don't access, change or delete other people's data while testing. Use your own test account.

## Supported versions

Only the latest version (the one live on the site) gets security fixes.
