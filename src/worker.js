// Peptide Ledger site worker.
// Serves the static app from ./public. /ics is retired (410): calendar files are
// built on the device so no health data ever travels in a URL.

// Preview builds install as "Ledger (Preview)" so they can't be mixed up with the real app.
// A preview is any Cloudflare preview URL: <alias or version>-peptide-ledger-app.<account>.workers.dev
// (for example preview-test-peptide-ledger-app...), or any host with "preview" in it.
// The real app (custom domains, and plain peptide-ledger-app.<account>.workers.dev) keeps "Ledger".
const isPreviewHost = (host) =>
  /(^|[.-])preview([.-]|$)/i.test(host) || /^[a-z0-9-]+-peptide-ledger-app\.[^.]+\.workers\.dev$/i.test(host);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/ics") {
      // Retired in v1.36.0: calendar files are now built and saved on the device.
      // Old links are refused without reading or echoing the query.
      return new Response("Gone", { status: 410, headers: { "content-type": "text/plain", "cache-control": "no-store" } });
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
