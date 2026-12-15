// Shared setup: start the app with known local data, offline, with the first-open notice already accepted.
const LS_KEY = 'vial-ledger-v1', PREF_KEY = 'vial-ledger-prefs-v1', ACK_KEY = 'vial-ledger-ack-v3';

export const day = (offset = 0) => { const d = new Date(Date.now() + offset * 864e5); return d.toISOString().slice(0, 10); };
export const iso = (minsAgo = 60) => new Date(Date.now() - minsAgo * 60e3).toISOString();

// A mixed (active) vial. unit 'iu' for IU vials; mg holds IU for those.
export const vial = (id, name, mg, bac, extra = {}) => ({ id, name, mg, bac, mixed: day(-1), days: 28, lot: '', source: 'Test', storage: 'Fridge', notes: '', created: Date.now(), ...extra });
export const sealed = (id, name, mg, extra = {}) => ({ id, name, mg, bac: null, mixed: '', days: 28, lot: '1', source: 'EZpeps', storage: 'Freezer', notes: '', created: Date.now(), ...extra });
export const dose = (id, v, mcg, extra = {}) => ({ id, vialId: v.id, name: v.name, mcg, units: 0, ts: iso(120), site: '', note: '', ...(v.unit === 'iu' ? { u: 'iu' } : {}), ...extra });

export async function openApp(page, { vials = [], doses = [], schedules = [], water = [], prefs = {}, hash = '', routes = null } = {}) {
  // Stay offline: only the local test server is reachable (no Supabase, Turnstile or fonts).
  await page.route('**/*', (r) => (r.request().url().startsWith('http://127.0.0.1:4173/') ? r.continue() : r.abort()));
  if (routes) await routes(page); // extra routes registered later win over the offline rule
  const state = { vials, doses, schedules, checkins: [], water, settings: { syringe: 100 }, tomb: { vials: {} } };
  await page.addInitScript(([s, p, keys]) => {
    if (sessionStorage.getItem('seeded')) return; // seed once; later reloads keep what the app saved
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem(keys[0], JSON.stringify(s));
    localStorage.setItem(keys[1], JSON.stringify(Object.assign({ mode: 'mg', vt: 'active', filter: 'all', histN: 150, pt: 'today' }, p)));
    localStorage.setItem(keys[2], JSON.stringify({ terms: '2026-12-11', t: new Date().toISOString() }));
  }, [state, prefs, [LS_KEY, PREF_KEY, ACK_KEY]]);
  await page.goto('/' + (hash ? '#' + hash : ''));
  // The app's code runs inside a closure, so wait for what it draws: the version line in the header.
  await page.waitForFunction(() => /^v\d/.test((document.getElementById('ver') || {}).textContent || ''));
}

// What the app has saved on this device right now.
export const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), LS_KEY);
export const vialById = (s, id) => s.vials.find((v) => v.id === id);

export async function logDose(page, vialId, amount) {
  await page.selectOption('#lVial', vialId);
  await page.fill('#lAmt', String(amount));
  await page.click('#lGo');
}
export const sheet = (page) => page.locator('#sheetBody');
