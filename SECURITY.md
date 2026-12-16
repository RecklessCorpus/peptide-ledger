# Security policy

Peptide Ledger stores health-related records for its users, so security reports are taken seriously.

## Reporting a vulnerability

Please report security problems **privately**. Do not open a public issue.

- **Preferred:** use GitHub's private reporting. Go to the **Security** tab of this repository and click **Report a vulnerability**.
- **Or email:** support@peptideledger.app with "Security" in the subject.

Include what you found, the steps to reproduce it, and what an attacker could do with it. Screenshots or a short proof of concept help.

## What to expect

- A reply within **7 days** confirming the report was received.
- Progress updates while it's being investigated, and a fix as soon as practical for confirmed issues. No fixed deadline is promised, because the time depends on the issue.
- Credit in the release notes if you'd like it.

## Responsible disclosure

Please give a reasonable chance to investigate and fix a confirmed issue before you share it publicly. We'll agree on a disclosure date together once a fix is out or a plan is in place.

## Scope

In scope: the web app in this repository, its Cloudflare Worker (`src/worker.js`) and the backup worker (`backup-worker/`), and how the app uses Supabase (authentication, row-level security on user data).

Out of scope: problems in Supabase, Cloudflare or other third-party services themselves (report those to the provider), denial-of-service and spam testing, and social engineering. Problems caused by **how this app configures or integrates** those services (for example, a Supabase policy, an auth setting, or a Worker route) are in scope.

Please don't access, change or delete other people's data while testing. Use your own test account.

If you come across someone else's personal information by accident, stop there. Don't download, keep, share or look further into it. Report only the minimum evidence needed to show the problem (for example, a record ID or a redacted screenshot), and delete anything you captured once it's reported.

## Supported versions

Only the latest version (the one live on the site) gets security fixes.
