// Peptide Ledger site worker.
// Serves the static app from ./public, plus one tiny endpoint:
//   GET /ics?d=<base64url of an .ics file>  ->  returns it as text/calendar
// iPhone browsers only open "Add to Calendar" for a real https .ics response,
// so the app builds the file in the browser and hands it over here.
// Nothing is stored: the file is decoded from the link and sent straight back.
const MAX = 16000;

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
    return env.ASSETS.fetch(request);
  },
};
