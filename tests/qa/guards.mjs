// Shared checks for the QA bots. Each one returns a list of problems (empty = healthy).
import { saved } from '../specs/helpers.mjs';

// Collect uncaught page errors and console errors for one page.
export function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => { if (!/sessionStorage.*Access is denied/.test(e.message)) errors.push('pageerror: ' + e.message); }); // that one is the test seeding on about:blank
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text()); });
  return errors;
}

const bad = (n) => n !== undefined && n !== '' && (n === null || typeof n !== 'number' || !Number.isFinite(n));

// Invariants on what the app saved and what it shows.
export async function checkInvariants(page) {
  const problems = [];
  const s = await saved(page).catch(() => null);
  if (!s) return ['saved data is missing or not valid JSON'];
  for (const v of s.vials || []) {
    if (bad(v.mg) || v.mg < 0) problems.push(`vial "${v.name}" has bad strength: ${v.mg}`);
    if (v.bac !== null && v.bac !== undefined && v.bac !== '' && (bad(v.bac) || v.bac < 0)) problems.push(`vial "${v.name}" has bad water amount: ${v.bac}`);
    for (const p of v.parts || []) if (bad(p.mg) || p.mg < 0) problems.push(`blend part "${p.name}" in "${v.name}" has bad strength: ${p.mg}`);
  }
  for (const d of s.doses || []) {
    if (bad(d.mcg) || d.mcg < 0) problems.push(`dose ${d.id} (${d.name}) has bad amount: ${d.mcg}`);
    if (d.ts && isNaN(Date.parse(d.ts))) problems.push(`dose ${d.id} has bad time: ${d.ts}`);
  }
  for (const c of s.checkins || []) for (const k of ['w', 'waist']) if (c[k] !== undefined && c[k] !== null && c[k] !== '' && (bad(c[k]) || c[k] <= 0)) problems.push(`check-in has bad ${k}: ${c[k]}`);
  const text = await page.evaluate(() => document.body.innerText);
  const m = text.match(/.{0,30}\b(NaN|Infinity|undefined|\[object Object\])\b.{0,30}/);
  if (m) problems.push('screen shows: "' + m[0].replace(/\s+/g, ' ') + '"');
  if (await page.evaluate(() => window.__xss)) problems.push('injected HTML ran script (XSS)');
  return problems;
}

// Set any field's value the way a user's keyboard would, even junk in number boxes.
export async function setVal(loc, val) {
  await loc.evaluate((n, v) => { n.focus(); n.value = v; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); }, val);
}
