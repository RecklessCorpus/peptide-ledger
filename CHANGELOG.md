# Peptide Ledger changelog

Every change bumps `APP_VERSION` in `public/index.html` (shown next to the title in the app) and adds a line here.

## 1.41.5
- Security headers now also set in `public/_headers`, because static files are served without running the Worker (v1.41.4 only covered /ics and the manifest).

## 1.41.4
- Security headers on every response from the site Worker: HSTS (6 months), nosniff, X-Frame-Options DENY, Referrer-Policy. Found by the SOC bots. Cloudflare "Always Use HTTPS" now redirects http to https.

## 1.41.3
- SOC bots (no user impact): live-site checks skip (not fail) when Cloudflare Bot Fight Mode challenges the bot. Bot Fight Mode stays on; the Supabase access and Turnstile checks still run.

## 1.41.2
- **Fix:** the app failed to load in v1.41.1 (removing the beta banner also removed the start of the Log tab). Restored.
- SOC bots (no user impact): fixed a false "backup is stale" alarm. R2 lists object fields in a different order than S3, so the bot paired file names with the wrong dates and skipped every other backup.

## 1.41.1
- Removed the weekly "Beta: found a bug or have an idea? Email us" banner. Feedback stays in More → About → Send feedback by email.

## 1.41.0
- Update legal pages: health data policy rewritten; legal contact is now hello@recklessapps.com (privacy, terms, health data, README); in-app support stays support@peptideledger.app; postal address removed from privacy and terms; Data Deletion page merged into the health data policy (/data-deletion redirects to /health-data#delete); privacy and terms state the 18+ age requirement; privacy adds providers under contract, "about 4 weeks" backups, appeals and regulator line.

## 1.40.9
- SOC bots (no user impact): live checks send an `x-soc-bot` header (secret `SOC_BOT_TOKEN`) so a Cloudflare WAF skip rule can let them past bot protection; R2 account ID accepts the full S3 endpoint and is validated.

## 1.40.8
- Account emails now come from noreply@peptideledger.app via Resend (was IONOS). Privacy, health data and data deletion pages and the guide updated to match.

## 1.40.7
- About card: removed the Source (GitHub) row. Privacy policy and README: bug reports go to support@peptideledger.app instead of GitHub Issues (repo going private). Email templates: removed the GitHub footer link; invite points bug reports to support@peptideledger.app. About card: "Made by RecklessApps LLC" links to recklessapps.com; email footer adds "© RecklessApps LLC" linked there.

## 1.40.6
- Consent version back to 2026-12-15: no re-prompt for the operator change during closed beta (planned for open beta).

## 1.40.5
- Log a dose: vial info drops the amount left (already shown in the vial drop-down).

## 1.40.4
- Log a dose: vial info now in mg (mg/mL · mg/unit · mg left) to match the vial drop-down.

## 1.40.3
- Log a dose: shorter vial info line (mcg/mL · mcg/unit · left) and a shorter math disclaimer that no longer mentions whether a dose is "right for you".

## 1.40.2
- About card and README: removed the "Built with the help of Claude" line.

## 1.40.1
- Operator updated to RecklessApps LLC; consent version bumped. Policy pages, sync privacy note and feedback text use "we"; About shows "Operated by RecklessApps LLC"; the sync consent box names RecklessApps LLC, and every signed-in account is asked to confirm again. Copyright lines (LICENSE, README) left unchanged for now.

## 1.40.0
- RecklessApps LLC now operates Peptide Ledger: Terms (agreement is with RecklessApps LLC, contact §22 with the LLC mailing address), Privacy, About card (Developer), LICENSE/README copyright, email template footers. Contact email is now support@peptideledger.app everywhere (GitHub issue templates, legal pages, SECURITY.md, feedback link, guide).

## 1.39.7
- SOC bots (no user impact): Promise Guard checks no typed data leaves the device, no secrets in the repo, and (weekly) live security headers, /ics origin check, signed-out database access and Turnstile. Ops Auditor checks daily that backups land and expire within 4 weeks, the docs still state these promises, and no serious code-scanning alert is left open. Failures open `soc-bot` issues. See tests/soc/README.md.

## 1.39.6
- iPhone Add to calendar: Brave, Chrome, Firefox, Edge and other non-Safari iOS browsers use the link method (they re-download the POST response as an empty GET, showing "Invalid calendar file"). Safari and the home-screen app keep the POST. The Worker's error now tells you to tap "Try the other way".

## 1.39.5
- iPhone Add to calendar now sends the file to `/ics` in a POST body (not the URL), so names/doses stay out of browser history and request logs. The Worker only accepts POSTs from the app's own origin (stops others making calendar links on our domain). A "Didn't open? Try the other way" button falls back to the old link. Privacy, Terms §6 and guide updated.

## 1.39.4
- Terms: "These Terms are an agreement between you and Kris Corpus, an individual" (to switch to the LLC once formed); §5 opens with "Check every result." Calculator/Log "Math only" note adds "Check every result."

## 1.39.3
- More → Data: each button now has a short lead-in line (New here? / Done looking around? / Starting over?).

## 1.39.2
- Developer rules: Supabase log lookups only for real alerts, with short time windows, to keep Log Query usage low (no user impact).

## 1.39.1
- Spending → By source: the button now reads **Show more** / **Show less**.

## 1.39.0
- Load example data no longer stacks duplicate copies (#36). While example data is loaded, only **Remove example data** shows.
- Spending card cleanup (#33): the explanation sentences move behind a **How it's counted** toggle, diluent spend gets its own **Diluents** box, and By source shows the top 3 with **Show more**.

## 1.38.3
- Health-data consent box now reads "I allow this app to store the health information I enter…".

## 1.38.2
- In the app, the legal buttons are replaced by a "Legal:" line of links (Privacy · Terms · Health Data · Data Deletion) in More → About and the sign-in, consent and first-visit sheets. The policy pages keep their buttons. "Delete Data" is renamed "Data Deletion".

## 1.38.1
- Adds "For informational and record-keeping purposes only" to the calculator result note, the About card and Terms §1.

## 1.38.0
- New "Delete your data" page (`data-deletion.html`): in-app account deletion steps, erasing a device, the email route, and what is deleted when. The Delete Data button now opens it; the health data policy links to it.

## 1.37.1
- Privacy · Terms · Health Data · Delete Data buttons now show only in More → About (and the sheets and policy pages), not at the bottom of every screen.

## 1.37.0
- Sync consent: after any sign-in, and before the first download or upload, the app checks for a sync consent record (new `consents` table, migrations `create_consents` and `grant_consents_authenticated`). If it is missing, a "Before your data syncs" sheet asks for two separate boxes (18+/Terms/Privacy, and health-data consent). "Not now" keeps sync paused without wiping or signing out, and offers a backup download and Delete account. If the check fails, nothing syncs.
- Create account: the single agreement box is replaced by the same two boxes; that consent is recorded on the first sign-in.
- First-visit sheet no longer bundles health-data consent; it says consent is asked before anything is uploaded.
- New Consumer Health Data Privacy Policy page (`health-data.html`) with a "Delete your data" section.
- Privacy · Terms · Health Data · Delete Data buttons on the main screen, the first-visit, sign-in and consent sheets, More → About, and at the top of each policy page (with an "On this page" list).
- In-app privacy text and About card now match the privacy policy on when account data is looked at.
- Privacy policy: operator named, more stored fields listed (lot, source, cost, COA link, injection sites, meal timing), calendar bullet corrected, new "Where you live" section.
- Terms: §6 calendar wording, §9 "does not sell", §18 US-operated line.
- Calendar: "Include names and doses" is off by default (iPhone label says it is sent through the app's server); schedule notes are never put in the iPhone `/ics` link. Worker observability logs turned off.
- Calculator "Math only" line ends with "Check it yourself."

## 1.36.5
- iPhone calendar sheet: adds "By tapping Add to my calendar, you choose to send this file through the server as described."

## 1.36.4
- iPhone Add to calendar restored to the `/ics?d=…` link (on-device data: links and Files don't open Calendar on iOS, tested by Kris). Android/computers stay on-device. The sheet, guide, privacy policy and Terms §6 now disclose that on iPhone the file (with names/doses if the box is ticked) passes through the server in a link, isn't stored, and may appear in browser history and short-lived logs.

## 1.36.3
- iPhone Add to calendar: opens the file as an on-device data: link so iOS shows the Add to Calendar preview (the share sheet had no Calendar option). If it doesn't open, a "Save the file instead" button uses the share sheet. Still nothing sent to a server.

## 1.36.2
- First-visit screen: calculations use only what you enter and cannot verify vial contents, authenticity or concentration; consent line says where data is stored (this device only, or also the cloud database with an account).
- Privacy policy: new Security incidents section; Web Analytics (page counter, no app data) separated from operational/security logs.

## 1.36.1
- SECURITY.md: progress updates (no fixed deadline), responsible-disclosure section, accidental personal-data exposure rules, and integration/configuration issues with Supabase/Cloudflare are in scope. No app changes.

## 1.36.0
- Privacy: Add to calendar now builds the .ics file on the device only (download, or the iPhone share sheet). The old `/ics?d=…` link, which carried peptide names and doses in the URL, is retired (the worker returns 410 without reading it). Regression test added.
- Calculator and Log results show a short "Math only" line; the Calculator shows a one-time "How this calculator works" note.
- Privacy policy (effective Dec 14): database region (AWS us-west-2, Oregon), backups stored with Cloudflare and kept 4 weeks, short-lived provider logs and email records, and narrower, realistic developer-access wording. Terms §6/§8 aligned.

## 1.35.0
- Agreement: the first-visit "Before you start" screen now confirms 18+ and consent to storing the health info you enter. Create account has a required checkbox (18+, Terms, Privacy, health-data consent); the accepted Terms version is saved in the account's sign-up metadata (no database change).

## 1.34.1
- Terms of Service: added a "Subject to change" notice at the top, a Short Version bullet, a "Last updated" date, and 14-day notice for material changes in §19. No app changes.

## 1.34.0
- **Quick start guide**: a search box at the top filters the guide as you type and highlights every match (table rows that don't match are hidden too). Under it, a numbered **Contents** list jumps to each section. Press Enter to jump to the first match; × or Esc clears.
- Guide **Common questions** refreshed: clearer push, update and start-over answers, plus new questions on duplicate doses, overdrawn vials, rejected numbers, Android Back, signing in again, COA links, diluent types and the Inventory tab.

## 1.33.4
- The bottom bar button **Vials** is now **Inventory**, matching the screen title (it holds vials and diluent bottles). Same icon and place.

## 1.33.3
- Layout: the Open COA button text is centered, and the mixing fields (diluent, bottle, split, pen, mixed on) are spaced like the rest of the sheet.

## 1.33.2
- Shorter diluent bottle picker when mixing: options are grouped under "Open bottles" and "Open a sealed bottle" and read like "BAC · Lot W-100 · 5.5 mL left".

## 1.33.1
- **Diluent labels**: the Vials tab and fields now say "Diluent" instead of "Water". Types read as abbreviation + name: BAC (Bacteriostatic water), AAW (Acetic acid water), PBS (Phosphate-buffered saline), SW (Sterile water), or Other with your own name.
- **Split a mix across two bottles**: when mixing, tap "+ Split with a second diluent", pick the second bottle and enter mL or tap 10/20/25/50%. Each bottle's stock goes down by its own share, and the vial shows e.g. "BAC 80% + AAW 20%".

## 1.33.0
- **COA link on vials** (issue #32, asked by a tester). Each vial has an optional COA link (https:// only, 500 characters max). **Scan QR** on phones fills it from the lab's QR code (camera, nothing is saved but the link). **Open COA** opens it, and **Show QR** on computers draws a QR code on screen so you can open it on your phone. Vials with a link show a COA chip. Sealed vials of the same item share the link.
- Adds two small open-source libraries, loaded only when used: jsQR (Apache-2.0, iPhone scanning) and qrcode-generator (MIT).

## 1.32.0
- **Other diluents** (issue #5). Bottles on Vials → Water now have a diluent type: BAC water, acetic acid water (AAW), PBS, sterile water, or Other with your own name. Stock, low-stock and discard tracking work the same for every type, and the bottle picker when mixing lists them all. Active vials mixed from a non-BAC bottle show it (e.g. "in 2 mL AAW").
- Optional per-bottle **"Vials mixed with it: discard after (days)"**, your own number, fills in the vial's discard days when you pick that bottle to mix.
- Existing bottles stay BAC water; nothing changes for current data.

## 1.31.9
- Preview name fix (no user impact): "Ledger (Preview)" now also applies on Cloudflare version preview links (<id>-peptide-ledger-app...workers.dev), not only the preview-test alias link.

## 1.31.8
- **Preview installs are named "Ledger (Preview)"** on the home screen (Android and iPhone), so the test build can't be mixed up with the real app. It depends on the web address, so the real app keeps the name "Ledger" and nothing changes for users.

## 1.31.7
- **Small phones (320 px wide) fit again** (issue #30, found by the QA bot). The Active / Sealed / Finished / Water switch on Vials was wider than the screen, so the page zoomed out and taps could miss. It now shrinks to fit, and the app title shortens instead of running under Calc.

- QA bot (no user impact): the expired sign-in test steps its fake clock in 5-second ticks so it no longer flakes on slow CI runners.

## 1.31.6
Fixes for bugs the QA bots found:
- **Back button closes the open screen** (issue #29). On Android (and the browser Back button), Back now closes an open sheet or pop-up instead of leaving the app.
- **No more 0 doses** (issue #27). An amount so small it rounds to 0 (or too big to count) is blocked when logging or editing a dose.
- **Check-in limits** (issue #28). Weight over 1,500 lb (680 kg) or waist over 100 in (254 cm) shows "looks wrong, check for a typo" instead of saving. The Progress chart also skips any bad point already saved, so it no longer draws broken lines.
- QA bot (no user impact): new Back-button test, and a clearer report when a tab can't be tapped (issue #30).

## 1.31.5
- **Expired sign-in now signs out cleanly** (issue #26). If your sign-in expires while the app is open and can't be renewed, the app stops trying to sync, keeps your data on this device and shows **Sign in** with a "sign in again" message. If you're just offline, it stays signed in and waits. Before, it kept asking the server for your data with a dead sign-in.
- **QA bots** (no user impact): two automated testers in `tests/qa/` try to break the app in guest mode. Breaker runs scripted attacks on every push to preview-test; Monkey taps at random nightly. Failures open a `qa-bot` GitHub issue. First run found issues #27, #28 and #29.

## 1.31.4
- Docs only, no user impact: added the beta URL cleanup to the launch ("remove beta") steps in CLAUDE.md.

## 1.31.3
Fixes from beta tester feedback:
- **Editing a dose now checks what is left** (issue #17). Raising a dose in History to more than the vial has left pops up **More than is left?** with **Go back** or **Save anyway** (Save anyway waits a moment, so a double tap can't skip it). Before, it saved silently and the vial went below zero.
- **Duplicate dose warning** (issue #18). Logging the same amount from the same vial within 10 minutes asks **Log it again?** first, to catch double taps.
- **Check-in checks** (issue #19). Weight and waist must be more than 0. A weight or waist more than 10% away from your previous check-in (e.g. 138 instead of 238 lb, or 5 instead of 25 in) pops up **Big change in weight?** (or waist) with **Go back** or **Keep it**.
- **Blend split updates as you type** when editing a blend dose (issue #20). Before, the ingredient amounts only changed after Save.
- **Warnings are now pop-ups** over the screen: **Log it again?**, **More than is left?** (Log and Taken ✓) and the edit and check-in checks. The safe choice is highlighted, and the confirm button (**Log it again**, **Log it anyway**, **Save anyway**, **Keep it**) waits a moment so a double tap can't skip it.
- Quick start guide updated.

## 1.31.1
- **Fix:** the "Sync across your devices" sign-in card no longer flashes on Log a Dose when you open the app while signed in (issue #15). It now waits for the sign-in check, then shows only if you're signed out. New users and new devices still see it right away.

## 1.31
- **Finished vials are grouped by peptide** (issue #13), like Sealed vials. The Finished tab shows one row per peptide with a count, for example **BPC-157 · 3 finished**, and the strengths under it. Tap a row to open it and see each vial; tap again to close it. Peptides keep the same order as the Sealed tab.
- Finished vial cards now show the date each vial was finished, and the lot for mixed vials.
- Select mode opens every group. Tapping a peptide's row in select mode ticks all of its vials (tap again to untick). Delete, Undo, Select all and Show archived work as before.
- Quick start guide updated.

## 1.30.10
- Dose quick-pick buttons now all use the unit you picked. In **mcg** mode they read 1,000 mcg, 2,500 mcg … 10,000 mcg instead of switching to 1 mg, 2.5 mg … 10 mg partway along. **mg** and **units** were already consistent.

## 1.30.9
- Fixed: after a split that empties both vials, the Log screen showed a blank vial picker with stale details, and **Log dose** did nothing. It now picks your next active vial (or shows the "no mixed vials" screen if none are left). It only tried to select the new vial, which had just moved to Finished.

## 1.30.8
- Tiny leftover (0.1 mg or less): **Log all from new vial** now also moves the old vial to **Finished**, as the sheet says ("treat it as empty"). Before, a 5 mg vial with 0.1 mg left stayed Active and kept showing **About 0 doses left**, because 0.1 mg is 2% of 5 mg, above the 0.5% auto-finish line. The sheet now says the old vial moves to Finished either way. Quick start guide updated.

## 1.30.7
- **Delete all sealed vials of an item** (issue #14). Editing a sealed item with more than one vial in stock, **Delete…** now offers **Delete 1 vial** or **Delete all 5…** (with the count). Delete all asks once more, naming the peptide, strength, source and lot, and says it can't be undone. Only that item's sealed vials go; mixed and finished vials stay. Handy after a typo like 100 vials instead of 10. Single vials work as before. Quick start guide updated.

## 1.30.6
- Removed the **Sealed stock** card from the Log screen. Sealed vials and **Mix 1 vial** live on the **Vials** tab (Sealed). When you have no mixed vials at all, the Log screen still offers your sealed vials to mix, so you are never stuck.

## 1.30.5
- Split and **More than is left?** sheets follow your mcg / mg setting. In mg mode, a 0.1 mg leftover now reads **0.1 mg**, not 100 mcg, matching the note under the syringe.
- Each vial row in the split sheet shows that vial's strength (for example **5 mg/mL**), so different draws for the same amount make sense when the two vials were mixed with different water.
- Tiny leftover: only **Log all from new vial** is highlighted. Before, both buttons were.
- When taking the whole dose from the new vial would leave the old vial with 0.5% or less, the sheet now says the old vial moves to Finished either way (it does, since 1.30.2), instead of saying it stays open.

## 1.30.4
- Split sheet: **Log all from new vial** now shows only when the new vial holds the whole dose. Before, a 15 IU dose split across two 10 IU vials still offered it, which would have taken 15 IU from a vial with 10 IU in it. When the new vial is short, the sheet says so and offers **Log split** only.

## 1.30.3
- Split sheet for a blend: amounts now show in the ingredient you dose by, the same way you typed the dose. A 15 mg Tesamorelin dose with 10 mg Tesamorelin left reads **Only 10 mg Tesamorelin left**, **Old vial 10 mg Tesamorelin**, **New vial 5 mg Tesamorelin**, and each row has a grey line with the whole blend it gives (13 mg of the blend: 10 mg Tesamorelin + 3 mg Ipamorelin). The **More than is left?** sheet uses the same terms. Before, these sheets showed whole-blend mg (13 mg + 6.5 mg = 19.5 mg), which was right but did not match the dose you entered. Display only; logged doses and draws are unchanged. Blends set to **Whole blend** and single peptides look the same as before.

## 1.30.2
- **Empty vials finish themselves.** When a dose (a normal log, Taken ✓, a split, or an edit) leaves a mixed vial with 0.5% or less of its amount (0.1 mg of a 20 mg vial), it moves to **Finished** and the toast says so. A split that empties both vials finishes both. Deleting or lowering a dose that brings back more than that reopens a vial the app finished itself; vials you finished by hand stay finished. Vials that are already empty are not moved until their next dose change, so mark those finished by hand once. Quick start guide updated.

## 1.30.1
- Split sheet: each vial's draw now shows in its own unit (**clicks** for a pen vial, **units** for a syringe), and so does the "All from the new vial" line. Before, both rows used the old vial's unit. Display only; the logged doses were already right.
- Editing a split dose now names both vials: **This part** and **Other part** each show the amount and the vial's strength, pen color or Syringe, mixed date, source and lot. The button reads **Open the 5 mg part** (with that part's amount) instead of **Open other part**.
- Editing the time, site, note or fasting on one part of a split dose now changes both parts, since a split is one injection. Before, changing one part's time left History showing the other part's time and hid the edited part. The amount still changes only the part you opened.

## 1.29
- **Add vials that are already used** (issue #1). Adding a vial has a third **Adding it** option, **Already used**. The vial goes straight to **Finished**, with an optional finished date. For a kit, **How many are already used?** splits it between Finished and Sealed in one save. Its cost counts as used (it shows in the Spending note with testing and discarded vials). No database change. The three **Adding it** choices are now named after the tab each one goes to: **Storage** (Sealed), **Mixing** (Active), **Already used** (Finished). The **+ Add vial** button now reads **+ Add vials** and the save button reads **Add**, since you can add several or a kit at once. Shipped together with 1.30.

## 1.30
- **Split a dose across two vials** (issue #10). When a dose is more than what is left, the confirm sheet now offers **Split with next vial**: the rest of the old vial plus the remainder from your next mixed vial of the same peptide, with the draw for each. **Log all from new vial** is also there, and a tiny leftover (0.1 mg or less) is offered as "treat as empty". A split is two normal doses sharing a `grp` id, so vial totals, backups and CSV work as before. It shows as one row in Today, History and the calendar, counts once toward a schedule and in the doses-left average, and pre-fills the full dose next time. Deleting offers both parts or just one. The old vial moves to Finished after a split (deleting the split reopens it). No database change.

## 1.28.3
- New **Terms of Service** page (More → About → Terms, and linked from the sign-up privacy note). The first-open "Before you start" screen now says "I understand and agree" and links the Terms and Privacy Policy. Everyone sees it once more after this update, and the agreement date is saved on the device. Quick start guide updated.

## 1.28.2
- Log and Taken ✓ now ask you to confirm when a dose is more than what is left in the vial, instead of silently recording it (issue #9). The dose math is unchanged. Splitting a dose across two vials is still a separate request (issue #10).
- Optional **Fasted / With food** choice (issue #6): on Log, when editing a dose, and as a **Usually taken** default on a schedule (it pre-fills Log and Taken ✓). It shows in dose history and as a new last column, `fasting`, in the CSV export. Doses without it are unchanged. Quick start guide updated.

## 1.28.1
- Today and Plan: if the amount you logged for a scheduled dose is more than about 5% off the scheduled amount, the green **Done** badge becomes an amber **Logged 3.2 mg** note. It still counts as taken. Tap it to open the dose and check the vial's strength and water (issue #11). Quick start guide updated.

## 1.28
- Vial strength now also shows in mg/mL, for example "16,667 mcg/mL (16.67 mg/mL)", on the vial card, the Log hint and the vial edit sheet (issue #12). IU vials are unchanged.
- More → About → **Send feedback by email**: opens an email to Kris with the app version and device filled in.
- Beta only: a slim banner offers the same link on every tab except Log. The ✕ hides it for 7 days (stored on this device only). Quick start guide updated.

## 1.27.5
- License: added Additional Terms to LICENSE so peptide sellers, vendors and sites run for their benefit count as commercial users, even if they call themselves research or educational organizations (no change to the app).

## 1.27.4
- License changed from AGPL-3.0 to PolyForm Noncommercial 1.0.0 (free for personal and noncommercial use; commercial use needs a separate license). LICENSE, README and the About screen updated.

## 1.27.3
- Backups now run daily (2:17 AM Eastern) instead of weekly, still kept for 4 weeks. The daily run also keeps the database active, so the separate keep-alive ping is gone. Privacy policy and README updated to match (privacy policy effective December 10, 2026).

## 1.27.2
- Backup worker: removed the temporary 30-minute backup test after a successful test run (no user impact).

## 1.27.1
- Backup worker: schedules now use day names (Cloudflare counts 1 = Sunday, so backups had been running Sundays); temporary 30-minute backup test (no user impact).

## 1.27
- New setting: More → Units and currency → **Show the Spending card**. Turn it off to hide spending totals. Costs are still saved (issue #2).

## 1.26
- Check-ins: added Stomach ache / cramping, GI upset and Tingling/numbness to the side effects list.
- Check-ins: new **Other…** option to type your own side effect. It stays in your list, and the side effects you log most move to the front. Updated the quick start guide.

## 1.25.9
- Developer notes only: added database-change and git rules to CLAUDE.md (no user impact).

## 1.25.8
- Database: faster row-level security checks, now limited to signed-in users (no user impact).

## 1.25.7
- Security hardening: tightened database function permissions (no user impact).

## 1.25.6
- Closed beta: "Create account" now explains that new accounts are invite-only for now, and offers using the app without an account. Invited testers still set their password from the invite email. Controlled by SIGNUPS_OPEN.

## 1.25.5
- Install as an app: added Mac (Safari) steps, Share → Add to Dock, with a link to Apple's guide. Also in the quick start guide.

## 1.25.4
- Added SECURITY.md: how to report a security problem privately (GitHub private reporting or email).

## 1.25.3
- About card has its "About" heading back, matching the guide's More → About directions.

## 1.25.2
- The quick start guide now lives inside the app (guide.html). Open it from More → About → Help, with Close and Back buttons and section links.

## 1.25.1
- About card redesigned: app icon and version, then a short list (Developer, Feedback, Support, Source, Privacy) and one line of fine print.

## 1.25
- Finished tab: Select (or long-press a card) to pick several finished vials, with Select all, a count and Delete (N). A confirm dialog says dose history is kept.
- Deleting shows "Deleted N vials · Undo" for about 6 seconds. Nothing is saved or synced until that window ends, the app is backgrounded or closed, or another delete starts. Undo puts the vials back exactly as they were.
- Deleted vials now leave a sync tombstone so they cannot come back from another device. This also applies to deleting a single vial.
- Dose logs are never deleted with a vial. Each log keeps its peptide name and gets the vial's lot copied onto it; the CSV export uses that lot.
- New setting, More → Finished vials: auto-archive finished vials after 30, 60, 90 or 180 days (off by default). Archived vials are hidden from Finished but keep all their data and sync; "Show archived" on the Finished tab shows them, and they can be selected and deleted there.
- Marking a vial finished (or used for testing) now records when it was finished; reopening clears it. Vials finished before this version have no date and are never auto-archived.

## 1.24.2
- Privacy policy: a Close button at the top and a clear "Back to Peptide Ledger" button at the bottom. Both return to the app (or close the tab it opened in).

## 1.24.1
- Vial form: "Discard after (days)" label shortened again, with a "Counted from the mixed date" hint, so it lines up with Ordered / made on.

## 1.24
- Add a vial: choose "Sealed, to store" (default) or "Mixing it now". Sealed hides water, BAC bottle, pen and mixed date.
- New "Ordered / made on" date for every vial. "Discard after" now reads "Discard after mixing".

## 1.23.1
- More / Less chips are styled differently from the name chips (dashed accent outline, "+8 more ▾").

## 1.23
- Add a vial: name and blend chips show 8 at a time with a More button for the rest. Your own peptides and blends come first, most used first. Typing a name filters the chips.

## 1.22.3
- Added SS-31, KPV, Epitalon and Cagrilintide to the peptide name chips.

## 1.22.2
- Blend presets: "Wolverine (BPC/TB)" is now just "Wolverine".

## 1.22.1
- Blend presets: added Deadpool (BPC-157, TB-500, Cartalax). Replaced the fixed Tirzepatide/Glycine and Semaglutide/B12 presets with Tirzepatide + …, Semaglutide + … and Retatrutide + …, which fill the main peptide and leave the second ingredient for you to type. The blend name fills in as you type (e.g. Tirzepatide/Glycine).

## 1.22
- Add a vial: "Single peptide or Blend" now comes first. Choosing Blend swaps the name chips for common blends (KLOW, GLOW, Wolverine, CJC-1295/Ipamorelin, Tesamorelin/Ipamorelin, Tirzepatide/Glycine, Semaglutide/B12) plus your own saved blends. Tapping one fills in the ingredient names (and amounts for your own blends).

## 1.21
- Doses can be entered in mg as well as mcg: Log has mcg | mg | units (or clicks), and the schedule and edit-dose screens have an mg option. Doses are still saved in mcg, so nothing changes in your history. Not shown for IU vials.

## 1.20.3
- Added the Cloudflare Web Analytics snippet so page views and visits are counted (no cookies, no personal data).

## 1.20.2
- Pen drawing restyled after a real reusable pen: clear cartridge holder with marks, chrome ring, coloured body with grip pad, dose window, and a black knurled twist knob.

## 1.20.1
- Syringe drawing: the finger flange no longer overlaps the top unit label.

## 1.20
- Log: pen vials show a pen drawing in your pen colour, with the clicks to dial in a dose window by the dial knob and the cartridge level in its window.
- Log: the syringe drawing is redrawn with a glass barrel, plunger and rubber stopper, finer unit marks and a needle hub.

## 1.19.2
- Vials: extra space at the bottom of the list so you can scroll the last vial (and its Mix button) above the Add vial button.

## 1.19.1
- Add a vial: BAC water bottle now starts at Not tracked. It picks your open bottle only once you enter water added (mL), unless you chose a bottle yourself.

## 1.19
- Blends: doses are entered by one ingredient instead of the combined total. Log has a "Dose by" switch for each blend vial (first ingredient by default, or Whole blend). The draw amount, quick-fill, dose chips and "left in vial" use that ingredient, and each log still lists every ingredient.
- Blend vials show each ingredient's concentration (mcg/mL and mcg per unit) in the vial form and on Log.
- Marking a scheduled blend dose done treats the schedule amount as the chosen ingredient.

## 1.18.1
- Vial form: Storage moved above Cost so the vial cost and lot testing cost sit together.

## 1.18
- Add a vial: count by Vials or Kits. Kits asks for the number of kits and vials per kit (default 10) and adds that many sealed vials (up to 100 at once).
- Vial cost can be entered Per vial, Per kit or as a Total (Whole lot when editing). The app shows the per-vial price and saves the cost per vial, so spending and older data work the same.

## 1.17
- Vials: new "Testing cost for this lot" field. Enter the total you paid for lab testing once; it is split evenly across every vial with the same name, source and lot. Cost per mg on the vial includes its share.
- More → Spending shows Lab testing and Vials + testing separately from vial cost, with a line saying how many lots it covers.
- Add a vial no longer shows the list of sealed vials to mix at the top. Use the Mix button on each sealed vial instead.

## 1.16
- Units and currency: More → Units and currency lets you choose kg or lb, cm or in, and your currency. New users start with the units and currency of their device region. Existing accounts and backups keep lb, in and $ until changed. Check-ins are still saved as lb and in and converted for display, so no saved numbers change. Currency changes the symbol and number format only; amounts are not converted.
- Spending and cost-per-mg use the chosen currency format (for example €1.234,50 or ¥1,500). The chart title names the currency.
- Fixed: on devices that use a comma as the decimal mark, the Log form's quick-fill for the last dose in units could drop the decimal (1,5 became 15).
- Schedule times follow the device's 12 or 24 hour setting.

## 1.15.2
- Invite links: opening a Supabase invite email now shows a "Welcome! Set your password" screen so invited testers can finish setting up their account.
- Added a branded Invite user email template (supabase/email-templates/invite-user.html).

## 1.15.1
- Calendar export: the schedule end date is now written in UTC, so Apple Calendar fills in "End Repeat" instead of showing Never.

## 1.15
- Schedules can have an end date. After it, the schedule stops showing as due, the calendar stops planning it, and it is marked Ended. Calendar reminders made with Add to my calendar stop on that date.
## 1.14.2
- Fixed: Pause and Delete on a saved schedule (and other buttons below the Save bar) were partly hidden behind the Save bar.
- Install instructions on More now include Windows and Mac computers (Edge or Chrome), with Microsoft's guide.
## 1.14.1
- Add to my calendar now opens Apple Calendar's Add All screen on iPhone (Safari, Brave and others). The site serves the reminder file from a real web address instead of an in-page link iPhones block. Nothing is stored.
## 1.14
- Add reminders to my calendar (Plan → Schedules): creates repeating events with an alert for chosen schedules, in Apple, Google, Samsung or Outlook calendars. Choose alert time and whether the peptide name shows.
## 1.13.3
- BETA tag next to the version in the header and the About card, with a line asking testers to report issues on GitHub. One switch (IS_BETA) removes it at launch.
## 1.13.2
- Password reset: the Choose a new password screen can no longer be skipped after opening a reset link. You either save a new password or sign out (old password unchanged). It reopens if the app was closed mid-reset.
- Checkboxes (Show password and others) now visibly tick in light and dark mode.
## 1.13.1
- Cloudflare Turnstile human check switched on for sign in, create account, password reset and resend.
## 1.13
- Privacy policy page (privacy.html), linked from the account sheets and the About card.
- Ready for Cloudflare Turnstile: sign in, create account, password reset and resend show a quick human check once a site key is set.
## 1.12.3
- More → Syringe and pen: syringe size (30/50/100 units) and pen size (60/80 clicks) are now separate settings, for people who use both. Pen vials use the pen; every other vial and the calculator use the syringe.
## 1.12.2
- Pen size setting (More → Syringe): 60 or 80 clicks. Pen vials and the Pen option use it.
- The Save / Add vial / Cancel bar in forms now sits flush at the bottom of the sheet instead of floating with fields showing underneath.
## 1.12.1
- Log: when the chosen vial is in a pen, the dose switch reads mcg / clicks, quick picks are in clicks, and the drawing shows Dial to … clicks on the 60-click pen scale, whatever the syringe setting. Doses logged from a pen show clicks in Today and History.
## 1.12
- Forgot password: Sign in has a "Forgot password?" link that emails a reset link; opening it lets you choose a new password (same rules as sign-up).
- Change password button in the account sheet.
- Opening the confirm-email link now signs you in automatically.
- Expired or used links show a clear message with a way to get a new one.
## 1.11
- Header: app logo to the left of the title. The version number now sits under the title where today's date was; the date is removed.
## 1.10.3
- Calculator stays open when you tap outside it. Close it with Close or by swiping down.
## 1.10.2
- Calculator: a dose bigger than the whole vial now shows "Target dose exceeds total vial content" instead of the syringe-size warning. Works across mcg and mg.
- Calculator: under one dose per vial shows two decimals and says so (e.g. 0.67, less than one full dose).
- Calculator: zero, negative or invalid entries show a short message instead of odd numbers.
## 1.10.1
- The app page is no longer cached by browsers, so phones and home-screen installs pick up new versions on the next open instead of showing an old copy.
## 1.10
- After creating an account, a success screen replaces the red message: green checkmark, the email it was sent to, numbered next steps, a spam-folder hint, Go to sign in, and Resend email (60-second cooldown).
- Signing in before confirming now explains that the email needs confirming.
- Confirmation links return to the app.
## 1.9.2
- Sign-in and Create account sheets no longer close (and lose what you typed) when you tap outside them. Close with Not now or by swiping down.
## 1.9.1
- While any sheet is open (Calc, vials, doses and others), the page behind no longer scrolls. Close with Close, a tap outside, or by swiping the sheet down.
## 1.9
- Calculator redesigned: compact one-screen layout with Peptides (mg) or HGH / IU, quick picks for vial, water and dose (mcg or mg), and a syringe drawing of where to draw. No more vial-from-stock list or sticky result bar overlapping the picks.
- Calculator card removed from the More tab (use Calc at the top).
- Bottom tab bar sits a little lower.
## 1.8.2
- Licensed under AGPL-3.0. README with full disclaimer and how to report bugs.
- About card links to GitHub Issues for bug reports, the source code, and the developer's GitHub profile. Email stays for account help.
## 1.8.1
- Load example data removed from the empty Log and Vials screens (it lives under More, Data).
- Add to your home screen links to Apple's and Google's official guides.
## 1.8
- After the first-run notice, new users with no data are offered a look at example data; "Show me where" opens More and highlights the Data card.
- Load example data button removed from the empty Progress page.
## 1.7.5
- Remove example data now also clears sample doses left in History, including ones whose sample vial was already deleted.
## 1.7.4
- More tab: the disclaimer has its own Disclaimer card, separate from Add to your home screen.
## 1.7.3
- Claude Artifact: header no longer pushed down by a doubled top safe-area gap. No change to the web app's behavior.
## 1.7.2
- The "Before you start" notice can only be closed with I understand: tapping outside, Escape and scrolling the page behind it no longer dismiss it.
## 1.7.1
- First-run notice and More tab disclaimer add lines on prescribed compounded peptides and research-use-only products. Everyone sees the updated notice once.
## 1.7
- About card at the bottom of More: developer (Kris, aka RecklessCorpus), built with Claude, contact email, version.
- Privacy note names kris@recklesscorpus.com for written data-access requests.
## 1.6.2
- Privacy note: says Supabase encrypts data in transit and at rest, and that your data is only accessed with the user's written request and approval to fix an account problem.
## 1.6.1
- Softer privacy wording in the account sheets: your data is only opened if you ask for a restore or a fix.
## 1.6
- Version number shown next to the app title.
- Blend vials: several ingredients per vial, per-ingredient dose breakdown, CSV components column.
## 1.5
- Default syringe is U-100 (1 mL). New Pen option (60 clicks).
## 1.4
- Account sheet shows the real sync error.
## 1.3
- Stops pull-to-refresh leaving the page scrolled off screen on iOS.
## 1.2
- Sign-up password rules match Supabase (10+ chars, upper, lower, number, symbol), with a live checklist and Show password.
## 1.1
- Visible Sign in button in the header and a "Sync across your devices" banner.
## 1.0
- First hosted version: Supabase email and password accounts with sync, hosted on Cloudflare.
