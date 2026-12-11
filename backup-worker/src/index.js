// Peptide Ledger backup + keep-alive worker.
// Runs on a schedule only: there is no public URL that returns data.
const BACKUP_CRON = "17 7 * * MON"; // Cloudflare cron: use day names (its numbers start at 1 = Sunday)
const TEST_CRON = "*/30 * * * *"; // TEMPORARY test: backup every 30 min; remove this and the trigger after the test

async function sbFetch(env, path, init = {}) {
  const res = await fetch(env.SUPABASE_URL + path, {
    ...init,
    headers: {
      apikey: env.SUPABASE_SERVICE_KEY,
      // New sb_secret_ keys go in the apikey header only; legacy service_role JWTs also need the Bearer header.
      ...(env.SUPABASE_SERVICE_KEY.startsWith("eyJ") ? { Authorization: "Bearer " + env.SUPABASE_SERVICE_KEY } : {}),
      ...(init.headers || {}),
    },
  });
  if (!res.ok) throw new Error(path + " -> HTTP " + res.status + " " + (await res.text()).slice(0, 200));
  return res;
}

// Every row of public.ledger, paged 1000 at a time.
async function allLedgerRows(env) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const res = await sbFetch(env, "/rest/v1/ledger?select=user_id,key,data,updated&order=user_id,key", {
      headers: { Range: from + "-" + (from + 999), "Range-Unit": "items" },
    });
    const page = await res.json();
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

// Account list (id, email, dates) so data can be matched to people on restore.
async function allUsers(env) {
  const users = [];
  for (let page = 1; ; page++) {
    const res = await sbFetch(env, "/auth/v1/admin/users?page=" + page + "&per_page=1000");
    const body = await res.json();
    const list = body.users || [];
    for (const u of list) {
      users.push({ id: u.id, email: u.email, created_at: u.created_at, email_confirmed_at: u.email_confirmed_at, last_sign_in_at: u.last_sign_in_at });
    }
    if (list.length < 1000) return users;
  }
}

async function gzip(text) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Response(stream).arrayBuffer();
}

async function keepAlive(env) {
  await sbFetch(env, "/rest/v1/ledger?select=key&limit=1");
}

async function backup(env) {
  const [rows, users] = await Promise.all([allLedgerRows(env), allUsers(env)]);
  const day = new Date().toISOString().slice(0, 10);
  const body = JSON.stringify({ app: "peptide-ledger", kind: "backup", version: 1, createdAt: new Date().toISOString(), users, ledger: rows });
  await env.BACKUPS.put("backups/" + day + ".json.gz", await gzip(body), {
    httpMetadata: { contentType: "application/json", contentEncoding: "gzip" },
    customMetadata: { users: String(users.length), rows: String(rows.length) },
  });
  // Retention: delete backups older than KEEP_DAYS (an R2 lifecycle rule does the same as a second guard).
  const cutoff = Date.now() - Number(env.KEEP_DAYS || 28) * 864e5;
  let cursor;
  do {
    const list = await env.BACKUPS.list({ prefix: "backups/", cursor });
    const old = list.objects.filter((o) => o.uploaded.getTime() < cutoff).map((o) => o.key);
    if (old.length) await env.BACKUPS.delete(old);
    cursor = list.truncated ? list.cursor : undefined;
  } while (cursor);
  return { users: users.length, rows: rows.length };
}

export default {
  async scheduled(event, env, ctx) {
    if (!env.SUPABASE_SERVICE_KEY) throw new Error("SUPABASE_SERVICE_KEY secret is not set");
    if (event.cron === BACKUP_CRON || event.cron === TEST_CRON) {
      const r = await backup(env);
      console.log("backup ok", JSON.stringify(r));
    } else {
      await keepAlive(env);
      console.log("keep-alive ok");
    }
  },
  async fetch() {
    return new Response("Not found", { status: 404 });
  },
};
