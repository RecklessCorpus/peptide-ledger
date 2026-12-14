// Bot 2, "Monkey": taps and types at random, checking the app stays sane.
// Replay a failure with: MONKEY_SEED=<seed from the report> npx playwright test -c qa.config.mjs monkey
import { test, expect } from '@playwright/test';
import { openApp, vial, sealed, dose } from '../specs/helpers.mjs';
import { watchErrors, checkInvariants } from './guards.mjs';

const RUNS = Number(process.env.MONKEY_RUNS || 3);
const STEPS = Number(process.env.MONKEY_STEPS || 150);
const base = Number(process.env.MONKEY_SEED || Math.floor(Date.now() / 864e5) * 100); // default: same seed in every worker, a new one each day);
const VALUES = ['0', '-3', '1', '2.5', '250', '1e309', 'abc', '', '999999', '0.001', '<b>x</b>', '12:00', '2026-02-30'];
// Never touch sign-in or outbound links: guest mode only.
const SKIP = '#acctBtn,#signinBtn,#auGo,#auUp,#fpGo,#npGo,#fbLink,#fbBnLink,a[href^="http"],a[href^="mailto"]';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s + 0x6d2b79f5) >>> 0), (((s ^ (s >>> 15)) * (1 | s)) >>> 0) / 4294967296); }

for (let r = 0; r < RUNS; r++) {
  const seed = base + r;
  test(`monkey run seed=${seed}`, async ({ page }) => {
    test.setTimeout(STEPS * 1500 + 30_000);
    const rand = rng(seed), pick = (a) => a[Math.floor(rand() * a.length)];
    const errors = watchErrors(page);
    const v = vial('r1', 'Retatrutide', 20, 2), b = vial('b1', 'Blend', 13, 2, { parts: [{ name: 'X', mg: 10 }, { name: 'Y', mg: 3 }] });
    await openApp(page, { vials: [v, b, sealed('s1', 'Sema', 5)], doses: [dose('d1', v, 1000), dose('d2', b, 1300)] });
    page.on('dialog', (d) => d.dismiss());
    const log = [];
    for (let i = 0; i < STEPS; i++) {
      const els = await page.locator(`button:visible, input:visible, select:visible, textarea:visible, [data-dose]:visible, [role=button]:visible`).elementHandles();
      const ok = [];
      for (const e of els) if (!(await e.evaluate((n, s) => n.matches(s) || n.disabled, SKIP))) ok.push(e);
      if (!ok.length) { await page.goBack().catch(() => {}); continue; }
      const el = pick(ok);
      const desc = await el.evaluate((n) => `${n.tagName.toLowerCase()}${n.id ? '#' + n.id : ''}${n.dataset.tab ? '[tab=' + n.dataset.tab + ']' : ''} "${(n.innerText || n.value || '').trim().slice(0, 20)}"`);
      const tag = await el.evaluate((n) => (n.tagName === 'INPUT' ? n.type : n.tagName.toLowerCase()));
      try {
        if (tag === 'select') { const opts = await el.evaluate((n) => [...n.options].map((o) => o.value)); if (opts.length) await el.selectOption(pick(opts)); log.push(`select ${desc}`); }
        else if (['text', 'number', 'search', 'tel', 'textarea', 'email', 'password', 'date', 'time', 'datetime-local'].includes(tag)) { const val = pick(VALUES); await el.fill(val).catch(() => {}); log.push(`type "${val}" into ${desc}`); }
        else if (rand() < 0.05) { await page.goBack(); if (!page.url().startsWith('http://127.0.0.1')) await page.goForward(); log.push('press Back'); }
        else { await el.click({ timeout: 1500, trial: false }); log.push(`tap ${desc}`); }
      } catch { /* element vanished mid-action: fine */ }
      if (page.url().indexOf('http://127.0.0.1:4173/') !== 0) { await page.goto('/'); log.push('(left the app, came back)'); }
      if (i % 10 === 9 || i === STEPS - 1) {
        const problems = [...errors, ...(await checkInvariants(page))];
        expect(problems, `seed=${seed}, after step ${i + 1}\nLast steps:\n  ${log.slice(-12).join('\n  ')}\nProblems:\n  ${problems.join('\n  ')}`).toEqual([]);
      }
    }
  });
}
