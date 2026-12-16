// Operator is RecklessApps LLC: no personal name or old personal email in shipped files,
// and a consent row for an older CONSENT_VERSION does not allow sync.
import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { openApp } from './helpers.mjs';

const pub = new URL('../../public/', import.meta.url);
const shipped = readdirSync(pub).filter((f) => /\.(html|js|json|webmanifest)$/.test(f));

test('no personal name or old personal email in shipped HTML/JS', () => {
  for (const f of shipped) {
    const s = readFileSync(new URL(f, pub), 'utf8');
    expect(s, f).not.toMatch(/Kris Corpus|Kristopher|kris@recklesscorpus\.com|Email Kris/i);
  }
  const app = readFileSync(new URL('index.html', pub), 'utf8');
  expect(app).toContain('I consent to RecklessApps LLC storing the health information I enter');
  expect(app).toContain('Peptide Ledger is now operated by RecklessApps LLC.');
});

const fake = (oldVersion) => `
window.__calls=[];
window.supabase={createClient:function(){
  var rows=[{kind:'health',version:'${oldVersion}'},{kind:'terms',version:'${oldVersion}'}];
  var u={id:'00000000-0000-4000-8000-00000000fa4e',email:'fake@example.invalid',user_metadata:{}};
  var sess={user:u,expires_at:Math.floor(Date.now()/1000)+3600};
  function q(table){var o={op:'select',f:{}};var b={
    select:function(){return b},eq:function(k,v){o.f[k]=v;return b},limit:function(){return b},
    insert:function(r){o.op='insert';if(table==='consents')rows=rows.concat(r);return b},
    upsert:function(){o.op='upsert';return b},delete:function(){o.op='delete';return b},
    then:function(res){window.__calls.push(table+':'+o.op);var d=table==='consents'?rows.filter(function(x){return (!o.f.kind||x.kind===o.f.kind)&&(!o.f.version||x.version===o.f.version)}):[];res({data:d,error:null})}};return b}
  return {auth:{onAuthStateChange:function(){return {data:{subscription:{unsubscribe:function(){}}}}},getSession:async function(){return {data:{session:sess}}},
    refreshSession:async function(){return {data:{session:sess}}},signOut:async function(){window.__calls.push('signOut')},setSession:async function(){return {data:{}}}},
    from:q,rpc:async function(n){window.__calls.push('rpc:'+n);return {error:null}}};
}};`;

test('consent for an older version: sync stays blocked until the new consent is given', async ({ page }) => {
  await openApp(page, { routes: (p) => p.route('**/supabase.js', (r) => r.fulfill({ contentType: 'text/javascript', body: fake('2026-12-15') })) });
  const sh = page.locator('#sheetBody');
  await expect(sh).toContainText('Before your data syncs');
  await expect(sh).toContainText('Peptide Ledger is now operated by RecklessApps LLC.');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__calls.filter((c) => c.startsWith('ledger')))).toEqual([]);
  await page.check('#cnTerms');
  await page.check('#cnHealth');
  await page.click('#cnGo');
  await expect.poll(() => page.evaluate(() => window.__calls)).toContain('ledger:select');
});
