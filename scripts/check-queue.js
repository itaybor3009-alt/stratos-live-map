// Read-only check that the Airtable "Queue" table matches what the form saves.
//   node scripts/check-queue.js
// Reads AIRTABLE_QUEUE_TOKEN from .env.local. Changes nothing in Airtable.
const fs = require("fs");
const path = require("path");

const env = path.join(__dirname, "..", ".env.local");
if (fs.existsSync(env)) {
  for (const line of fs.readFileSync(env, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
const token = process.env.AIRTABLE_QUEUE_TOKEN;
const BASE = process.env.AIRTABLE_BASE_ID || "appcP80PevSpf5WY1";
const TABLE = process.env.AIRTABLE_QUEUE_TABLE || "Queue";
const { FIELDS } = require("../api/apply.js");
const O = require("../apply-options.js");

// field name → expected Airtable type(s) and the select values the form can send
const EXPECT = {
  [FIELDS.name]: ["singleLineText"],
  [FIELDS.logo]: ["multipleAttachments"],
  [FIELDS.website]: ["url", "singleLineText"],
  [FIELDS.industry]: ["singleSelect", O.industry],
  [FIELDS.blurb]: ["multilineText", "singleLineText", "richText"],
  [FIELDS.fundingStage]: ["singleSelect", O.fundingStage],
  [FIELDS.fundingNotes]: ["multilineText", "singleLineText", "richText"],
  [FIELDS.c1Name]: ["singleLineText"], [FIELDS.c1Role]: ["singleLineText"], [FIELDS.c1LinkedIn]: ["url", "singleLineText"],
  [FIELDS.c1Email]: ["email", "singleLineText"],
  [FIELDS.c2Name]: ["singleLineText"], [FIELDS.c2Role]: ["singleLineText"], [FIELDS.c2LinkedIn]: ["url", "singleLineText"],
  [FIELDS.c3Name]: ["singleLineText"], [FIELDS.c3Role]: ["singleLineText"], [FIELDS.c3LinkedIn]: ["url", "singleLineText"],
  [FIELDS.ownership]: ["singleSelect", O.ownership],
  [FIELDS.ownershipNote]: ["singleLineText", "multilineText"],
  [FIELDS.stealth]: ["checkbox"],
  [FIELDS.companyType]: ["singleSelect", O.companyType],
  [FIELDS.reviewStatus]: ["singleSelect", ["New"]],
  [FIELDS.companyStatus]: ["singleSelect", ["Active"]],
};

(async () => {
  if (!token) { console.log("✗ No key found. Paste it into .env.local after AIRTABLE_QUEUE_TOKEN="); process.exit(1); }
  const r = await fetch(`https://api.airtable.com/v0/meta/bases/${BASE}/tables`, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) {
    console.log(`✗ Airtable refused the key (${r.status}). Check it has the schema.bases:read scope and access to the Stratos base.`);
    console.log((await r.text()).slice(0, 300));
    process.exit(1);
  }
  const { tables } = await r.json();
  const t = tables.find((x) => x.name === TABLE || x.id === TABLE);
  if (!t) { console.log(`✗ No table named "${TABLE}". Tables found: ${tables.map((x) => x.name).join(", ")}`); process.exit(1); }
  console.log(`✓ Found table "${t.name}" (${t.id}) with ${t.fields.length} columns\n`);

  let problems = 0;
  for (const [name, [type, ...rest]] of Object.entries(EXPECT)) {
    const types = [type].concat(rest.filter((x) => typeof x === "string"));
    const values = rest.find((x) => Array.isArray(x));
    const f = t.fields.find((x) => x.name === name);
    if (!f) {
      const near = t.fields.find((x) => x.name.trim().toLowerCase() === name.trim().toLowerCase());
      console.log(`✗ Missing column "${name}"` + (near ? `  (found "${near.name}" — check spelling/spaces)` : ""));
      problems++; continue;
    }
    if (!types.includes(f.type)) { console.log(`✗ "${name}" is type ${f.type}, expected ${types.join(" or ")}`); problems++; continue; }
    if (values) {
      const have = (f.options?.choices || []).map((c) => c.name);
      const missing = values.filter((v) => !have.includes(v));
      if (missing.length) { console.log(`✗ "${name}" is missing choices: ${missing.join(", ")}`); problems++; continue; }
    }
    console.log(`✓ ${name}`);
  }
  const extra = t.fields.filter((x) => !(x.name in EXPECT)).map((x) => `${x.name} (${x.type})`);
  if (extra.length) console.log(`\nOther columns (fine, the form leaves them empty): ${extra.join(", ")}`);
  console.log(problems ? `\n✗ ${problems} problem(s) to fix before going live.` : "\n✓ Queue table matches the form.");
  process.exitCode = problems ? 1 : 0;
})().catch((e) => { console.log("✗ Error:", e.message); process.exit(1); });
