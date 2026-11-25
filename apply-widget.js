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
    var POS_KEY = "stratosBubblePos2";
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
      /* bubble — shared */
      ".sx-bubble{position:fixed;width:200px;height:200px;z-index:6500;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}",
      ".sx-bubble.sx-drag{cursor:grabbing}",
      ".sx-bubble:focus-visible{outline:none}.sx-bubble:focus-visible .sx-orb{outline:2px solid #fff;outline-offset:4px;border-radius:50%}",
      ".sx-float{position:relative;width:100%;height:100%;animation:sx-drift 7s ease-in-out infinite}",
      ".sx-bubble.sx-drag .sx-float{animation-play-state:paused}",
      "@keyframes sx-drift{0%,100%{transform:translate(0,0)}25%{transform:translate(3px,-8px)}50%{transform:translate(-2px,-3px)}75%{transform:translate(2px,5px)}}",
      ".sx-orb{position:absolute;inset:0;transition:transform .3s cubic-bezier(.2,.9,.3,1.3),filter .3s}",
      ".sx-bubble:hover .sx-orb{transform:scale(1.05)}",
      ".sx-orb svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;display:block}",
      ".sx-blob,.sx-iris,.sx-rise,.sx-surf,.sx-ticks,.sx-star{transform-box:fill-box;transform-origin:center}",
      ".sx-label{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;z-index:3;text-shadow:0 1px 10px rgba(0,0,0,.7)}",
      ".sx-kick{font-family:'Archivo',sans-serif;font-weight:800;font-size:10px;letter-spacing:3.6px;padding-left:3.6px;color:rgba(255,255,255,.8)}",
      ".sx-kick:after{content:'';display:block;width:24px;height:2px;margin:5px auto 0;border-radius:2px;background:#ef4444;box-shadow:0 0 8px #ef4444,0 0 2px #ef4444}",
      ".sx-plus{font-family:'JetBrains Mono',monospace;font-weight:500;font-size:44px;line-height:1;margin-top:4px;color:#fff}",
      ".sx-txt{font-family:'JetBrains Mono',monospace;font-weight:700;font-size:10.5px;letter-spacing:1.8px;text-transform:uppercase;color:#fff;text-align:center;margin-top:5px;line-height:1.4}",
      ".sx-bubble.sx-applied{cursor:default}.sx-bubble.sx-applied .sx-plus{font-size:34px}",
      "@media (max-width:600px){.sx-bubble{width:144px;height:144px}.sx-kick{font-size:8px;letter-spacing:2.6px}.sx-plus{font-size:32px}.sx-txt{font-size:8px;letter-spacing:1.2px}}",
      "@media (prefers-reduced-motion:reduce){.sx-bubble *{animation:none!important}}",

      /* 1 — liquid chrome with rising bubbles */
      ".sx-v1 .sx-orb{filter:drop-shadow(0 12px 28px rgba(56,189,248,.35))}",
      ".sx-v1:hover .sx-orb{filter:drop-shadow(0 12px 34px rgba(125,211,252,.6))}",
      ".sx-v1 .sx-blob{animation:sx-blob 6s ease-in-out infinite}",
      "@keyframes sx-blob{0%,100%{transform:translate(0,0) scale(.8)}35%{transform:translate(var(--dx),var(--dy)) scale(1.05)}55%{transform:translate(calc(var(--dx)*1.2),calc(var(--dy)*1.2)) scale(.55)}75%{transform:translate(calc(var(--dx)*.3),calc(var(--dy)*.3)) scale(.9)}}",
      ".sx-v1 .sx-iris{animation:sx-spin 22s linear infinite}",
      ".sx-v1 .sx-rise{animation:sx-rise var(--t) linear infinite;animation-delay:var(--d);opacity:0}",
      "@keyframes sx-rise{0%{transform:translate(0,0) scale(.6);opacity:0}12%{opacity:.95}80%{opacity:.7}100%{transform:translate(var(--sw),-120px) scale(1.05);opacity:0}}",

      /* 2 — dark planet */
      ".sx-v2 .sx-orb{filter:drop-shadow(0 0 22px rgba(124,58,237,.45))}",
      ".sx-v2:hover .sx-orb{filter:drop-shadow(0 0 32px rgba(139,92,246,.75))}",
      ".sx-v2 .sx-surf{animation:sx-surf 26s linear infinite}",
      "@keyframes sx-surf{from{transform:translateX(0)}to{transform:translateX(-160px)}}",
      ".sx-v2 .sx-star{animation:sx-twinkle var(--t) ease-in-out infinite;animation-delay:var(--d)}",
      "@keyframes sx-twinkle{0%,100%{opacity:.15}50%{opacity:1}}",

      /* 3 — radar */
      ".sx-v3 .sx-orb{filter:drop-shadow(0 0 20px rgba(56,189,248,.35))}",
      ".sx-v3:hover .sx-orb{filter:drop-shadow(0 0 30px rgba(56,189,248,.65))}",
      ".sx-sweep{position:absolute;inset:10%;border-radius:50%;z-index:1;background:conic-gradient(from 0deg,rgba(56,189,248,0) 0deg,rgba(56,189,248,0) 270deg,rgba(56,189,248,.22) 340deg,rgba(186,230,253,.55) 360deg);animation:sx-spin 4s linear infinite}",
      ".sx-sweep:after{content:'';position:absolute;left:50%;top:0;width:2px;height:50%;margin-left:-1px;background:linear-gradient(#e0f2fe,rgba(224,242,254,.15));box-shadow:0 0 8px #7dd3fc}",
      ".sx-blip{position:absolute;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:1.5px;z-index:2;background:#7dd3fc;box-shadow:0 0 10px #38bdf8;opacity:.12;animation:sx-blip 4s linear infinite}",
      ".sx-blip.sx-hot{background:#ef4444;box-shadow:0 0 12px #ef4444}",
      "@keyframes sx-blip{0%{opacity:1;transform:scale(1.5)}8%{opacity:1;transform:scale(1)}70%{opacity:.12}100%{opacity:.12}}",
      ".sx-v3 .sx-ticks{animation:sx-spin 60s linear infinite reverse}",
      "@keyframes sx-spin{to{transform:rotate(360deg)}}",

      ".sx-ov{position:fixed;inset:0;z-index:10500;background:rgba(5,4,15,.62);backdrop-filter:blur(3px);display:none;align-items:center;justify-content:center;padding:16px;font-family:'Archivo','Segoe UI',system-ui,sans-serif;color:#fff}",
      ".sx-ov.sx-open{display:flex}",
      ".sx-modal{position:relative;width:100%;max-width:540px;height:min(640px,calc(100vh - 32px));display:flex;flex-direction:column;background:#12122a;border:1px solid #2a2a4a;border-radius:16px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6);animation:sx-pop .28s cubic-bezier(.2,.9,.3,1.2)}",
      "@keyframes sx-pop{from{transform:scale(.88);opacity:0}to{transform:scale(1);opacity:1}}",
      "@media (max-width:600px){.sx-ov{padding:0}.sx-modal{max-width:none;height:100%;border-radius:0;border:0}}",
      ".sx-head{position:relative;padding:20px 58px 19px 24px;background:linear-gradient(100deg,#7c3aed,#6366f1 55%,#3b82f6);flex:none}",
      ".sx-head h2{margin:0;font-weight:900;font-size:19px;line-height:1.25;letter-spacing:.2px;color:#fff}",
      ".sx-head p{display:none}",
      ".sx-tline{position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,transparent,#ef4444 30%,#ef4444 70%,transparent)}",
      ".sx-x{position:absolute;top:50%;right:12px;transform:translateY(-50%);width:34px;height:34px;background:none;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer;border-radius:8px}",
      ".sx-x:hover{background:rgba(255,255,255,.1)}",
      ".sx-dots{display:flex;justify-content:center;align-items:center;gap:10px;padding:16px 0 6px;flex:none}",
      ".sx-dot{display:block;width:10px;height:10px;border-radius:999px;background:#3a3a66;border:0;padding:0;cursor:default;transition:width .25s ease,background-color .25s ease}",
      ".sx-dot.sx-done{background:#c4b5fd;cursor:pointer}",
      ".sx-dot.sx-cur{background:#ef4444;width:30px}",
      ".sx-steptitle{text-align:center;font-size:11px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#fff;padding-bottom:10px;flex:none}",
      ".sx-view{flex:1;overflow:hidden;overflow:clip;position:relative;min-height:0}",
      ".sx-track{display:flex;height:100%;transition:transform .38s cubic-bezier(.4,0,.2,1)}",
      ".sx-step{flex:0 0 100%;height:100%;overflow-y:auto;padding:6px 18px 12px 24px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;scrollbar-gutter:stable}",
      ".sx-step::-webkit-scrollbar{width:10px}",
      ".sx-step::-webkit-scrollbar-track{background:#12122a}",
      ".sx-step::-webkit-scrollbar-thumb{background:#b8bfcc;border-radius:999px;border:2px solid #12122a}",
      ".sx-step::-webkit-scrollbar-thumb:hover{background:#d6dbe4}",
      ".sx-step::-webkit-scrollbar-button{display:none;width:0;height:0}",
      "@supports not selector(::-webkit-scrollbar){.sx-step{scrollbar-width:thin;scrollbar-color:#b8bfcc #12122a}}",
      ".sx-step h3{margin:0;font-size:18px;font-weight:800;color:#fff}",
      ".sx-step .sx-sub{margin:-8px 0 0;font-size:13px;color:#fff}",
      ".sx-f{display:grid;gap:6px}",
      ".sx-f>span{font-size:12px;font-weight:800;letter-spacing:.7px;text-transform:uppercase;color:#fff}",
      ".sx-f input[type=text],.sx-f input[type=url],.sx-f input[type=email],.sx-f select,.sx-f textarea{width:100%;box-sizing:border-box;background:#0d0d22;border:1.5px solid rgba(255,255,255,.92);border-radius:10px;padding:11px 12px;color:#fff;font:inherit;font-size:14px;transition:border-color .15s,box-shadow .15s}",
      ".sx-f select{appearance:auto;color-scheme:dark}",
      ".sx-f textarea{resize:vertical;min-height:76px}",
      ".sx-f ::placeholder{color:rgba(255,255,255,.45);opacity:1}",
      ".sx-f input:focus,.sx-f select:focus,.sx-f textarea:focus{outline:none;border-color:#a855f7;box-shadow:0 0 0 3px rgba(168,85,247,.35),0 0 16px rgba(168,85,247,.55)}",
      ".sx-f.sx-bad input,.sx-f.sx-bad select,.sx-f.sx-bad textarea,.sx-f.sx-bad .sx-file,.sx-f.sx-bad .sx-choices{border-color:#ef4444}",
      ".sx-err{font-size:12px;color:#f87171;min-height:0}",
      ".sx-hint{font-size:12px;color:#fff}",
      ".sx-count{font-size:11px;color:#fff;text-align:right}",
      ".sx-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}",
      "@media (max-width:600px){.sx-row{grid-template-columns:1fr}}",
      ".sx-file{display:flex;align-items:center;gap:12px;background:#0d0d22;border:1.5px dashed rgba(255,255,255,.92);border-radius:10px;padding:10px 12px;cursor:pointer;font-size:14px;color:#fff;transition:border-color .15s,box-shadow .15s}",
      ".sx-file:hover{border-color:#a855f7;box-shadow:0 0 0 3px rgba(168,85,247,.35),0 0 16px rgba(168,85,247,.55)}",
      ".sx-file .sx-btn{background:#fff;color:#1e1b4b;border-radius:7px;padding:6px 10px;font-size:12px;font-weight:800;letter-spacing:.6px;flex:none}",
      ".sx-file img{width:44px;height:44px;object-fit:contain;background:#f1f5f9;border-radius:6px;flex:none}",
      ".sx-choices{display:flex;gap:8px;flex-wrap:wrap;border:1px solid transparent;border-radius:10px}",
      ".sx-choices label{flex:1;min-width:110px;position:relative}",
      ".sx-choices input{position:absolute;opacity:0;pointer-events:none}",
      ".sx-choices span{display:block;text-align:center;padding:11px 10px;border:1.5px solid rgba(255,255,255,.92);border-radius:10px;background:#0d0d22;cursor:pointer;font-size:14px;font-weight:700;color:#fff;transition:border-color .15s,box-shadow .15s,background .15s}",
      ".sx-choices span:hover{border-color:#a855f7}",
      ".sx-choices input:checked+span{border-color:#a855f7;background:linear-gradient(100deg,rgba(139,92,246,.45),rgba(59,130,246,.45));color:#fff;box-shadow:0 0 0 3px rgba(168,85,247,.35),0 0 16px rgba(168,85,247,.55)}",
      ".sx-choices input:focus-visible+span{box-shadow:0 0 0 3px rgba(124,58,237,.35)}",
      ".sx-side label{min-width:150px}",
      ".sx-q{font-size:12px;font-weight:800;letter-spacing:.7px;text-transform:uppercase;color:#fff}",
      ".sx-side span{display:flex;flex-direction:column;gap:3px;text-align:left;padding:12px 14px}",
      ".sx-side b{font-size:14px}.sx-side small{font-size:12px;font-weight:500;color:#fff}",
      ".sx-side label[hidden]{display:none}",
      ".sx-pickwrap{display:grid;gap:8px;margin-top:6px}",
      ".sx-in{animation:sx-in .28s ease}@keyframes sx-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
      ".sx-pickwrap[hidden]{display:none}",
      ".sx-pickwrap>span{font-size:12px;font-weight:800;letter-spacing:.7px;text-transform:uppercase;color:#fff}",
      ".sx-pills{display:flex;flex-wrap:wrap;gap:8px}",
      ".sx-pills label{position:relative}",
      ".sx-pills input{position:absolute;opacity:0;pointer-events:none}",
      ".sx-pills span{display:block;padding:9px 14px;border:1.5px solid rgba(255,255,255,.92);border-radius:999px;background:#0d0d22;cursor:pointer;font-size:13.5px;font-weight:700;color:#fff;transition:border-color .15s,box-shadow .15s,background .15s}",
      ".sx-pills span:hover{border-color:#a855f7}",
      ".sx-pills input:checked+span{border-color:#a855f7;background:linear-gradient(100deg,#8b5cf6,#3b82f6);color:#fff;box-shadow:0 0 0 3px rgba(168,85,247,.35),0 0 16px rgba(168,85,247,.55)}",
      ".sx-pills input:focus-visible+span{box-shadow:0 0 0 3px rgba(167,139,250,.45)}",
      ".sx-f.sx-bad .sx-pills span{border-color:#ef4444}",
      ".sx-sep{font-size:12px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#fff;margin-top:4px;padding-top:12px;border-top:1px solid rgba(255,255,255,.2)}",
      ".sx-sep:first-of-type{border-top:0;padding-top:0}",
      ".sx-review{display:grid;gap:18px;padding-bottom:6px}",
      ".sx-hero{display:flex;gap:16px;align-items:center;padding:18px;border-radius:14px;background:linear-gradient(120deg,rgba(139,92,246,.28),rgba(59,130,246,.22));border:1px solid rgba(167,139,250,.45)}",
      ".sx-hero .sx-logo{width:72px;height:72px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden}",
      ".sx-hero .sx-logo img{max-width:62px;max-height:62px;object-fit:contain}",
      ".sx-hero h4{margin:0;font-size:20px;font-weight:900;color:#fff}",
      ".sx-hero a{color:#fff;font-size:13px;text-decoration:underline;text-decoration-color:rgba(255,255,255,.4);word-break:break-all}",
      ".sx-hero p{margin:6px 0 0;font-size:13px;color:#fff;line-height:1.45}",
      ".sx-rev{position:relative;border-radius:14px;padding:16px 18px 16px 20px;background:#16163a;border:1px solid #26265a;overflow:hidden}",
      ".sx-rev:before{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--acc)}",
      ".sx-rev-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}",
      ".sx-rev-h b{font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:#fff}",
      ".sx-edit{background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.85);color:#fff;font:inherit;font-size:12px;font-weight:800;cursor:pointer;padding:5px 12px;border-radius:999px}",
      ".sx-edit:hover{border-color:#a855f7;box-shadow:0 0 0 3px rgba(168,85,247,.35),0 0 16px rgba(168,85,247,.55)}",
      ".sx-rev ul{margin:0;padding:0;list-style:none;display:grid;gap:10px}",
      ".sx-rev li{display:flex;gap:10px;align-items:baseline;font-size:14px;line-height:1.4}",
      ".sx-rev li:before{content:'';flex:none;width:7px;height:7px;border-radius:50%;background:var(--acc);transform:translateY(-1px)}",
      ".sx-rev li em{font-style:normal;color:#fff;opacity:.8;flex:none;min-width:120px}",
      ".sx-rev li span{color:#fff;font-weight:700;word-break:break-word;white-space:pre-wrap}",
      ".sx-rev li span.sx-chip{display:inline-block;padding:3px 11px;border-radius:999px;background:var(--accbg);border:1px solid var(--acc);color:#fff;font-size:13px;font-weight:700;white-space:normal}",
      ".sx-none{color:#fff;opacity:.6;font-size:13px;font-style:italic;font-weight:500}",
      "@media (max-width:600px){.sx-rev li{flex-wrap:wrap}.sx-rev li em{min-width:0}.sx-hero{flex-wrap:wrap}}",
      ".sx-foot{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 22px;border-top:1px solid #23234a;background:#101026}",
      ".sx-back{background:none;border:1.5px solid rgba(255,255,255,.92);color:#fff;border-radius:10px;padding:11px 16px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;transition:border-color .15s,box-shadow .15s}",
      ".sx-back:hover{border-color:#a855f7;box-shadow:0 0 0 3px rgba(168,85,247,.35),0 0 16px rgba(168,85,247,.55)}",
      ".sx-back[hidden]{display:block;visibility:hidden}",
      ".sx-next{margin-left:auto;border:0;border-radius:10px;padding:12px 22px;background:linear-gradient(100deg,#8b5cf6,#3b82f6);color:#fff;font:inherit;font-weight:800;font-size:14px;letter-spacing:1px;cursor:pointer}",
      ".sx-next:hover{filter:brightness(1.12)}.sx-next:disabled{opacity:.6;cursor:wait}",
      ".sx-formerr{font-size:13px;color:#f87171;text-align:center;padding:0 22px 6px;flex:none}",
      ".sx-thanks{flex:1;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px}",
      ".sx-thanks h3{margin:0 0 8px;font-size:22px;font-weight:900;color:#fff}",
      ".sx-thanks p{margin:0;color:#fff;font-size:15px}",
      ".sx-tk{position:relative;width:320px;max-width:100%;aspect-ratio:320/214}",
      ".sx-tk svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}",
      ".sx-tk-ring,.sx-tk-bar{transform-origin:160px 62px;animation:sx-draw .9s cubic-bezier(.3,.8,.3,1) both}",
      "@keyframes sx-draw{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}",
      ".sx-tk-text{position:absolute;left:0;right:0;top:53%;text-align:center;animation:sx-pop .5s .25s both}",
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
        { k: "industry", t: "two", l: "Your sector", q: "Which side are you on?", req: 1, sides: [
          { name: "Technology company", desc: "You build products, tech or solutions", group: O.industryGroups[0] },
          { name: "Investor or ecosystem", desc: "Funds, primes, government, programs", group: O.industryGroups[1] },
        ]},
        { k: "companyType", t: "choice", l: "Company type", req: 1, opts: O.companyType },
        { k: "stealth", t: "choice", l: "Are you in stealth mode?", req: 1, opts: ["yes", "no"], names: { yes: "Yes", no: "No" } },
      ]},
      { title: "Ownership & funding", sub: "", fields: [
        { k: "ownership", t: "choice", l: "Ownership", req: 1, opts: O.ownership, cards: 1, descs: {
          "Private": "Privately held startup or company", "Public": "Traded on a stock exchange",
          "Acquired": "Bought by another company", "N/A": "Government, military, programs",
          "Joint Venture": "Owned jointly by companies", "State-owned": "Owned by a government" } },
        { k: "fundingStage", t: "two", l: "Funding stage", q: "Which describes you?", req: 1, sides: [
          { name: "Startup / private", desc: "Funding round or maturity", group: O.fundingGroups[0], hint: "Not raised yet? Choose Private." },
          { name: "Publicly listed", desc: "Traded on a stock exchange", group: O.fundingGroups[1], hint: "Not listed above? Choose Other exchange." },
          { name: "Investor / fund", desc: "Fund size under management", group: O.fundingGroups[2] },
        ],
          // Earlier answers decide which kind applies — matches how the Companies
          // table is filled in (checked against all records, Nov 2026):
          //   investor sectors → fund size (AUM) · Public → stock exchange
          //   Private / Acquired / JV / State-owned → round or maturity
          //   other N/A entities (government, programs) → always "Unknown", so we skip the question
          allowed: function (d) {
            if (O.investorIndustries.indexOf(d.industry) > -1) return [2];
            if (d.ownership === "Public") return [1];
            if (d.ownership === "N/A") return [];
            return [0];
          },
          auto: function (d) { return O.fundingNotNeeded(d) ? "Unknown" : O.isInvestor(d) ? "AUM undisclosed" : null; },
          needs: "ownership" },
        { k: "fundingNotes", t: "textarea", l: "Funding details", alt: { l: "Assets under management", ph: "Roughly how much does the fund manage? e.g. ~$250M — or \"prefer not to say\"" }, req: 1, optional: function (d) { return O.fundingNotNeeded(d); }, when: function (d) { return !!d.ownership; }, max: 1000, ph: "Who invested and how much? e.g. $4M seed led by …" },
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

    var data = {};       // answers
    var logo = null;     // { name, type, data(dataURL) }
    var cur = 0, maxSeen = 0, startedAt = 0, sending = false;

    /* ───────────────────────── bubble ───────────────────────── */
    var VARIANT = (function () {
      var m = /[?&]bubble=([123])/.exec(location.search);
      if (m) { store.set("localStorage", "stratosBubbleLook", m[1]); return m[1]; }
      return store.get("localStorage", "stratosBubbleLook") || "1";
    })();
    var b = document.createElement("div");
    b.className = "sx-bubble sx-v" + VARIANT;
    b.setAttribute("role", "button");
    b.setAttribute("tabindex", "0");
    b.setAttribute("aria-label", "Add your company");
    var rnd = (function (seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; })(7);
    var LOOKS = {
      // 1 — liquid chrome: a metal-rimmed glass core inside a living liquid splash, bubbles rising
      "1": function () {
        // liquid tongues around the rim: [angle, size, how far it reaches]
        var blobs = [[-62, 15, 16], [-18, 11, 20], [24, 16, 14], [70, 12, 22], [118, 15, 15], [160, 10, 20], [205, 17, 13], [250, 12, 19], [292, 14, 17]]
          .map(function (q, i) {
            var a = q[0] * Math.PI / 180, c = Math.cos(a), n = Math.sin(a);
            return '<circle class="sx-blob" cx="' + (100 + 66 * c).toFixed(1) + '" cy="' + (100 + 66 * n).toFixed(1) + '" r="' + q[1] + '" fill="url(#sx-liq)" style="--dx:' + (q[2] * c).toFixed(1) + 'px;--dy:' + (q[2] * n).toFixed(1) + 'px;animation-delay:-' + (i * .7).toFixed(1) + 's"/>';
          }).join("");
        var rise = "";
        for (var i = 0; i < 11; i++) {
          var x = 30 + rnd() * 140, r = 1.6 + rnd() * 3.6;
          rise += '<circle class="sx-rise" cx="' + x.toFixed(1) + '" cy="' + (150 + rnd() * 40).toFixed(1) + '" r="' + r.toFixed(1) + '" fill="url(#sx-drop)" stroke="rgba(255,255,255,.75)" stroke-width=".7" style="--t:' + (3.5 + rnd() * 3).toFixed(1) + 's;--d:-' + (rnd() * 6).toFixed(1) + 's;--sw:' + ((rnd() - .5) * 24).toFixed(1) + 'px"/>';
        }
        return '<svg viewBox="0 0 200 200" aria-hidden="true"><defs>' +
          '<filter id="sx-goo" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter>' +
          '<linearGradient id="sx-liq" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f7ff"/><stop offset=".35" stop-color="#7dd3fc"/><stop offset=".7" stop-color="#8b5cf6"/><stop offset="1" stop-color="#1e1b4b"/></linearGradient>' +
          '<linearGradient id="sx-chrome" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".25" stop-color="#9aa6bd"/><stop offset=".5" stop-color="#2a2f3d"/><stop offset=".72" stop-color="#e5ecf6"/><stop offset="1" stop-color="#4b5263"/></linearGradient>' +
          '<radialGradient id="sx-core" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#0b0820"/><stop offset=".55" stop-color="#140f3a"/><stop offset=".82" stop-color="#3b2a8c"/><stop offset="1" stop-color="#60a5fa"/></radialGradient>' +
          '<radialGradient id="sx-drop" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".4" stop-color="#bae6fd" stop-opacity=".35"/><stop offset="1" stop-color="#7dd3fc" stop-opacity=".1"/></radialGradient>' +
          '<radialGradient id="sx-gloss" cx="35%" cy="22%" r="45%"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
          '</defs>' +
          '<g filter="url(#sx-goo)"><circle cx="100" cy="100" r="70" fill="url(#sx-liq)"/>' + blobs + '</g>' +
          '<circle cx="100" cy="100" r="66" fill="none" stroke="url(#sx-chrome)" stroke-width="9"/>' +
          '<circle cx="100" cy="100" r="61.5" fill="url(#sx-core)"/>' +
          '<g class="sx-iris" opacity=".5">' + Array.apply(null, Array(36)).map(function (_, k) {
            var a = k * 10 * Math.PI / 180, r1 = 40 + (k % 3) * 3, r2 = 60;
            return '<line x1="' + (100 + r1 * Math.cos(a)).toFixed(1) + '" y1="' + (100 + r1 * Math.sin(a)).toFixed(1) + '" x2="' + (100 + r2 * Math.cos(a)).toFixed(1) + '" y2="' + (100 + r2 * Math.sin(a)).toFixed(1) + '" stroke="#93c5fd" stroke-width=".6"/>';
          }).join("") + '</g>' +
          '<circle cx="100" cy="100" r="61.5" fill="url(#sx-gloss)"/>' +
          rise + '</svg>';
      },
      // 2 — a dark, quiet planet: slow-turning surface, thin atmosphere, a tilted ring and a red moon
      "2": function () {
        var stars = "";
        for (var i = 0; i < 16; i++) {
          var a = rnd() * Math.PI * 2, d = 84 + rnd() * 22;
          stars += '<circle class="sx-star" cx="' + (100 + d * Math.cos(a)).toFixed(1) + '" cy="' + (100 + d * Math.sin(a)).toFixed(1) + '" r="' + (.5 + rnd() * 1.1).toFixed(1) + '" fill="#e0e7ff" style="--t:' + (2 + rnd() * 3).toFixed(1) + 's;--d:-' + (rnd() * 4).toFixed(1) + 's"/>';
        }
        // surface: soft bands and craters, drawn twice side by side so the turn loops seamlessly
        var surf = function (ox) {
          return '<g transform="translate(' + ox + ' 0)">' +
            '<ellipse cx="60" cy="62" rx="70" ry="7" fill="#7c3aed" opacity=".22"/>' +
            '<ellipse cx="120" cy="84" rx="60" ry="5" fill="#60a5fa" opacity=".16"/>' +
            '<ellipse cx="40" cy="108" rx="66" ry="9" fill="#a78bfa" opacity=".14"/>' +
            '<ellipse cx="130" cy="130" rx="54" ry="6" fill="#6366f1" opacity=".2"/>' +
            '<ellipse cx="70" cy="150" rx="60" ry="5" fill="#7c3aed" opacity=".16"/>' +
            '<circle cx="48" cy="86" r="6" fill="#05040d" opacity=".35"/><circle cx="118" cy="112" r="9" fill="#05040d" opacity=".3"/>' +
            '<circle cx="146" cy="70" r="4" fill="#05040d" opacity=".35"/><circle cx="84" cy="136" r="5" fill="#05040d" opacity=".3"/>' +
            '<ellipse cx="104" cy="96" rx="7" ry="4" fill="#ef4444" opacity=".35"/>' +
            '</g>';
        };
        var orbit = "M6 100A94 22 0 0 0 194 100A94 22 0 0 0 6 100";
        return '<svg viewBox="0 0 200 200" aria-hidden="true"><defs>' +
          '<radialGradient id="sx-pl" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#3b2d82"/><stop offset=".45" stop-color="#17113d"/><stop offset="1" stop-color="#05040d"/></radialGradient>' +
          '<radialGradient id="sx-shade" cx="30%" cy="25%" r="85%"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></radialGradient>' +
          '<radialGradient id="sx-atm" cx="50%" cy="50%" r="50%"><stop offset=".86" stop-color="#8b5cf6" stop-opacity="0"/><stop offset=".94" stop-color="#8b5cf6" stop-opacity=".55"/><stop offset="1" stop-color="#60a5fa" stop-opacity="0"/></radialGradient>' +
          '<clipPath id="sx-pclip"><circle cx="100" cy="100" r="66"/></clipPath>' +
          '<filter id="sx-mglow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
          '</defs>' + stars +
          '<g transform="rotate(-16 100 100)"><ellipse cx="100" cy="100" rx="94" ry="22" fill="none" stroke="rgba(167,139,250,.35)" stroke-width="1.4"/>' +
          '<circle r="4" fill="#ef4444" filter="url(#sx-mglow)"><animateMotion dur="10s" repeatCount="indefinite" path="' + orbit + '"/></circle></g>' +
          '<circle cx="100" cy="100" r="76" fill="url(#sx-atm)"/>' +
          '<circle cx="100" cy="100" r="66" fill="url(#sx-pl)"/>' +
          '<g clip-path="url(#sx-pclip)"><g class="sx-surf">' + surf(20) + surf(180) + '</g></g>' +
          '<circle cx="100" cy="100" r="66" fill="url(#sx-shade)"/>' +
          '<circle cx="100" cy="100" r="66" fill="none" stroke="rgba(196,181,253,.5)" stroke-width=".8"/>' +
          // front half of the ring + the moon when it passes in front
          '<g transform="rotate(-16 100 100)"><path d="M6 100A94 22 0 0 0 194 100" fill="none" stroke="rgba(196,181,253,.7)" stroke-width="1.6"/>' +
          '<circle r="4" fill="#ef4444" filter="url(#sx-mglow)"><animateMotion dur="10s" repeatCount="indefinite" path="' + orbit + '"/>' +
          '<animate attributeName="opacity" dur="10s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;.5" values="1;0"/></circle></g>' +
          '</svg>';
      },
      // 3 — radar: a sweeping beam over a scope; contacts light up as the beam passes them
      "3": function () {
        var ticks = "";
        for (var k = 0; k < 72; k++) {
          var a = k * 5 * Math.PI / 180, r1 = k % 6 ? 84 : 80, r2 = 87;
          ticks += '<line x1="' + (100 + r1 * Math.cos(a)).toFixed(1) + '" y1="' + (100 + r1 * Math.sin(a)).toFixed(1) + '" x2="' + (100 + r2 * Math.cos(a)).toFixed(1) + '" y2="' + (100 + r2 * Math.sin(a)).toFixed(1) + '" stroke="#7dd3fc" stroke-opacity="' + (k % 6 ? .35 : .8) + '" stroke-width="1"/>';
        }
        return '<svg viewBox="0 0 200 200" aria-hidden="true"><defs>' +
          '<radialGradient id="sx-scope" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#0d2236"/><stop offset=".75" stop-color="#081320"/><stop offset="1" stop-color="#050a13"/></radialGradient></defs>' +
          '<circle cx="100" cy="100" r="80" fill="url(#sx-scope)" stroke="#38bdf8" stroke-opacity=".7" stroke-width="1.6"/>' +
          '<g fill="none" stroke="#7dd3fc" stroke-opacity=".18"><circle cx="100" cy="100" r="26.7"/><circle cx="100" cy="100" r="53.3"/>' +
          '<line x1="20" y1="100" x2="180" y2="100"/><line x1="100" y1="20" x2="100" y2="180"/>' +
          '<line x1="43.4" y1="43.4" x2="156.6" y2="156.6" stroke-opacity=".08"/><line x1="156.6" y1="43.4" x2="43.4" y2="156.6" stroke-opacity=".08"/></g>' +
          '<g class="sx-ticks">' + ticks + '</g></svg>';
      },
    };
    var extra = "";
    if (VARIANT === "3") {
      extra = '<div class="sx-sweep"></div>';
      // contacts: [angle clockwise from top, distance 0..1]; each flashes as the beam passes
      [[28, .62], [74, .38], [118, .8], [163, .55], [205, .72], [248, .3], [296, .66], [332, .84]].forEach(function (q, i) {
        var a = (q[0] - 90) * Math.PI / 180, r = q[1] * 40;
        extra += '<span class="sx-blip' + (i === 2 ? " sx-hot" : "") + '" style="left:' + (50 + r * Math.cos(a)).toFixed(2) + "%;top:" + (50 + r * Math.sin(a)).toFixed(2) + "%;animation-delay:" + (q[0] / 360 * 4 - 4).toFixed(2) + 's"></span>';
      });
    }
    b.innerHTML = '<div class="sx-float"><div class="sx-orb">' + LOOKS[VARIANT]() + extra + "</div>" +
      '<div class="sx-label"><div class="sx-kick">STRATOS</div><div class="sx-plus">+</div><div class="sx-txt">Add your<br>company</div></div></div>';
    document.body.appendChild(b);

    var clamp = function (v, a, z) { return Math.max(a, Math.min(z, v)); };
    function setPos(x, y) {
      b.style.left = clamp(x, 4, window.innerWidth - b.offsetWidth - 4) + "px";
      b.style.top = clamp(y, 4, window.innerHeight - b.offsetHeight - 4) + "px";
    }
    var saved = null;
    try { saved = JSON.parse(store.get("localStorage", POS_KEY)); } catch (e) {}
    if (saved && isFinite(saved.x) && isFinite(saved.y)) setPos(saved.x * window.innerWidth, saved.y * window.innerHeight);
    else setPos(24, window.innerHeight - b.offsetHeight - 24);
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
          '<h2 id="sx-mt">Sign to the Israeli Defense Tech Ecosystem</h2><div class="sx-tline"></div></div>' +
        '<div class="sx-dots" role="tablist"></div><div class="sx-steptitle"></div>' +
        '<form class="sx-form" novalidate style="display:contents">' +
          '<input class="sx-hp" type="text" name="website2" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<div class="sx-view"><div class="sx-track"></div></div>' +
        '</form>' +
        '<div class="sx-formerr" role="alert"></div>' +
        '<div class="sx-foot"><button type="button" class="sx-back">← Back</button><button type="button" class="sx-next">Continue →</button></div>' +
        '<div class="sx-thanks"><div class="sx-tk"><svg viewBox="0 0 320 214" aria-hidden="true">' +
          '<path class="sx-tk-ring" fill="#ef4444" filter="url(#sx-glow2)"/>' +
          '<defs><filter id="sx-glow2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
          '<text class="sx-tk-word" x="160" font-family="Archivo" font-weight="800" font-size="46" fill="#fff" stroke="#12122a" stroke-width="9" stroke-linejoin="round" paint-order="stroke" text-anchor="middle">Stratos</text>' +
          '<rect class="sx-tk-bar" fill="#ef4444" rx="2"/></svg>' +
          '<div class="sx-tk-text"><h3>Thanks for applying!</h3><p>We will contact you.</p></div></div></div>' +
      '</div>';
    document.body.appendChild(ov);

    var $ = function (s, r) { return (r || ov).querySelector(s); };
    var track = $(".sx-track"), dots = $(".sx-dots"), back = $(".sx-back"), next = $(".sx-next"), formErr = $(".sx-formerr");

    function fieldHTML(f) {
      if (f.sep) return '<div class="sx-sep">' + esc(f.sep) + "</div>";
      var id = "sx-" + f.k, h = '<div class="sx-f" data-k="' + f.k + '">';
      var lab = '<span>' + esc(f.l) + (f.req ? "" : ' <em style="text-transform:none;font-style:normal;font-weight:500;opacity:.7">(optional)</em>') + "</span>";
      if (f.t === "two") {
        // two-part pick: choose a side first, then the option — saved as ONE Airtable value
        h += '<span class="sx-q">' + esc(f.q) + '</span><div class="sx-choices sx-side" role="radiogroup" aria-label="' + esc(f.q) + '">';
        f.sides.forEach(function (sd, i) {
          h += '<label><input type="radio" name="' + f.k + 'Side" value="' + i + '"><span><b>' + esc(sd.name) + '</b><small>' + esc(sd.desc) + "</small></span></label>";
        });
        h += '</div><div class="sx-pickwrap" hidden><span>' + esc(f.l) + '</span><div class="sx-pills" role="radiogroup" aria-label="' + esc(f.l) + '"></div><div class="sx-hint" hidden></div></div>';
        return h + '<div class="sx-err"></div></div>';
      }
      if (f.t === "choice") {
        h += lab + '<div class="sx-choices' + (f.cards ? " sx-side" : "") + '" role="radiogroup" aria-label="' + esc(f.l) + '">';
        f.opts.forEach(function (o) {
          var name = (f.names && f.names[o]) || (o === "N/A" ? "Other / N/A" : o);
          h += '<label><input type="radio" name="' + f.k + '" value="' + esc(o) + '"><span>' + (f.descs ? "<b>" + esc(name) + "</b><small>" + esc(f.descs[o] || "") + "</small>" : esc(name)) + "</span></label>";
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
        var tw = TWO[t.name.replace(/Side$/, "")];
        if (tw && /Side$/.test(t.name)) renderPills(tw, +t.value);
        if (t.name === "industry" || t.name === "ownership") { syncTwo(); syncConditional(); syncNotes(); }
      }
    });
    var TWO = {};
    STEPS.forEach(function (st) { st.fields.forEach(function (f) { if (f.t === "two") TWO[f.k] = f; }); });
    var wrapOf = function (f) { return ov.querySelector('.sx-f[data-k="' + f.k + '"]'); };
    function renderPills(f, side) {
      var w = wrapOf(f), sd = f.sides[side], g = sd.group.pick || sd.group.options;
      data[f.k + "Side"] = String(side);
      var r = w.querySelector('input[name="' + f.k + 'Side"][value="' + side + '"]'); if (r) r.checked = true;
      if (g.indexOf(data[f.k]) < 0) data[f.k] = "";
      w.querySelector(".sx-pills").innerHTML = g.map(function (o) {
        return '<label><input type="radio" name="' + f.k + '" value="' + esc(o) + '"' + (data[f.k] === o ? " checked" : "") + "><span>" + esc(label(o)) + "</span></label>";
      }).join("");
      var hint = w.querySelector(".sx-pickwrap .sx-hint");
      hint.textContent = sd.hint || ""; hint.hidden = !sd.hint;
      w.querySelector(".sx-pickwrap").hidden = false;
    }
    // show only the sides that fit earlier answers; with one side left, skip straight to its options
    function syncTwo() {
      Object.keys(TWO).forEach(function (k) {
        var f = TWO[k], w = wrapOf(f), all = f.sides.map(function (_, i) { return i; });
        if (f.needs && !data[f.needs]) { w.style.display = "none"; return; }
        var autoVal = f.auto ? f.auto(data) : null;
        var wasHidden = w.style.display === "none";
        w.style.display = autoVal ? "none" : "";
        if (!autoVal && wasHidden) { w.classList.remove("sx-in"); void w.offsetWidth; w.classList.add("sx-in"); }
        if (autoVal) { data[k] = autoVal; data[k + "Side"] = ""; return; }
        if (data[k] === "Unknown" && f.auto && !w.querySelector('input[name="' + k + '"]:checked')) data[k] = "";
        var ok = f.allowed ? f.allowed(data) : all;
        var labels = w.querySelectorAll(".sx-side label");
        Array.prototype.forEach.call(labels, function (l, i) { l.hidden = ok.indexOf(i) < 0; });
        var single = ok.length === 1;
        w.querySelector(".sx-side").style.display = single ? "none" : "";
        w.querySelector(".sx-q").style.display = single ? "none" : "";
        var curSide = data[k + "Side"] === undefined || data[k + "Side"] === "" ? -1 : +data[k + "Side"];
        if (single) renderPills(f, ok[0]);
        else if (curSide > -1 && ok.indexOf(curSide) > -1) renderPills(f, curSide);
        else {
          data[k] = ""; data[k + "Side"] = "";
          Array.prototype.forEach.call(w.querySelectorAll('input[name="' + k + 'Side"]'), function (r) { r.checked = false; });
          w.querySelector(".sx-pickwrap").hidden = true;
        }
      });
    }
    syncTwo();
    function updateCount(t) { var c = t.parentNode.querySelector(".sx-count"); if (c) c.textContent = t.value.length + " / " + t.maxLength; }
    Array.prototype.forEach.call(ov.querySelectorAll("textarea"), updateCount);

    function syncConditional() {
      STEPS.forEach(function (s) { s.fields.forEach(function (f) {
        if (!f.when) return;
        var el = ov.querySelector('.sx-f[data-k="' + f.k + '"]');
        var show = f.when(data), was = el.style.display !== "none";
        el.style.display = show ? "" : "none";
        if (show && !was) { el.classList.remove("sx-in"); void el.offsetWidth; el.classList.add("sx-in"); }
      }); });
    }
    syncConditional();
    // investors describe their fund size in the same box (Stratos sets the exact AUM when approving)
    var notesEl = ov.querySelector('.sx-f[data-k="fundingNotes"]'), notesF = null;
    STEPS.forEach(function (st) { st.fields.forEach(function (f) { if (f.k === "fundingNotes") notesF = f; }); });
    function syncNotes() {
      var inv = O.isInvestor(data), t = inv ? notesF.alt : notesF;
      notesEl.querySelector("span").innerHTML = esc(t.l) + (O.fundingNotNeeded(data) ? ' <em style="text-transform:none;font-style:normal;font-weight:500;opacity:.7">(optional)</em>' : "");
      notesEl.querySelector("textarea").placeholder = t.ph;
    }
    syncNotes();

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
        if (f.auto && f.auto(data)) return;
        if (f.needs && !data[f.needs]) return;
        if (f.t === "url") fixUrl(f.k);
        var v = f.k === "logo" ? logo : (data[f.k] || "").trim();
        var msg = "";
        var grpStarted = f.grp && ["Name", "Role", "LinkedIn"].some(function (x) { return (data["c" + f.grp + x] || "").trim(); });
        var required = (f.req && !(f.optional && f.optional(data))) || (f.grp && grpStarted && !/LinkedIn$/.test(f.k));
        if (required && !v) msg = f.k === "logo" ? "Please upload your logo." : f.t === "two" ? "Please choose one." : "This is required.";
        else if (v && f.t === "url" && f.li && !isLi(v)) msg = "Please enter a LinkedIn profile link.";
        else if (v && f.t === "url" && !isUrl(v)) msg = "Please enter a full link, e.g. https://example.com";
        else if (v && f.t === "email" && !isEmail(v)) msg = "Please enter a valid email.";
        if (msg) { bad(wrap, msg); ok = false; if (!first) first = wrap; }
      });
      if (first) {
        var inp = first.querySelector("input:not([type=file]),select,textarea"); if (inp) inp.focus({ preventScroll: true });
        // scroll only this step's own list, never the sliding area around it
        var st = steps[i], top = first.getBoundingClientRect().top - st.getBoundingClientRect().top + st.scrollTop - 12;
        if (top < st.scrollTop || top > st.scrollTop + st.clientHeight - 60) st.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      }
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
        li("Ownership", val("ownership") === "N/A" ? "Other / N/A" : val("ownership"), true) +
        (O.fundingNotNeeded(data) ? li("Funding stage", "Not applicable", true) + (val("fundingNotes") ? li("Funding details", val("fundingNotes")) : "")
          : O.isInvestor(data) ? li("Assets under management", val("fundingNotes"))
          : li("Funding stage", label(val("fundingStage")), true) + li("Funding details", val("fundingNotes"))) + "</ul>");

      html += card("Main contact", 3, "#f472b6", "rgba(244,114,182,.2)", "<ul>" +
        li("Name", val("c1Name")) + li("Role", val("c1Role")) + li("Email", val("c1Email")) +
        li("LinkedIn", val("c1LinkedIn").replace(/^https?:\/\/(www\.)?/, "")) + "</ul>");

      var extra = [2, 3].filter(function (n) { return val("c" + n + "Name"); }).map(function (n) {
        var who = val("c" + n + "Name") + (val("c" + n + "Role") ? " — " + val("c" + n + "Role") : "");
        var link = val("c" + n + "LinkedIn").replace(/^https?:\/\/(www\.)?/, "");
        return "<li><span>" + esc(who) + (link ? '<br><small style="color:#fff;opacity:.75;font-weight:500">' + esc(link) + "</small>" : "") + "</span></li>";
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
      syncTwo();
      if (STEPS[i].review) buildReview();
      steps[i].scrollTop = 0;
      var vw = $(".sx-view"); vw.scrollTop = 0; vw.scrollLeft = 0;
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

    // geometry for the thank-you mark: a bar joining the two t's that continues
    // sideways and bends into a half circle under the text, thinning as it goes
    function drawThanks() {
      var svg = $(".sx-tk svg"), word = svg.querySelector(".sx-tk-word"), bar = svg.querySelector(".sx-tk-bar");
      var cx = 160, y0 = 62, R = 140, wMax = 7, fs = 46;
      // like the Stratos logo: the line rides on top of the two t's, above "ra"
      word.setAttribute("y", (y0 + 0.66 * fs).toFixed(1));
      var x0 = cx - word.getComputedTextLength() / 2;
      var t1 = x0 + (word.getSubStringLength(0, 1) + word.getSubStringLength(0, 2)) / 2;   // middle of first t
      var t2 = x0 + (word.getSubStringLength(0, 4) + word.getSubStringLength(0, 5)) / 2;   // middle of second t
      bar.setAttribute("x", t1.toFixed(1)); bar.setAttribute("width", (t2 - t1).toFixed(1));
      bar.setAttribute("y", (y0 - wMax / 2).toFixed(1)); bar.setAttribute("height", wMax);
      var path = "", n = 140;
      [[1, t2], [-1, t1]].forEach(function (sd) {
        var dir = sd[0], start = sd[1], L1 = R - Math.abs(start - cx), L2 = Math.PI * R / 2, total = L1 + L2, out = [], inn = [];
        for (var i = 0; i <= n; i++) {
          var sLen = total * i / n, px, py, nx, ny;
          if (sLen <= L1) { px = start + dir * sLen; py = y0; nx = 0; ny = 1; }
          else { var a = (sLen - L1) / R; px = cx + dir * R * Math.cos(a); py = y0 + R * Math.sin(a); nx = dir * Math.cos(a); ny = Math.sin(a); }
          var w = Math.max(0.6, wMax * Math.pow(1 - sLen / total, 1.2)) / 2;
          out.push([px - nx * w, py - ny * w]); inn.push([px + nx * w, py + ny * w]);
        }
        path += "M" + out.concat(inn.reverse()).map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L") + "Z";
      });
      svg.querySelector(".sx-tk-ring").setAttribute("d", path);
    }

    function done() {
      store.set("sessionStorage", APPLIED_KEY, "1");
      ["sx-dots", "sx-steptitle", "sx-view", "sx-foot", "sx-formerr"].forEach(function (c) { $("." + c).style.display = "none"; });
      $(".sx-thanks").style.display = "flex";
      try { drawThanks(); } catch (e) {}
      setTimeout(function () { closeForm(); markApplied(); }, 2800);
    }
  } catch (err) {
    console.error("[apply] widget failed to start", err);
  }
})();
