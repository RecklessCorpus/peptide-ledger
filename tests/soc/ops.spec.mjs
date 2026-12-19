// Ops Auditor: checks the operational promises in privacy.html, terms.html and SECURITY.md still hold.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createHmac, createHash } from 'node:crypto';

const read = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8').replace(/<[^>]+>/g, ' ').replace(/&rsquo;/g, '’').replace(/\s+/g, ' ');

test('docs still state the promises the bots check', () => {
  const privacy = read('public/privacy.html'), terms = read('public/terms.html'), sec = read('SECURITY.md');
  const need = [
    [privacy, /once a day/i, 'privacy: daily backup'], [privacy, /4 weeks/i, 'privacy: 4-week backup retention'],
    [privacy, /us-west-2/, 'privacy: data region'], [privacy, /AES-256/, 'privacy: encrypted at rest'],
    [privacy, /can only read its own data/i, 'privacy: per-account isolation'], [privacy, /Security incidents/i, 'privacy: incident section'],
    [privacy, /receives nothing you enter/i, 'privacy: analytics gets no app data'],
    [terms, /up to 4 weeks/i, 'terms: backup retention'], [sec, /within \*\*7 days\*\*/, 'SECURITY.md: 7-day acknowledgement'],
  ];
  const missing = need.filter(([s, re]) => !re.test(s)).map(([, , what]) => what);
  expect(missing, 'a promise changed: update the bots and the incident plan together').toEqual([]);
});

// R2 backups via the S3 API with a READ-ONLY token (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY).
// R2_ACCOUNT_ID may be the bare ID or the whole S3 endpoint.
const R2 = { acct: (process.env.R2_ACCOUNT_ID || '').trim().replace(/^https?:\/\//, '').replace(/\..*$/, ''), id: process.env.R2_ACCESS_KEY_ID, secret: process.env.R2_SECRET_ACCESS_KEY, bucket: process.env.R2_BUCKET || 'peptide-ledger-backups' };
const sha = (s) => createHash('sha256').update(s).digest('hex');
const hmac = (k, s) => createHmac('sha256', k).update(s).digest();
async function listBackups() {
  const host = `${R2.acct}.r2.cloudflarestorage.com`, out = [];
  let token = '';
  do {
    const q = new URLSearchParams({ 'list-type': '2', prefix: 'backups/', ...(token ? { 'continuation-token': token } : {}) });
    const qs = [...q].sort().map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
    const amz = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), date = amz.slice(0, 8);
    const canon = `GET\n/${R2.bucket}\n${qs}\nhost:${host}\nx-amz-content-sha256:${sha('')}\nx-amz-date:${amz}\n\nhost;x-amz-content-sha256;x-amz-date\n${sha('')}`;
    const scope = `${date}/auto/s3/aws4_request`;
    let k = hmac('AWS4' + R2.secret, date); for (const p of ['auto', 's3', 'aws4_request']) k = hmac(k, p);
    const sig = createHmac('sha256', k).update(`AWS4-HMAC-SHA256\n${amz}\n${scope}\n${sha(canon)}`).digest('hex');
    const r = await fetch(`https://${host}/${R2.bucket}?${qs}`, { headers: { 'x-amz-date': amz, 'x-amz-content-sha256': sha(''), authorization: `AWS4-HMAC-SHA256 Credential=${R2.id}/${scope}, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=${sig}` } });
    const xml = await r.text();
    if (!r.ok) throw new Error(`R2 list failed ${r.status}: ${xml.slice(0, 200)}`);
    // Parse each <Contents> block on its own: R2 doesn't keep the same tag order as S3.
    for (const [blk] of xml.matchAll(/<Contents>[\s\S]*?<\/Contents>/g)) {
      const tag = (t) => (blk.match(new RegExp(`<${t}>(.*?)</${t}>`)) || [])[1];
      out.push({ key: tag('Key'), at: Date.parse(tag('LastModified')), size: +tag('Size') });
    }
    token = (xml.match(/<NextContinuationToken>(.*?)<\/NextContinuationToken>/) || [])[1] || '';
  } while (token);
  return out;
}
test('backups: a fresh one landed and none is older than the 4-week promise', async () => {
  test.skip(!(R2.acct && R2.id && R2.secret) && !process.env.SOC_REQUIRE_R2, 'R2 read-only token not set');
  expect(R2.acct && R2.id && R2.secret, 'R2 secrets missing').toBeTruthy();
  expect(R2.acct, 'R2_ACCOUNT_ID should be 32 hex characters').toMatch(/^[0-9a-f]{32}$/);
  const list = await listBackups(); // names and dates only: backup contents are never downloaded
  expect(list.length, 'no backups at all').toBeGreaterThan(0);
  const now = Date.now(), h = (t) => ((now - t) / 36e5).toFixed(1);
  const newest = list.reduce((a, b) => (b.at > a.at ? b : a)), oldest = list.reduce((a, b) => (b.at < a.at ? b : a));
  expect(now - newest.at, `newest backup ${newest.key} is ${h(newest.at)} h old`).toBeLessThan(26 * 36e5);
  expect(newest.size, `newest backup ${newest.key} is suspiciously small`).toBeGreaterThan(100);
  expect(now - oldest.at, `oldest backup ${oldest.key} is ${h(oldest.at)} h old (promise: 4 weeks)`).toBeLessThan(29 * 864e5);
});

test('no high/critical code-scanning alert open longer than 7 days', async () => {
  const tok = process.env.GITHUB_TOKEN, repo = process.env.GITHUB_REPOSITORY;
  test.skip(!tok || !repo, 'runs in GitHub Actions only');
  const r = await fetch(`https://api.github.com/repos/${repo}/code-scanning/alerts?state=open&per_page=100`, { headers: { authorization: `Bearer ${tok}`, accept: 'application/vnd.github+json' } });
  expect(r.ok, `code-scanning API ${r.status}`).toBe(true);
  const old = (await r.json()).filter((a) => /high|critical|error/.test((a.rule || {}).security_severity_level || (a.rule || {}).severity || '') && Date.now() - Date.parse(a.created_at) > 7 * 864e5);
  expect(old.map((a) => `#${a.number} ${a.rule.id} ${a.html_url}`)).toEqual([]);
});
