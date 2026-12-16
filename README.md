# Peptide Ledger

> **Beta:** Peptide Ledger is being tested by a small group before its public launch. Please report anything odd on [GitHub Issues](https://github.com/RecklessCorpus/peptide-ledger/issues).

A free vial, dose and schedule tracker for peptides. It works on any phone or computer browser and can be added to your home screen like an app.

**Use it:** TBA

Operated by **RecklessApps LLC**. Source maintained by [RecklessCorpus](https://github.com/RecklessCorpus). Built with the help of Claude by Anthropic.

## What it does

- Track vials, including blends with several ingredients in one vial, and the bacteriostatic water you mix them with.
- Log doses in mcg, IU or syringe units, and see exactly where to draw on a U-100 syringe or how many clicks to dial on a pen.
- Plan repeating doses, see what is due today and review a calendar of what you took.
- Record weight, waist, mood, energy and side effects, and see trends. Use kg or lb and cm or in.
- Track spending per vial and per source, in your own currency.
- Optional free account to sync across devices. Without an account, everything stays in your browser.
- Backup and restore, plus a CSV export of your doses.

## Bug reports and feature requests

Please use the [GitHub Issues page](https://github.com/RecklessCorpus/peptide-ledger/issues). Include the version number shown next to the app title, your device and browser, and the steps that cause the problem.

For account help, or a written request to access or restore your account data, email support@peptideledger.app. Please do not post personal or health details in a public issue.

## Disclaimer

**Use at your own risk. You are responsible for your own due diligence.**

Peptide Ledger is a record-keeping tool only. It records what you enter and does the unit math. It does not recommend doses or check safety, and it is not medical advice. Double-check every calculation against your vial label and your own calculator, and follow the instructions from your prescriber or supplier.

**Prescribed peptides:** if a healthcare provider prescribed you a compounded peptide, follow their instructions and talk to them about any questions or changes.

**Research-use-only (RUO) products:** products sold as "research use only" are not approved for human use. By using this app, you acknowledge this.

The software is provided "as is", without warranty of any kind. See sections 15 and 16 of the license.

## Privacy

Full policy: https://peptideledger.recklesscorpus.com/privacy.html

Without an account, your data stays in your browser on your device. With an account, your email and the data you enter (vials, doses, schedules, check-ins) are stored in a Supabase database. Supabase encrypts data in transit and at rest. Each account can only see its own data, enforced by row-level security. The developer does not browse individual accounts and will not access your data unless you request it and approve it in writing, to try to fix a problem with your account. Nothing is sold or shared. You can delete your account and its data at any time from the app.

## How it is built

- `public/` is the whole app: one `index.html` plus icons and a local copy of the Supabase client. Cloudflare deploys it on every push to `main`.
- `src/worker.js` serves the app and one helper address, `/ics`, that hands a reminder file the browser built back to the phone as a calendar file (iPhones need this). Nothing is stored.
- `backup-worker/` is a separate scheduled Cloudflare Worker. It saves a daily private backup to a Cloudflare R2 bucket, kept for 4 weeks. It has no public URL and its Supabase key is stored as a Cloudflare secret, not in this repo.
- `CHANGELOG.md` lists every version.

The Supabase URL and publishable key in `index.html` are meant to be public. Access to data is controlled by row-level security in the database.

## License

Copyright (C) 2026 Kris (RecklessCorpus)

Peptide Ledger is source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE). You are free to use, study and modify it for personal and other noncommercial purposes. Commercial use, including use by or for sellers, vendors, labs or other businesses, needs a separate written license from the author. To ask, email support@peptideledger.app. The [LICENSE](LICENSE) includes additional terms that treat sellers and vendors of peptides or research compounds, and sites run for their benefit, as commercial users even if they call themselves research or educational organizations.

Versions released before v1.27.4 were published under AGPL-3.0, and copies you already received under that license stay under it.
