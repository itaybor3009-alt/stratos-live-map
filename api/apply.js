// Stratos DefenseTech Map — "Add your company" applications
// Receives an application from the bubble form and saves it as a new row in
// the separate Airtable "Queue" table. It ONLY ever creates rows in the Queue
// table — it never reads, edits or deletes anything in the Companies table.
//
// Environment variables (Vercel):
//   AIRTABLE_QUEUE_TOKEN  token with data.records:write on the base (required)
//   AIRTABLE_BASE_ID      same base as the map (defaults to the Stratos base)
//   AIRTABLE_QUEUE_TABLE  name or ID of the queue table (defaults to "Queue")
//   APPLY_DRY_RUN=1       local testing only: validate but don't save

const BASE_ID     = process.env.AIRTABLE_BASE_ID     || "appcP80PevSpf5WY1";
const QUEUE_TABLE = process.env.AIRTABLE_QUEUE_TABLE || "Queue";

// The Queue table is a structure-only duplicate of Companies, so field IDs
// differ — write by field NAME. Note "Blurb " has a trailing space in Airtable.
const N = {
  name:          "Company Name",
  logo:          "Logo",
  website:       "Website Link",
  industry:      "Industry (Select)",
  blurb:         "Blurb ",
  fundingStage:  "Funding Stage",
  fundingNotes:  "Funding Stage Notes",
  c1Name:        "Contact 1 Name",
  c1Role:        "Contact 1 Role",
  c1LinkedIn:    "Contact 1 LinkedIn",
  c1Email:       "Contact 1 Email",
  c2Name:        "Contact 2 Name",
  c2Role:        "Contact 2 Role",
  c2LinkedIn:    "Contact 2 LinkedIn",
  c3Name:        "Contact 3 Name",
  c3Role:        "Contact 3 Role",
  c3LinkedIn:    "Contact 3 LinkedIn",
  ownership:     "Ownership",
  ownershipNote: "Ownership Note",
  stealth:       "Stealth",
  companyType:   "Company Type",
  reviewStatus:  "Review Status",
  companyStatus: "Company Status",
};

// Must match the Airtable single-select options exactly (no new options are
// ever created: typecast is off, so a mismatch is rejected, not added).
const OPTIONS = require("../apply-options.js");

const MAX_LOGO_BYTES = 3 * 1024 * 1024;          // keeps the request under Vercel's 4.5 MB limit
const LOGO_TYPES = ["image/png", "image/jpeg", "image/svg+xml", "image/webp", "image/gif"];
const MIN_FILL_MS = 4000;                         // bots submit instantly
const RATE = { windowMs: 10 * 60 * 1000, max: 5 }; // per IP, best effort (per server instance)
const hits = new Map();

const clean = (v, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isUrl = (v) => { try { const u = new URL(v); return u.protocol === "https:" || u.protocol === "http:"; } catch { return false; } };
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const isLinkedIn = (v) => isUrl(v) && /(^|\.)linkedin\.com$/i.test(new URL(v).hostname);

function validate(b) {
  const errors = {};
  const v = {
    name:          clean(b.name, 120),
    website:       clean(b.website, 300),
    blurb:         clean(b.blurb, 300),
    industry:      clean(b.industry, 100),
    companyType:   clean(b.companyType, 40),
    stealth:       b.stealth === true || b.stealth === "yes",
    stealthAnswer: b.stealth,
    ownership:     clean(b.ownership, 40),
    ownershipNote: clean(b.ownershipNote, 120),
    fundingStage:  clean(b.fundingStage, 40),
    fundingNotes:  clean(b.fundingNotes, 1000),
    c1Name: clean(b.c1Name, 120), c1Role: clean(b.c1Role, 120), c1LinkedIn: clean(b.c1LinkedIn, 300), c1Email: clean(b.c1Email, 200),
    c2Name: clean(b.c2Name, 120), c2Role: clean(b.c2Role, 120), c2LinkedIn: clean(b.c2LinkedIn, 300),
    c3Name: clean(b.c3Name, 120), c3Role: clean(b.c3Role, 120), c3LinkedIn: clean(b.c3LinkedIn, 300),
  };

  const req = (k) => { if (!v[k]) errors[k] = "required"; };
  // Government units / programs (Ownership N/A, not investors) have no funding stage
  const noFunding = OPTIONS.fundingNotNeeded({ ownership: v.ownership, industry: v.industry });
  if (noFunding) v.fundingStage = "Unknown";   // notes still saved if they wrote any
  // Investors type their fund size into the notes; Stratos sets the exact AUM option on approval
  else if (OPTIONS.isInvestor({ industry: v.industry })) v.fundingStage = "AUM undisclosed";
  ["name", "website", "blurb", "industry", "companyType", "ownership", "fundingStage",
   "c1Name", "c1Role", "c1LinkedIn", "c1Email"].forEach(req);
  if (!noFunding) req("fundingNotes");
  if (v.stealthAnswer !== "yes" && v.stealthAnswer !== "no" && typeof v.stealthAnswer !== "boolean") errors.stealth = "required";

  if (v.website && !isUrl(v.website)) errors.website = "invalid";
  if (v.c1Email && !isEmail(v.c1Email)) errors.c1Email = "invalid";
  if (v.c1LinkedIn && !isLinkedIn(v.c1LinkedIn)) errors.c1LinkedIn = "invalid";
  if (v.industry && !OPTIONS.industry.includes(v.industry)) errors.industry = "invalid";
  if (v.companyType && !OPTIONS.companyType.includes(v.companyType)) errors.companyType = "invalid";
  if (v.ownership && !OPTIONS.ownership.includes(v.ownership)) errors.ownership = "invalid";
  if (v.fundingStage && !OPTIONS.fundingStage.includes(v.fundingStage)) errors.fundingStage = "invalid";
  if (OPTIONS.needsOwnershipNote.includes(v.ownership) && !v.ownershipNote) errors.ownershipNote = "required";

  // Contacts 2 and 3 are optional, but a started contact must have name + role
  for (const n of [2, 3]) {
    const name = v[`c${n}Name`], role = v[`c${n}Role`], li = v[`c${n}LinkedIn`];
    if (name || role || li) {
      if (!name) errors[`c${n}Name`] = "required";
      if (!role) errors[`c${n}Role`] = "required";
    }
    if (li && !isLinkedIn(li)) errors[`c${n}LinkedIn`] = "invalid";
  }

  // Logo: required, base64, image, size-limited
  const logo = b.logo || {};
  const type = clean(logo.type, 60).toLowerCase();
  const data = typeof logo.data === "string" ? logo.data.replace(/^data:[^,]*,/, "") : "";
  const bytes = Math.floor(data.length * 3 / 4);
  if (!data) errors.logo = "required";
  else if (!LOGO_TYPES.includes(type)) errors.logo = "invalid_type";
  else if (bytes > MAX_LOGO_BYTES) errors.logo = "too_large";
  v.logo = { type, data, filename: clean(logo.name, 120).replace(/[^\w.\- ]/g, "_") || "logo" };

  return { v, errors };
}

function toFields(v) {
  const f = {
    [N.name]: v.name,
    [N.website]: v.website,
    [N.blurb]: v.blurb,
    [N.industry]: v.industry,
    [N.companyType]: v.companyType,
    [N.stealth]: v.stealth,
    [N.ownership]: v.ownership,
    [N.fundingStage]: v.fundingStage,
    [N.c1Name]: v.c1Name,
    [N.c1Role]: v.c1Role,
    [N.c1LinkedIn]: v.c1LinkedIn,
    [N.c1Email]: v.c1Email,
    [N.reviewStatus]: "New",
    // applying = active in the ecosystem; stealth is carried by the Stealth tick box (the map hides either way)
    [N.companyStatus]: "Active",
  };
  if (v.ownershipNote) f[N.ownershipNote] = v.ownershipNote;
  if (v.fundingNotes) f[N.fundingNotes] = v.fundingNotes;
  for (const n of [2, 3]) {
    if (v[`c${n}Name`])     f[N[`c${n}Name`]] = v[`c${n}Name`];
    if (v[`c${n}Role`])     f[N[`c${n}Role`]] = v[`c${n}Role`];
    if (v[`c${n}LinkedIn`]) f[N[`c${n}LinkedIn`]] = v[`c${n}LinkedIn`];
  }
  return f;
}

function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE.windowMs);
  list.push(now);
  hits.set(ip, list);
  return list.length > RATE.max;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.status(405).json({ ok: false }); return; }

  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || typeof b !== "object") { res.status(400).json({ ok: false, error: "bad_request" }); return; }

  // Spam guards: hidden field must stay empty, form can't be filled instantly.
  // Bots get a normal-looking success so they don't retry.
  if (b.website2 || (Number(b.startedAt) && Date.now() - Number(b.startedAt) < MIN_FILL_MS)) {
    res.status(200).json({ ok: true }); return;
  }
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  if (rateLimited(ip)) { res.status(429).json({ ok: false, error: "too_many" }); return; }

  const { v, errors } = validate(b);
  if (Object.keys(errors).length) { res.status(400).json({ ok: false, error: "invalid", fields: errors }); return; }

  if (process.env.APPLY_DRY_RUN === "1") {
    console.log("[apply] DRY RUN — would save:", JSON.stringify(toFields(v), null, 2), `logo: ${v.logo.filename} (${v.logo.type})`);
    res.status(200).json({ ok: true, dryRun: true }); return;
  }

  const token = process.env.AIRTABLE_QUEUE_TOKEN;
  if (!token) { console.error("[apply] AIRTABLE_QUEUE_TOKEN is not set"); res.status(500).json({ ok: false, error: "server" }); return; }

  try {
    // 1) create the row
    const r = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${encodeURIComponent(QUEUE_TABLE)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ records: [{ fields: toFields(v) }], typecast: false }),
    });
    if (!r.ok) {
      console.error("[apply] create failed", r.status, await r.text());
      res.status(502).json({ ok: false, error: "server" }); return;
    }
    const recordId = (await r.json()).records[0].id;

    // 2) attach the logo to that row (Airtable direct upload, up to 5 MB)
    const up = await fetch(`https://content.airtable.com/v0/${BASE_ID}/${recordId}/${encodeURIComponent(N.logo)}/uploadAttachment`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ contentType: v.logo.type, file: v.logo.data, filename: v.logo.filename }),
    });
    if (!up.ok) {
      // The application itself is saved; Stratos can ask for the logo later.
      console.error("[apply] logo upload failed for", recordId, up.status, await up.text());
    }

    res.status(200).json({ ok: true });
  } catch (e) {
    console.error("[apply] error", e);
    res.status(500).json({ ok: false, error: "server" });
  }
};

// exposed for scripts/check-queue.js
module.exports.FIELDS = N;
