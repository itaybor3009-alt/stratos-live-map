// Local preview server — for testing on your own computer only (never deployed).
//   node scripts/dev-server.js           → http://localhost:3000  (pretend save)
//   node scripts/dev-server.js --save    → REALLY saves to the Airtable Queue table
//                                          (key read from .env.local)
// • Serves the site files.
// • /api/companies is fetched read-only from the live site, so the map shows real data.
// • /api/apply runs the real handler. Without --save it's a DRY RUN: it validates and
//   prints what it WOULD save, but sends nothing to Airtable.
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const PORT = Number(process.env.PORT) || 3000;
const LIVE = "https://stratos-live-map.vercel.app";
const SAVE = process.argv.includes("--save");
const envFile = path.join(ROOT, ".env.local");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/?
/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
if (!SAVE) process.env.APPLY_DRY_RUN = "1";
const apply = require("../api/apply.js");

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp" };

// Minimal stand-in for Vercel's req/res helpers
function vercelRes(res) {
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(o)); return res; };
  return res;
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (url.pathname === "/api/apply") {
      let raw = "";
      for await (const chunk of req) raw += chunk;
      try { req.body = JSON.parse(raw); } catch { req.body = raw; }
      return apply(req, vercelRes(res));
    }
    if (url.pathname === "/api/companies") {
      const r = await fetch(LIVE + "/api/companies");
      res.writeHead(r.status, { "Content-Type": "application/json" });
      return res.end(await r.text());
    }
    let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) {
      // logos etc. that aren't in the repo: borrow them from the live site
      const r = await fetch(LIVE + url.pathname);
      res.writeHead(r.status, { "Content-Type": r.headers.get("content-type") || "application/octet-stream" });
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    console.error(e);
    res.writeHead(500); res.end("dev server error");
  }
}).listen(PORT, () => console.log(`Preview running at http://localhost:${PORT}  ` + (SAVE ? "(applications ARE saved to Airtable Queue)" : "(applications are NOT saved)")));
