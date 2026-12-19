// Peptide Ledger site worker.
// Serves the static app from ./public, plus one tiny endpoint:
//   POST /ics (form field d = base64url of an .ics file, same-origin only) -> returns it as text/calendar
//   GET  /ics?d=...  -> same, kept as the iPhone fallback ("Try the other way")
// iPhone browsers only open "Add to Calendar" for a real https .ics response,
// so the app builds the file in the browser and hands it over here.
// POST keeps the file out of the URL (history, request logs). Nothing is stored.
const MAX = 16000;

// Preview builds install as "Ledger (Preview)" so they can't be mixed up with the real app.
// A preview is any Cloudflare preview URL: <alias or version>-peptide-ledger-app.<account>.workers.dev
// (for example preview-test-peptide-ledger-app...), or any host with "preview" in it.
// The real app (custom domains, and plain peptide-ledger-app.<account>.workers.dev) keeps "Ledger".
const isPreviewHost = (host) =>
  /(^|[.-])preview([.-]|$)/i.test(host) || /^[a-z0-9-]+-peptide-ledger-app\.[^.]+\.workers\.dev$/i.test(host);

function b64urlToText(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

// Security headers on every response (privacy policy: encrypted in transit; checked by the SOC bots).
const SEC_HEADERS = {
  "strict-transport-security": "max-age=15552000",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
};
function secure(res) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SEC_HEADERS)) if (!out.headers.has(k)) out.headers.set(k, v);
  return out;
}

export default {
  async fetch(request, env) {
    return secure(await handle(request, env));
  },
};

const handlers = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/ics") {
      let d = "";
      if (request.method === "POST") {
        // Only our own pages may post here, so nobody can make a calendar link on our domain.
        if (request.headers.get("origin") !== url.origin) {
          return new Response("Forbidden", { status: 403, headers: { "content-type": "text/plain" } });
        }
        try { d = String((await request.formData()).get("d") || ""); } catch (e) { d = ""; }
      } else if (request.method === "GET") {
        d = url.searchParams.get("d") || "";
      } else {
        return new Response("Method not allowed", { status: 405, headers: { allow: "GET, POST" } });
      }
      let ics = "";
      try {
        if (d.length > MAX) throw new Error("too long");
        ics = b64urlToText(d);
      } catch (e) {
        return new Response("Invalid calendar link", { status: 400, headers: { "content-type": "text/plain" } });
      }
      if (!ics.startsWith("BEGIN:VCALENDAR") || !ics.includes("END:VCALENDAR")) {
        return new Response("This calendar file did not come through. Go back to Peptide Ledger and tap \"Didn't open? Try the other way\".", { status: 400, headers: { "content-type": "text/plain; charset=utf-8" } });
      }
      return new Response(ics, {
        headers: {
          "content-type": "text/calendar; charset=utf-8",
          "content-disposition": 'inline; filename="peptide-ledger-reminders.ics"',
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
        },
      });
    }
    // The Data Deletion page is now a section of the health data policy.
    if (url.pathname === "/data-deletion" || url.pathname === "/data-deletion.html") {
      return Response.redirect(url.origin + "/health-data#delete", 301);
    }
    if (url.pathname === "/manifest.webmanifest" && isPreviewHost(url.hostname)) {
      const res = await env.ASSETS.fetch(request);
      if (!res.ok) return res;
      const m = await res.json();
      m.name = m.name + " (Preview)";
      m.short_name = m.short_name + " (Preview)";
      m.id = "./?preview"; // a separate install from the real app
      return new Response(JSON.stringify(m, null, 2), {
        headers: { "content-type": "application/manifest+json", "cache-control": "no-cache" },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
const handle = (request, env) => handlers.fetch(request, env);
