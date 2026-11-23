// Stratos DefenseTech Map — "Add your company" bubble + application form.
// Self-contained: injects its own styles and markup, talks only to
// /api/apply. Everything is wrapped so a failure here can never break the map.
(function () {
  "use strict";
  try {
    if (window.__stratosApply) return;
    window.__stratosApply = true;
    var O = window.APPLY_OPTIONS;
    if (!O) { console.warn("[apply] options missing"); return; }

    var APPLIED_KEY = "stratosApplied";
    var POS_KEY = "stratosBubblePos";
    var MAX_LOGO = 3 * 1024 * 1024;
    var store = {
      get: function (s, k) { try { return window[s].getItem(k); } catch (e) { return null; } },
      set: function (s, k, v) { try { window[s].setItem(k, v); } catch (e) {} },
    };
    var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    var label = function (v) { return O.labels[v] || v; };

    /* ───────────────────────── styles ───────────────────────── */
    var font = document.createElement("link");
    font.rel = "stylesheet";
    font.href = "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&display=swap";
    document.head.appendChild(font);

    var css = [
      ".sx-bubble{position:fixed;width:168px;height:168px;z-index:6500;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}",
      ".sx-bubble.sx-drag{cursor:grabbing}",
      ".sx-bubble:focus-visible{outline:none}.sx-bubble:focus-visible svg{filter:drop-shadow(0 0 0 3px #fff)}",
      ".sx-float{width:100%;height:100%;animation:sx-drift 7s ease-in-out infinite}",
      ".sx-bubble.sx-drag .sx-float,.sx-bubble:hover .sx-float{animation-play-state:paused}",
      "@keyframes sx-drift{0%{transform:translate(0,0) rotate(0)}20%{transform:translate(5px,-7px) rotate(1.2deg)}45%{transform:translate(-4px,-3px) rotate(-.8deg)}70%{transform:translate(3px,6px) rotate(.6deg)}100%{transform:translate(0,0) rotate(0)}}",
      "@media (prefers-reduced-motion:reduce){.sx-float{animation:none}}",
      ".sx-bubble svg{width:100%;height:100%;overflow:visible;display:block;filter:drop-shadow(0 10px 24px rgba(76,29,149,.55));transition:filter .2s}",
      ".sx-bubble:hover svg{filter:drop-shadow(0 10px 30px rgba(124,58,237,.85))}",
      ".sx-label{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-top:14px;pointer-events:none}",
      ".sx-plus{font-family:'JetBrains Mono',monospace;font-weight:700;font-size:44px;line-height:1;color:#fff;text-shadow:0 0 14px rgba(255,255,255,.35)}",
      ".sx-txt{font-family:'JetBrains Mono',monospace;font-weight:500;font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#e9e5ff;text-align:center;margin-top:6px;line-height:1.35}",
      ".sx-bubble.sx-applied{cursor:default}.sx-bubble.sx-applied .sx-plus{font-size:34px}",
      "@media (max-width:600px){.sx-bubble{width:124px;height:124px}.sx-plus{font-size:32px}.sx-txt{font-size:8.5px;letter-spacing:1.2px}}",

      ".sx-ov{position:fixed;inset:0;z-index:10500;background:rgba(5,4,15,.62);backdrop-filter:blur(3px);display:none;align-items:center;justify-content:center;padding:16px;font-family:'Archivo','Segoe UI',system-ui,sans-serif;color:#e2e8f0}",
      ".sx-ov.sx-open{display:flex}",
      ".sx-modal{position:relative;width:100%;max-width:540px;height:min(640px,calc(100vh - 32px));display:flex;flex-direction:column;background:#12122a;border:1px solid #2a2a4a;border-radius:16px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6);animation:sx-pop .28s cubic-bezier(.2,.9,.3,1.2)}",
      "@keyframes sx-pop{from{transform:scale(.88);opacity:0}to{transform:scale(1);opacity:1}}",
      "@media (max-width:600px){.sx-ov{padding:0}.sx-modal{max-width:none;height:100%;border-radius:0;border:0}}",
      ".sx-head{position:relative;padding:18px 22px 16px;background:linear-gradient(100deg,#7c3aed,#6366f1 55%,#3b82f6);flex:none}",
      ".sx-head h2{margin:0;font-weight:900;font-size:20px;letter-spacing:.3px;color:#fff}",
      ".sx-head p{margin:4px 0 0;font-size:13px;color:#ede9fe}",
      ".sx-tline{position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,transparent,#ef4444 30%,#ef4444 70%,transparent)}",
      ".sx-x{position:absolute;top:10px;right:12px;width:34px;height:34px;background:none;border:0;color:#c7d2fe;font-size:24px;line-height:1;cursor:pointer;border-radius:8px}",
      ".sx-x:hover{background:rgba(255,255,255,.1)}",
      ".sx-dots{display:flex;justify-content:center;gap:9px;padding:14px 0 4px;flex:none}",
      ".sx-dot{width:9px;height:9px;border-radius:50%;background:#33335a;border:0;padding:0;cursor:default;transition:all .25s}",
      ".sx-dot.sx-done{background:#a78bfa;cursor:pointer}",
      ".sx-dot.sx-cur{background:#ef4444;width:24px;border-radius:5px}",
      ".sx-steptitle{text-align:center;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#94a3b8;padding-bottom:8px;flex:none}",
      ".sx-view{flex:1;overflow:hidden;position:relative}",
      ".sx-track{display:flex;height:100%;transition:transform .38s cubic-bezier(.4,0,.2,1)}",
      ".sx-step{flex:0 0 100%;height:100%;overflow-y:auto;padding:8px 24px 20px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px}",
      ".sx-step h3{margin:0;font-size:18px;font-weight:800;color:#fff}",
      ".sx-step .sx-sub{margin:-8px 0 0;font-size:13px;color:#94a3b8}",
      ".sx-f{display:grid;gap:6px}",
      ".sx-f>span{font-size:12px;font-weight:600;letter-spacing:.6px;text-transform:uppercase;color:#94a3b8}",
      ".sx-f input[type=text],.sx-f input[type=url],.sx-f input[type=email],.sx-f select,.sx-f textarea{width:100%;box-sizing:border-box;background:#0d0d22;border:1px solid #2a2a4a;border-radius:10px;padding:11px 12px;color:#e2e8f0;font:inherit;font-size:14px}",
      ".sx-f select{appearance:auto;color-scheme:dark}",
      ".sx-f textarea{resize:vertical;min-height:84px}",
      ".sx-f input:focus,.sx-f select:focus,.sx-f textarea:focus{outline:none;border-color:#a78bfa;box-shadow:0 0 0 3px rgba(167,139,250,.28)}",
      ".sx-f.sx-bad input,.sx-f.sx-bad select,.sx-f.sx-bad textarea,.sx-f.sx-bad .sx-file,.sx-f.sx-bad .sx-choices{border-color:#ef4444}",
      ".sx-err{font-size:12px;color:#f87171;min-height:0}",
      ".sx-hint{font-size:12px;color:#94a3b8}",
      ".sx-count{font-size:11px;color:#64748b;text-align:right}",
      ".sx-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}",
      "@media (max-width:600px){.sx-row{grid-template-columns:1fr}}",
      ".sx-file{display:flex;align-items:center;gap:12px;background:#0d0d22;border:1px dashed #2a2a4a;border-radius:10px;padding:10px 12px;cursor:pointer;font-size:14px;color:#94a3b8}",
      ".sx-file:hover{border-color:#a78bfa}",
      ".sx-file .sx-btn{background:#1e1b4b;color:#e0e7ff;border-radius:7px;padding:6px 10px;font-size:12px;font-weight:700;letter-spacing:.6px;flex:none}",
      ".sx-file img{width:44px;height:44px;object-fit:contain;background:#f1f5f9;border-radius:6px;flex:none}",
      ".sx-choices{display:flex;gap:8px;flex-wrap:wrap;border:1px solid transparent;border-radius:10px}",
      ".sx-choices label{flex:1;min-width:110px}",
      ".sx-choices input{position:absolute;opacity:0;pointer-events:none}",
      ".sx-choices span{display:block;text-align:center;padding:11px 10px;border:1px solid #2a2a4a;border-radius:10px;background:#0d0d22;cursor:pointer;font-size:14px;font-weight:600;transition:all .15s}",
      ".sx-choices input:checked+span{border-color:#a78bfa;background:linear-gradient(100deg,rgba(139,92,246,.45),rgba(59,130,246,.45));color:#fff}",
      ".sx-choices input:focus-visible+span{box-shadow:0 0 0 3px rgba(124,58,237,.35)}",
      ".sx-side label{min-width:180px}",
      ".sx-side span{display:flex;flex-direction:column;gap:3px;text-align:left;padding:12px 14px}",
      ".sx-side b{font-size:14px}.sx-side small{font-size:12px;font-weight:500;color:#a5b4fc}",
      ".sx-side input:checked+span small{color:#ede9fe}",
      ".sx-pickwrap{display:grid;gap:8px;margin-top:6px}",
      ".sx-pickwrap[hidden]{display:none}",
      ".sx-pickwrap>span{font-size:12px;font-weight:600;letter-spacing:.6px;text-transform:uppercase;color:#94a3b8}",
      ".sx-pills{display:flex;flex-wrap:wrap;gap:8px}",
      ".sx-pills label{position:relative}",
      ".sx-pills input{position:absolute;opacity:0;pointer-events:none}",
      ".sx-pills span{display:block;padding:9px 14px;border:1px solid #2f2f5a;border-radius:999px;background:#0d0d22;cursor:pointer;font-size:13.5px;font-weight:600;color:#dbe1f0;transition:all .15s}",
      ".sx-pills span:hover{border-color:#a78bfa}",
      ".sx-pills input:checked+span{border-color:#c4b5fd;background:linear-gradient(100deg,#8b5cf6,#3b82f6);color:#fff;box-shadow:0 4px 14px rgba(139,92,246,.35)}",
      ".sx-pills input:focus-visible+span{box-shadow:0 0 0 3px rgba(167,139,250,.45)}",
      ".sx-f.sx-bad .sx-pills span{border-color:#ef4444}",
      ".sx-sep{font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#c4b5fd;margin-top:4px;padding-top:12px;border-top:1px solid #23234a}",
      ".sx-sep:first-of-type{border-top:0;padding-top:0}",
      ".sx-review{display:grid;gap:18px;padding-bottom:6px}",
      ".sx-hero{display:flex;gap:16px;align-items:center;padding:18px;border-radius:14px;background:linear-gradient(120deg,rgba(139,92,246,.28),rgba(59,130,246,.22));border:1px solid rgba(167,139,250,.45)}",
      ".sx-hero .sx-logo{width:72px;height:72px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden}",
      ".sx-hero .sx-logo img{max-width:62px;max-height:62px;object-fit:contain}",
      ".sx-hero h4{margin:0;font-size:20px;font-weight:900;color:#fff}",
      ".sx-hero a{color:#c4b5fd;font-size:13px;text-decoration:none;word-break:break-all}",
      ".sx-hero p{margin:6px 0 0;font-size:13px;color:#dbe1f0;line-height:1.45}",
      ".sx-rev{position:relative;border-radius:14px;padding:16px 18px 16px 20px;background:#16163a;border:1px solid #26265a;overflow:hidden}",
      ".sx-rev:before{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--acc)}",
      ".sx-rev-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}",
      ".sx-rev-h b{font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:var(--acc)}",
      ".sx-edit{background:rgba(255,255,255,.06);border:1px solid #33336a;color:#e0e7ff;font:inherit;font-size:12px;font-weight:700;cursor:pointer;padding:5px 12px;border-radius:999px}",
      ".sx-edit:hover{border-color:#c4b5fd;color:#fff}",
      ".sx-rev ul{margin:0;padding:0;list-style:none;display:grid;gap:10px}",
      ".sx-rev li{display:flex;gap:10px;align-items:baseline;font-size:14px;line-height:1.4}",
      ".sx-rev li:before{content:'';flex:none;width:7px;height:7px;border-radius:50%;background:var(--acc);transform:translateY(-1px)}",
      ".sx-rev li em{font-style:normal;color:#94a3b8;flex:none;min-width:120px}",
      ".sx-rev li span{color:#f1f5f9;font-weight:600;word-break:break-word;white-space:pre-wrap}",
      ".sx-rev li span.sx-chip{display:inline-block;padding:3px 11px;border-radius:999px;background:var(--accbg);border:1px solid var(--acc);color:#fff;font-size:13px;font-weight:700;white-space:normal}",
      ".sx-none{color:#64748b;font-size:13px;font-style:italic;font-weight:500}",
      "@media (max-width:600px){.sx-rev li{flex-wrap:wrap}.sx-rev li em{min-width:0}.sx-hero{flex-wrap:wrap}}",
      ".sx-foot{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 22px;border-top:1px solid #23234a;background:#101026}",
      ".sx-back{background:none;border:1px solid #2a2a4a;color:#cbd5e1;border-radius:10px;padding:11px 16px;font:inherit;font-weight:700;font-size:14px;cursor:pointer}",
      ".sx-back:hover{border-color:#a78bfa;color:#fff}",
      ".sx-back[hidden]{display:block;visibility:hidden}",
      ".sx-next{margin-left:auto;border:0;border-radius:10px;padding:12px 22px;background:linear-gradient(100deg,#8b5cf6,#3b82f6);color:#fff;font:inherit;font-weight:800;font-size:14px;letter-spacing:1px;cursor:pointer}",
      ".sx-next:hover{filter:brightness(1.12)}.sx-next:disabled{opacity:.6;cursor:wait}",
      ".sx-formerr{font-size:13px;color:#f87171;text-align:center;padding:0 22px 6px;flex:none}",
      ".sx-thanks{flex:1;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px}",
      ".sx-thanks h3{margin:0 0 8px;font-size:24px;font-weight:900;color:#fff}",
      ".sx-thanks p{margin:0;color:#94a3b8}",
      ".sx-thanks i{display:block;height:3px;width:0;margin:22px auto 0;background:#ef4444;border-radius:2px;animation:sx-grow 1.4s ease forwards}",
      "@keyframes sx-grow{to{width:60%}}",
      ".sx-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;opacity:0}",
    ].join("\n");
    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    /* ───────────────────────── form definition ───────────────────────── */
    // Each step: title + fields. Field keys match what api/apply.js expects.
    var STEPS = [
      { title: "Your company", sub: "The basics, as they'll appear on the map.", fields: [
        { k: "name", t: "text", l: "Company name", req: 1, ph: "e.g. Aerium" },
        { k: "website", t: "url", l: "Website", req: 1, ph: "https://" },
        { k: "logo", t: "file", l: "Logo", req: 1 },
        { k: "blurb", t: "textarea", l: "Short description", req: 1, max: 300, ph: "What does your company do?" },
      ]},
      { title: "Where you fit", sub: "Helps us place you in the right section.", fields: [
        { k: "industry", t: "industry", l: "Your sector", req: 1 },
        { k: "companyType", t: "choice", l: "Company type", req: 1, opts: O.companyType },
        { k: "stealth", t: "choice", l: "Are you in stealth mode?", req: 1, opts: ["yes", "no"], names: { yes: "Yes", no: "No" } },
      ]},
      { title: "Ownership & funding", sub: "", fields: [
        { k: "ownership", t: "select", l: "Ownership", req: 1, opts: O.ownership },
        { k: "ownershipNote", t: "text", l: "Stock ticker, or acquirer + year", req: 1, ph: "e.g. NASDAQ: ESLT  /  Acquired by Rafael, 2024",
          when: function (d) { return O.needsOwnershipNote.indexOf(d.ownership) > -1; } },
        { k: "fundingStage", t: "select", l: "Funding stage", req: 1, groups: O.fundingGroups, hint: "Not raised yet? Choose Private." },
        { k: "fundingNotes", t: "textarea", l: "Funding details", req: 1, max: 1000, ph: "Who invested and how much? e.g. $4M seed led by …" },
      ]},
      { title: "Main contact", sub: "Who should Stratos talk to?", fields: [
        { k: "c1Name", t: "text", l: "Full name", req: 1 },
        { k: "c1Role", t: "text", l: "Role", req: 1, ph: "e.g. CEO & Co-founder" },
        { k: "c1LinkedIn", t: "url", l: "LinkedIn profile", req: 1, ph: "https://www.linkedin.com/in/…", li: 1 },
        { k: "c1Email", t: "email", l: "Email", req: 1, ph: "name@company.com" },
      ]},
      { title: "More contacts", sub: "Optional — add up to two more people.", fields: [
        { sep: "Contact 2" },
        { k: "c2Name", t: "text", l: "Full name", grp: 2 },
        { k: "c2Role", t: "text", l: "Role", grp: 2 },
        { k: "c2LinkedIn", t: "url", l: "LinkedIn profile", grp: 2, li: 1, ph: "https://www.linkedin.com/in/…" },
        { sep: "Contact 3" },
        { k: "c3Name", t: "text", l: "Full name", grp: 3 },
        { k: "c3Role", t: "text", l: "Role", grp: 3 },
        { k: "c3LinkedIn", t: "url", l: "LinkedIn profile", grp: 3, li: 1, ph: "https://www.linkedin.com/in/…" },
      ]},
      { title: "Review & apply", review: true, fields: [] },
    ];

    // Industry is picked in two parts (side, then sector) but saved as ONE Airtable value
    var SIDES = [
      { name: "Technology company", desc: "You build products, tech or solutions", group: O.industryGroups[0] },
      { name: "Investor or ecosystem", desc: "Funds, primes, government, programs", group: O.industryGroups[1] },
    ];
    var data = {};       // answers
    var logo = null;     // { name, type, data(dataURL) }
    var cur = 0, maxSeen = 0, startedAt = 0, sending = false;

    /* ───────────────────────── bubble ───────────────────────── */
    var b = document.createElement("div");
    b.className = "sx-bubble";
    b.setAttribute("role", "button");
    b.setAttribute("tabindex", "0");
    b.setAttribute("aria-label", "Add your company");
    b.innerHTML =
      '<div class="sx-float"><svg viewBox="0 0 200 200" aria-hidden="true"><defs>' +
      '<radialGradient id="sx-fill" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#c4b5fd"/><stop offset=".5" stop-color="#8b5cf6"/><stop offset="1" stop-color="#3b82f6"/></radialGradient>' +
      '<radialGradient id="sx-shine" cx="35%" cy="25%" r="35%"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<filter id="sx-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
      '<circle cx="100" cy="100" r="80" fill="url(#sx-fill)"/><circle cx="100" cy="100" r="80" fill="url(#sx-shine)"/>' +
      '<path class="sx-ring" fill="#ef4444" filter="url(#sx-glow)"/>' +
      '<text class="sx-word" x="100" font-family="Archivo" font-weight="800" font-size="27" fill="#fff" stroke="#140c33" stroke-width="5" stroke-linejoin="round" paint-order="stroke" text-anchor="middle">Stratos</text>' +
      '<rect class="sx-tbar" fill="#ef4444" filter="url(#sx-glow)" rx="1.2"/></svg></div>' +
      '<div class="sx-label"><div class="sx-plus">+</div><div class="sx-txt">Add your<br>company</div></div>';
    document.body.appendChild(b);

    (function drawRing() {
      var cx = 100, cy = 100, R = 81, wMax = 7, span = 170, steps = 90;
      var side = function (dir) {
        var outer = [], inner = [];
        for (var i = 0; i <= steps; i++) {
          var t = i / steps, a = (-90 + dir * t * span) * Math.PI / 180;
          var w = Math.max(0.4, wMax * Math.pow(1 - t, 1.9));
          outer.push([cx + (R + w / 2) * Math.cos(a), cy + (R + w / 2) * Math.sin(a)]);
          inner.push([cx + (R - w / 2) * Math.cos(a), cy + (R - w / 2) * Math.sin(a)]);
        }
        return "M" + outer.concat(inner.reverse()).map(function (p) { return p[0].toFixed(2) + " " + p[1].toFixed(2); }).join("L") + "Z";
      };
      b.querySelector(".sx-ring").setAttribute("d", side(1) + side(-1));
      var word = b.querySelector(".sx-word"), bar = b.querySelector(".sx-tbar");
      var topY = cy - R;
      word.setAttribute("y", (topY + 0.53 * 27 * 0.9).toFixed(2));
      var place = function () {
        try {
          var total = word.getComputedTextLength(), x0 = 100 - total / 2;
          var s = x0 + word.getSubStringLength(0, 1), e = x0 + word.getSubStringLength(0, 5);
          bar.setAttribute("x", (s + 1).toFixed(2)); bar.setAttribute("width", Math.max(0, e - s - 2).toFixed(2));
          bar.setAttribute("y", (topY - 1.8).toFixed(2)); bar.setAttribute("height", 3.6);
        } catch (e) {}
      };
      place();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    })();

    var clamp = function (v, a, z) { return Math.max(a, Math.min(z, v)); };
    function setPos(x, y) {
      b.style.left = clamp(x, 4, window.innerWidth - b.offsetWidth - 4) + "px";
      b.style.top = clamp(y, 4, window.innerHeight - b.offsetHeight - 4) + "px";
    }
    var saved = null;
    try { saved = JSON.parse(store.get("localStorage", POS_KEY)); } catch (e) {}
    if (saved && isFinite(saved.x) && isFinite(saved.y)) setPos(saved.x * window.innerWidth, saved.y * window.innerHeight);
    else setPos(window.innerWidth - b.offsetWidth - 28, window.innerHeight - b.offsetHeight - 28);
    window.addEventListener("resize", function () { setPos(b.offsetLeft, b.offsetTop); });

    var drag = null, moved = false;
    b.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      drag = { px: e.clientX, py: e.clientY, x: b.offsetLeft, y: b.offsetTop }; moved = false;
      try { b.setPointerCapture(e.pointerId); } catch (_) {}
    });
    b.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.px, dy = e.clientY - drag.py;
      if (!moved && Math.sqrt(dx * dx + dy * dy) < 6) return;
      moved = true; b.classList.add("sx-drag"); setPos(drag.x + dx, drag.y + dy);
    });
    var endDrag = function () {
      if (!drag) return;
      b.classList.remove("sx-drag");
      if (moved) store.set("localStorage", POS_KEY, JSON.stringify({ x: b.offsetLeft / window.innerWidth, y: b.offsetTop / window.innerHeight }));
      else openForm();
      drag = null;
    };
    b.addEventListener("pointerup", endDrag);
    b.addEventListener("pointercancel", function () { b.classList.remove("sx-drag"); drag = null; });
    b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openForm(); } });

    function markApplied() {
      b.classList.add("sx-applied");
      b.querySelector(".sx-plus").textContent = "✓";
      b.querySelector(".sx-txt").textContent = "Applied";
      b.setAttribute("aria-label", "Application sent");
    }
    if (store.get("sessionStorage", APPLIED_KEY)) markApplied();

    /* ───────────────────────── modal ───────────────────────── */
    var ov = document.createElement("div");
    ov.className = "sx-ov";
    ov.innerHTML =
      '<div class="sx-modal" role="dialog" aria-modal="true" aria-labelledby="sx-mt">' +
        '<div class="sx-head"><button type="button" class="sx-x" aria-label="Close">×</button>' +
          '<h2 id="sx-mt">Add your company</h2><p>Join the Israeli DefenseTech Ecosystem map</p><div class="sx-tline"></div></div>' +
        '<div class="sx-dots" role="tablist"></div><div class="sx-steptitle"></div>' +
        '<form class="sx-form" novalidate style="display:contents">' +
          '<input class="sx-hp" type="text" name="website2" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<div class="sx-view"><div class="sx-track"></div></div>' +
        '</form>' +
        '<div class="sx-formerr" role="alert"></div>' +
        '<div class="sx-foot"><button type="button" class="sx-back">← Back</button><button type="button" class="sx-next">Continue →</button></div>' +
        '<div class="sx-thanks"><h3>Thanks for applying!</h3><p>Stratos will contact you.</p><i></i></div>' +
      '</div>';
    document.body.appendChild(ov);

    var $ = function (s, r) { return (r || ov).querySelector(s); };
    var track = $(".sx-track"), dots = $(".sx-dots"), back = $(".sx-back"), next = $(".sx-next"), formErr = $(".sx-formerr");

    function fieldHTML(f) {
      if (f.sep) return '<div class="sx-sep">' + esc(f.sep) + "</div>";
      var id = "sx-" + f.k, h = '<div class="sx-f" data-k="' + f.k + '">';
      var lab = '<span>' + esc(f.l) + (f.req ? "" : ' <em style="text-transform:none;font-style:normal;color:#64748b">(optional)</em>') + "</span>";
      if (f.t === "industry") {
        h += '<span>Which side are you on?</span><div class="sx-choices sx-side" role="radiogroup" aria-label="Which side are you on?">';
        SIDES.forEach(function (sd, i) {
          h += '<label><input type="radio" name="industrySide" value="' + i + '"><span><b>' + esc(sd.name) + '</b><small>' + esc(sd.desc) + "</small></span></label>";
        });
        h += '</div><div class="sx-pickwrap" hidden><span>' + esc(f.l) + '</span><div class="sx-pills" role="radiogroup" aria-label="' + esc(f.l) + '"></div></div>';
        return h + '<div class="sx-err"></div></div>';
      }
      if (f.t === "choice") {
        h += lab + '<div class="sx-choices" role="radiogroup" aria-label="' + esc(f.l) + '">';
        f.opts.forEach(function (o) {
          var name = (f.names && f.names[o]) || (o === "N/A" ? "Other / N/A" : o);
          h += '<label><input type="radio" name="' + f.k + '" value="' + esc(o) + '"><span>' + esc(name) + "</span></label>";
        });
        h += "</div>";
      } else {
        h = '<label class="sx-f" data-k="' + f.k + '" for="' + id + '">' + lab;
        if (f.t === "textarea") h += '<textarea id="' + id + '" name="' + f.k + '" maxlength="' + f.max + '" placeholder="' + esc(f.ph || "") + '"></textarea><div class="sx-count"></div>';
        else if (f.t === "select") {
          h += '<select id="' + id + '" name="' + f.k + '"><option value="">Choose…</option>';
          if (f.groups) f.groups.forEach(function (g) {
            h += '<optgroup label="' + esc(g.label) + '">' + g.options.map(function (o) { return '<option value="' + esc(o) + '">' + esc(label(o)) + "</option>"; }).join("") + "</optgroup>";
          });
          else h += f.opts.map(function (o) { return '<option value="' + esc(o) + '">' + esc(label(o)) + "</option>"; }).join("");
          h += "</select>";
        } else if (f.t === "file") {
          h += '<span class="sx-file"><span class="sx-btn">UPLOAD</span><span class="sx-fname">PNG, JPG or SVG · max 3 MB</span>' +
               '<input id="' + id + '" type="file" name="logo" accept="image/png,image/jpeg,image/svg+xml,image/webp,image/gif" hidden></span>';
        } else h += '<input id="' + id + '" type="' + f.t + '" name="' + f.k + '" placeholder="' + esc(f.ph || "") + '" autocomplete="off">';
        if (f.hint) h += '<div class="sx-hint">' + esc(f.hint) + "</div>";
        h += '<div class="sx-err"></div></label>';
        return h;
      }
      if (f.hint) h += '<div class="sx-hint">' + esc(f.hint) + "</div>";
      return h + '<div class="sx-err"></div></div>';
    }

    STEPS.forEach(function (s, i) {
      var el = document.createElement("section");
      el.className = "sx-step";
      el.setAttribute("aria-label", s.title);
      el.innerHTML = (s.review ? "<h3>Review your application</h3><p class=\"sx-sub\">Check everything before you apply.</p><div class=\"sx-review\"></div>"
        : "<h3>" + esc(s.title) + "</h3>" + (s.sub ? '<p class="sx-sub">' + esc(s.sub) + "</p>" : "") + s.fields.map(fieldHTML).join(""));
      track.appendChild(el);
      var d = document.createElement("button");
      d.type = "button"; d.className = "sx-dot"; d.setAttribute("aria-label", "Step " + (i + 1) + ": " + s.title);
      d.addEventListener("click", function () { if (i <= maxSeen && i !== cur) go(i); });
      dots.appendChild(d);
    });
    var steps = track.children;

    // keep answers in `data` as the user types
    ov.addEventListener("input", function (e) {
      var t = e.target; if (!t.name || t.name === "website2" || t.type === "file") return;
      data[t.name] = t.type === "radio" ? t.value : t.value;
      var f = t.closest(".sx-f"); if (f) { f.classList.remove("sx-bad"); f.querySelector(".sx-err").textContent = ""; }
      if (t.tagName === "TEXTAREA") updateCount(t);
      if (t.name === "ownership") syncConditional();
    });
    ov.addEventListener("change", function (e) {
      var t = e.target;
      if (t.type === "radio" || t.tagName === "SELECT") {
        data[t.name] = t.value;
        var f = t.closest(".sx-f"); if (f) { f.classList.remove("sx-bad"); f.querySelector(".sx-err").textContent = ""; }
        if (t.name === "ownership") syncConditional();
        if (t.name === "industrySide") renderPills(+t.value);
      }
    });
    function renderPills(side) {
      var g = SIDES[side].group.options, wrap = $(".sx-pickwrap"), box = $(".sx-pills");
      if (g.indexOf(data.industry) < 0) data.industry = "";
      box.innerHTML = g.map(function (o) {
        return '<label><input type="radio" name="industry" value="' + esc(o) + '"' + (data.industry === o ? " checked" : "") + "><span>" + esc(label(o)) + "</span></label>";
      }).join("");
      wrap.hidden = false;
    }
    function updateCount(t) { var c = t.parentNode.querySelector(".sx-count"); if (c) c.textContent = t.value.length + " / " + t.maxLength; }
    Array.prototype.forEach.call(ov.querySelectorAll("textarea"), updateCount);

    function syncConditional() {
      STEPS.forEach(function (s) { s.fields.forEach(function (f) {
        if (!f.when) return;
        var el = ov.querySelector('.sx-f[data-k="' + f.k + '"]');
        var show = f.when(data);
        el.style.display = show ? "" : "none";
        if (!show) { data[f.k] = ""; var inp = el.querySelector("input"); if (inp) inp.value = ""; }
      }); });
    }
    syncConditional();

    // logo
    var fileInput = $("#sx-logo"), fileBox = $(".sx-file");
    fileInput.addEventListener("change", function () {
      var f = fileInput.files && fileInput.files[0], wrap = fileBox.closest(".sx-f"), err = wrap.querySelector(".sx-err");
      wrap.classList.remove("sx-bad"); err.textContent = "";
      if (!f) return;
      if (!/^image\/(png|jpeg|svg\+xml|webp|gif)$/.test(f.type)) { logo = null; bad(wrap, "Please choose a PNG, JPG, SVG or WEBP image."); return; }
      if (f.size > MAX_LOGO) { logo = null; bad(wrap, "That file is over 3 MB — please use a smaller image."); return; }
      var r = new FileReader();
      r.onload = function () {
        logo = { name: f.name, type: f.type, data: r.result };
        var old = fileBox.querySelector("img"); if (old) old.remove();
        var img = document.createElement("img"); img.src = r.result; img.alt = "";
        fileBox.insertBefore(img, fileBox.firstChild);
        fileBox.querySelector(".sx-fname").textContent = f.name;
      };
      r.readAsDataURL(f);
    });

    /* ───────────────────────── validation ───────────────────────── */
    var isUrl = function (v) { try { var u = new URL(v); return /^https?:$/.test(u.protocol) && u.hostname.indexOf(".") > 0; } catch (e) { return false; } };
    var isLi = function (v) { return isUrl(v) && /(^|\.)linkedin\.com$/i.test(new URL(v).hostname); };
    var isEmail = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); };
    function bad(wrap, msg) { wrap.classList.add("sx-bad"); wrap.querySelector(".sx-err").textContent = msg; }

    // Tidy URLs people type without https://
    function fixUrl(k) {
      var v = (data[k] || "").trim();
      if (v && !/^https?:\/\//i.test(v) && /\./.test(v)) { v = "https://" + v; data[k] = v; var el = ov.querySelector('[name="' + k + '"]'); if (el) el.value = v; }
    }

    function validateStep(i) {
      var ok = true, first = null;
      STEPS[i].fields.forEach(function (f) {
        if (!f.k) return;
        var wrap = ov.querySelector('.sx-f[data-k="' + f.k + '"]');
        if (f.when && !f.when(data)) return;
        if (f.t === "url") fixUrl(f.k);
        var v = f.k === "logo" ? logo : (data[f.k] || "").trim();
        var msg = "";
        var grpStarted = f.grp && ["Name", "Role", "LinkedIn"].some(function (x) { return (data["c" + f.grp + x] || "").trim(); });
        var required = f.req || (f.grp && grpStarted && !/LinkedIn$/.test(f.k));
        if (required && !v) msg = f.k === "logo" ? "Please upload your logo." : "This is required.";
        else if (v && f.t === "url" && f.li && !isLi(v)) msg = "Please enter a LinkedIn profile link.";
        else if (v && f.t === "url" && !isUrl(v)) msg = "Please enter a full link, e.g. https://example.com";
        else if (v && f.t === "email" && !isEmail(v)) msg = "Please enter a valid email.";
        if (msg) { bad(wrap, msg); ok = false; if (!first) first = wrap; }
      });
      if (first) { var inp = first.querySelector("input:not([type=file]),select,textarea"); if (inp) inp.focus({ preventScroll: true }); first.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
      return ok;
    }

    /* ───────────────────────── review ───────────────────────── */
    function buildReview() {
      var box = $(".sx-review");
      var val = function (k) { return (data[k] || "").trim(); };
      var li = function (lab, v, chip) {
        return "<li><em>" + esc(lab) + "</em>" + (v ? "<span" + (chip ? ' class="sx-chip"' : "") + ">" + esc(v) + "</span>" : '<span class="sx-none">—</span>') + "</li>";
      };
      var card = function (title, step, acc, accbg, inner) {
        return '<div class="sx-rev" style="--acc:' + acc + ";--accbg:" + accbg + '"><div class="sx-rev-h"><b>' + esc(title) + '</b><button type="button" class="sx-edit" data-go="' + step + '">Edit</button></div>' + inner + "</div>";
      };
      var html = "";

      // company — a hero card, close to how it will look on the map
      html += '<div class="sx-hero"><div class="sx-logo">' + (logo ? '<img src="' + esc(logo.data) + '" alt="">' : "") + "</div><div>" +
        "<h4>" + esc(val("name") || "—") + "</h4>" +
        (val("website") ? '<a href="' + esc(val("website")) + '" target="_blank" rel="noopener">' + esc(val("website").replace(/^https?:\/\//, "")) + "</a>" : "") +
        "<p>" + esc(val("blurb")) + '</p></div><button type="button" class="sx-edit" data-go="0" style="align-self:flex-start;margin-left:auto">Edit</button></div>';

      var stealth = val("stealth") === "yes" ? "Yes" : val("stealth") === "no" ? "No" : "";
      var type = val("companyType") === "N/A" ? "Other / N/A" : val("companyType");
      html += card("Where you fit", 1, "#a78bfa", "rgba(167,139,250,.2)", "<ul>" +
        li("Sector", label(val("industry")), true) + li("Company type", type, true) + li("Stealth mode", stealth, true) + "</ul>");

      html += card("Ownership & funding", 2, "#60a5fa", "rgba(96,165,250,.2)", "<ul>" +
        li("Ownership", val("ownership"), true) +
        (O.needsOwnershipNote.indexOf(val("ownership")) > -1 ? li("Ticker / acquirer", val("ownershipNote")) : "") +
        li("Funding stage", val("fundingStage"), true) + li("Funding details", val("fundingNotes")) + "</ul>");

      html += card("Main contact", 3, "#f472b6", "rgba(244,114,182,.2)", "<ul>" +
        li("Name", val("c1Name")) + li("Role", val("c1Role")) + li("Email", val("c1Email")) +
        li("LinkedIn", val("c1LinkedIn").replace(/^https?:\/\/(www\.)?/, "")) + "</ul>");

      var extra = [2, 3].filter(function (n) { return val("c" + n + "Name"); }).map(function (n) {
        var who = val("c" + n + "Name") + (val("c" + n + "Role") ? " — " + val("c" + n + "Role") : "");
        var link = val("c" + n + "LinkedIn").replace(/^https?:\/\/(www\.)?/, "");
        return "<li><span>" + esc(who) + (link ? '<br><small style="color:#94a3b8;font-weight:500">' + esc(link) + "</small>" : "") + "</span></li>";
      });
      html += card("More contacts", 4, "#2dd4bf", "rgba(45,212,191,.2)",
        extra.length ? "<ul>" + extra.join("") + "</ul>" : '<div class="sx-none">No extra contacts added</div>');

      box.innerHTML = html;
      Array.prototype.forEach.call(box.querySelectorAll("[data-go]"), function (btn) {
        btn.addEventListener("click", function () { go(+btn.getAttribute("data-go")); });
      });
    }

    /* ───────────────────────── navigation ───────────────────────── */
    function go(i) {
      cur = i; maxSeen = Math.max(maxSeen, i);
      track.style.transform = "translateX(" + (-100 * i) + "%)";
      Array.prototype.forEach.call(steps, function (s, j) { s.setAttribute("aria-hidden", j === i ? "false" : "true"); s.inert = j !== i; });
      Array.prototype.forEach.call(dots.children, function (d, j) {
        d.className = "sx-dot" + (j === i ? " sx-cur" : j <= maxSeen ? " sx-done" : "");
        d.setAttribute("aria-current", j === i ? "step" : "false");
      });
      $(".sx-steptitle").textContent = "Step " + (i + 1) + " of " + STEPS.length + " · " + STEPS[i].title;
      back.hidden = i === 0;
      next.textContent = i === STEPS.length - 1 ? "Apply" : "Continue →";
      formErr.textContent = "";
      if (STEPS[i].review) buildReview();
      steps[i].scrollTop = 0;
    }
    back.addEventListener("click", function () { if (cur > 0) go(cur - 1); });
    next.addEventListener("click", function () {
      if (STEPS[cur].review) { submit(); return; }
      if (validateStep(cur)) go(cur + 1);
    });
    ov.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "file") { e.preventDefault(); next.click(); }
    });

    function openForm() {
      if (b.classList.contains("sx-applied")) return;
      if (!startedAt) startedAt = Date.now();
      ov.classList.add("sx-open");
      document.documentElement.style.overflow = "hidden";
      go(cur);
      setTimeout(function () { var f = steps[cur].querySelector("input:not([type=file]):not([type=radio]),select,textarea"); if (f) f.focus({ preventScroll: true }); }, 300);
    }
    function closeForm() {
      ov.classList.remove("sx-open");
      document.documentElement.style.overflow = "";
      b.focus({ preventScroll: true });
    }
    $(".sx-x").addEventListener("click", closeForm);
    ov.addEventListener("mousedown", function (e) { if (e.target === ov) closeForm(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && ov.classList.contains("sx-open") && !sending) closeForm(); });

    /* ───────────────────────── submit ───────────────────────── */
    var fieldStep = {};
    STEPS.forEach(function (s, i) { s.fields.forEach(function (f) { if (f.k) fieldStep[f.k] = i; }); });

    function submit() {
      if (sending) return;
      for (var i = 0; i < STEPS.length - 1; i++) { if (!validateStep(i)) { go(i); validateStep(i); return; } }
      sending = true; next.disabled = true; next.textContent = "Sending…"; formErr.textContent = "";
      var payload = {};
      Object.keys(fieldStep).forEach(function (k) { if (k !== "logo") payload[k] = (data[k] || "").trim(); });
      payload.logo = logo;
      payload.website2 = $(".sx-hp").value;
      payload.startedAt = startedAt;
      fetch("/api/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); })
        .then(function (res) {
          if (res.body && res.body.ok) { done(); return; }
          var fields = res.body && res.body.fields;
          if (res.status === 400 && fields) {
            var ks = Object.keys(fields), target = Math.min.apply(null, ks.map(function (k) { return fieldStep[k] != null ? fieldStep[k] : 0; }));
            go(target);
            ks.forEach(function (k) { var w = ov.querySelector('.sx-f[data-k="' + k + '"]'); if (w && fieldStep[k] === target) bad(w, fields[k] === "required" ? "This is required." : "Please check this answer."); });
            return;
          }
          formErr.textContent = res.status === 429 ? "Too many attempts — please try again in a few minutes." : "Something went wrong. Please try again in a moment.";
        })
        .catch(function () { formErr.textContent = "Couldn't connect. Please check your internet and try again."; })
        .then(function () { sending = false; next.disabled = false; if (STEPS[cur].review) next.textContent = "Apply"; });
    }

    function done() {
      store.set("sessionStorage", APPLIED_KEY, "1");
      ["sx-dots", "sx-steptitle", "sx-view", "sx-foot", "sx-formerr"].forEach(function (c) { $("." + c).style.display = "none"; });
      $(".sx-thanks").style.display = "flex";
      setTimeout(function () { closeForm(); markApplied(); }, 2800);
    }
  } catch (err) {
    console.error("[apply] widget failed to start", err);
  }
})();
