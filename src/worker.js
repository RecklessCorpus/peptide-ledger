// Peptide Ledger site worker.
// Serves the static app from ./public, plus one tiny endpoint:
//   GET /ics?d=<base64url of an .ics file>  ->  returns it as text/calendar
// iPhone browsers only open "Add to Calendar" for a real https .ics response,
// so the app builds the file in the browser and hands it over here.
// Nothing is stored: the file is decoded from the link and sent straight back.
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/ics") {
      const d = url.searchParams.get("d") || "";
      let ics = "";
      try {
        if (d.length > MAX) throw new Error("too long");
        ics = b64urlToText(d);
      } catch (e) {
        return new Response("Invalid calendar link", { status: 400, headers: { "content-type": "text/plain" } });
      }
      if (!ics.startsWith("BEGIN:VCALENDAR") || !ics.includes("END:VCALENDAR")) {
        return new Response("Invalid calendar file", { status: 400, headers: { "content-type": "text/plain" } });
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
