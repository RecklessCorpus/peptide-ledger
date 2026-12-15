// Sync consent gate, with a mocked Supabase client (never a real account).
// After sign-in, the app must not read or write the ledger until a 'health' consent row exists.
import { test, expect } from '@playwright/test';
import { openApp } from './helpers.mjs';

const fake = (hasConsent) => `
window.__calls=[];
window.supabase={createClient:function(){
  var rows=${hasConsent ? "[{kind:'health'}]" : '[]'};
  var u={id:'00000000-0000-4000-8000-00000000fa4e',email:'fake@example.invalid',user_metadata:{}};
  var sess={user:u,expires_at:Math.floor(Date.now()/1000)+3600};
  function q(table){var o={op:'select'};var b={
    select:function(){return b},eq:function(){return b},limit:function(){return b},
    insert:function(r){o.op='insert';if(table==='consents')rows=rows.concat(r);return b},
    upsert:function(){o.op='upsert';return b},delete:function(){o.op='delete';return b},
    then:function(res){window.__calls.push(table+':'+o.op);res(table==='consents'?{data:rows,error:null}:{data:[],error:null})}};return b}
  return {auth:{onAuthStateChange:function(){return {data:{subscription:{unsubscribe:function(){}}}}},getSession:async function(){return {data:{session:sess}}},
    refreshSession:async function(){return {data:{session:sess}}},signOut:async function(){window.__calls.push('signOut')},setSession:async function(){return {data:{}}}},
    from:q,rpc:async function(n){window.__calls.push('rpc:'+n);return {error:null}}};
}};`;

async function boot(page, hasConsent) {
  await openApp(page, { routes: (p) => p.route('**/supabase.js', (r) => r.fulfill({ contentType: 'text/javascript', body: fake(hasConsent) })) });
}

test('no consent on record: sheet blocks sync until both boxes are ticked', async ({ page }) => {
  await boot(page, false);
  const sh = page.locator('#sheetBody');
  await expect(sh).toContainText('Before your data syncs');
  expect(await page.evaluate(() => window.__calls.filter((c) => c.startsWith('ledger')))).toEqual([]);
  await expect(page.locator('#cnGo')).toBeDisabled();
  await page.check('#cnTerms');
  await expect(page.locator('#cnGo')).toBeDisabled();
  await page.check('#cnHealth');
  await page.click('#cnGo');
  await expect.poll(() => page.evaluate(() => window.__calls)).toContain('ledger:select');
  const calls = await page.evaluate(() => window.__calls);
  expect(calls.indexOf('consents:insert')).toBeLessThan(calls.indexOf('ledger:select'));
});

test('Not now: no sync, no sign-out, offers backup and delete', async ({ page }) => {
  await boot(page, false);
  await page.click('#cnNo');
  await expect(page.locator('#sheetBody')).toContainText('Sync is paused');
  await expect(page.locator('#cdBak')).toBeVisible();
  await expect(page.locator('#cdDel')).toBeVisible();
  await page.waitForTimeout(500);
  const calls = await page.evaluate(() => window.__calls);
  expect(calls.filter((c) => c.startsWith('ledger') || c === 'signOut')).toEqual([]);
});

test('consent already on record: syncs with no sheet', async ({ page }) => {
  await boot(page, true);
  await expect.poll(() => page.evaluate(() => window.__calls)).toContain('ledger:select');
  await expect(page.locator('#back')).toBeHidden();
});

test('legal buttons are in More > About in order, not on other tabs', async ({ page }) => {
  await openApp(page, { hash: 'more' });
  await expect(page.locator('.legal')).toHaveCount(1);
  await expect(page.locator('#aboutCard .legal a')).toHaveText(['Privacy', 'Terms', 'Health Data', 'Delete Data']);
  const h = await page.locator('#aboutCard .legal a').first().evaluate((e) => e.getBoundingClientRect().height);
  expect(h).toBeGreaterThanOrEqual(44);
});
