// Telltale's website lookup on Vercel: when was the website in a message registered?
//   POST {hosts:["secure-parcel.top", ...]} -> {sites:[{host, domain, status, registered?, days?}]}
// status: "found" | "unregistered" | "hosted" (a free website service, so age means nothing) | "unknown"
// It asks the official domain registries over RDAP (free, no key). It never opens the website itself:
// requests only go to the registry addresses listed by IANA or in EXTRA below.

const TIME = 6000;
const BOOTSTRAP = "https://data.iana.org/rdap/dns.json";
// Registries that answer but aren't in IANA's list.
const EXTRA = {
  io: "https://rdap.identitydigital.services/rdap/",
  me: "https://rdap.identitydigital.services/rdap/",
  co: "https://rdap.registry.co/co/",
};
// Used if IANA's list can't be loaded.
const BASIC = {
  com: "https://rdap.verisign.com/com/v1/",
  net: "https://rdap.verisign.com/net/v1/",
  org: "https://rdap.publicinterestregistry.org/rdap/",
  top: "https://rdap.zdnsgtld.com/top/",
  xyz: "https://rdap.centralnic.com/xyz/",
};
// Anyone can put a page on these in minutes, so the age of the main domain would mislead.
const HOSTED = ["github.io", "gitlab.io", "vercel.app", "netlify.app", "web.app", "firebaseapp.com", "pages.dev", "workers.dev",
  "herokuapp.com", "onrender.com", "blogspot.com", "wordpress.com", "weebly.com", "weeblysite.com", "wixsite.com", "wixstudio.com",
  "webflow.io", "framer.website", "framer.app", "godaddysites.com", "square.site", "myshopify.com", "carrd.co", "glitch.me",
  "replit.app", "repl.co", "surge.sh", "ngrok.io", "ngrok.app", "ngrok-free.app", "trycloudflare.com", "azurewebsites.net",
  "amazonaws.com", "cloudfront.net", "r2.dev", "lovable.app", "notion.site", "sites.google.com", "docs.google.com", "forms.gle",
  "duckdns.org", "typeform.com", "jotform.com"];
// Second-level endings such as .co.uk, .com.ng and .go.ke.
const SECOND = /^(?:co|com|org|net|gov|gob|gouv|go|govt|ac|edu|sch|or|ne|ltd|plc|me|nom|web|biz|info|mil|firm|gen|ind|nhs|police|mobi|name|res|nic|id|my)$/;

/** The part someone registers: "a.b.example.co.uk" -> "example.co.uk". */
export function registrable(host) {
  const p = host.split(".");
  const n = p.length > 2 && p[p.length - 1].length === 2 && SECOND.test(p[p.length - 2]) ? 3 : 2;
  return p.slice(-n).join(".");
}

/** A clean, lower-case ASCII host name, or "" if it isn't one. */
export function cleanHost(v) {
  if (typeof v !== "string" || v.length > 253) return "";
  let h;
  try { h = new URL("http://" + v.trim()).hostname.replace(/\.$/, "").replace(/^www\./, ""); } catch { return ""; }
  return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])$/.test(h) ? h : "";
}

let registries = null, loadedAt = 0;
async function registryFor(tld, signal) {
  if (!registries || Date.now() - loadedAt > 24 * 3600_000) {
    try {
      const r = await fetch(BOOTSTRAP, { signal });
      if (!r.ok) throw new Error("bootstrap " + r.status);
      const map = {};
      for (const [tlds, urls] of (await r.json()).services) {
        const url = urls.find((u) => u.startsWith("https://"));
        if (url) for (const t of tlds) map[t] = url.endsWith("/") ? url : url + "/";
      }
      registries = map; loadedAt = Date.now();
    } catch (e) { console.error("sites:", e.message); }
  }
  return registries?.[tld] || EXTRA[tld] || BASIC[tld];
}

const cache = new Map(); // domain -> {at, value}
async function lookup(host, signal) {
  if (HOSTED.some((h) => host === h || host.endsWith("." + h))) return { host, domain: host, status: "hosted" };
  const domain = registrable(host);
  const hit = cache.get(domain);
  if (hit && Date.now() - hit.at < 3600_000) return { host, domain, ...hit.value };
  const out = { status: "unknown" };
  try {
    const base = await registryFor(domain.split(".").pop(), signal);
    if (base) {
      const r = await fetch(base + "domain/" + domain, { headers: { Accept: "application/rdap+json" }, signal });
      if (r.status === 404) out.status = "unregistered";
      else if (r.ok) {
        const ev = ((await r.json()).events || []).find((e) => e.eventAction === "registration");
        const t = Date.parse(ev?.eventDate);
        if (t > 0 && t <= Date.now() + 864e5) {
          out.status = "found";
          out.registered = new Date(t).toISOString().slice(0, 10);
          out.days = Math.max(0, Math.floor((Date.now() - t) / 864e5));
        }
      }
    }
  } catch (e) { console.error("sites:", domain.split(".").pop(), e.name); }
  if (out.status !== "unknown") { if (cache.size > 2000) cache.clear(); cache.set(domain, { at: Date.now(), value: out }); }
  return { host, domain, ...out };
}

// Best-effort limit per visitor (per server instance): 30 lookups every 10 minutes.
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 600_000);
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(ip, recent);
  return recent.length > 30;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "method" });

  // Only the page itself may call this.
  const origin = req.headers.origin;
  try { if (!origin || new URL(origin).host !== req.headers.host) return res.status(403).json({ error: "origin" }); }
  catch { return res.status(403).json({ error: "origin" }); }

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return res.status(429).json({ error: "rate_limited" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  const hosts = [...new Set((Array.isArray(body?.hosts) ? body.hosts.slice(0, 10) : []).map(cleanHost).filter(Boolean))].slice(0, 4);
  if (!hosts.length) return res.status(400).json({ error: "bad_request" });

  const signal = AbortSignal.timeout(TIME);
  return res.status(200).json({ sites: await Promise.all(hosts.map((h) => lookup(h, signal))) });
}
