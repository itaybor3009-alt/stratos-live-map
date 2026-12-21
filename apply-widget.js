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
    font.href = "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Space+Grotesk:wght@400;500;700&display=swap";
    document.head.appendChild(font);

    var css = [
      ":root{--sx-th:#8620FE;--sx-th-rgb:134,32,254}",   /* theme colour (one place to change) */
      /* bubble — a small dark planet */
      ".sx-bubble{position:fixed;top:16px;right:16px;width:250px;height:250px;z-index:6500;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}",
      ".sx-bubble.sx-away{visibility:hidden}",
      ".sx-bubble.sx-inbar{position:absolute;top:50%;right:28px;left:auto;width:210px;height:210px;margin-top:-105px;z-index:20}",
      ".sx-bubble.sx-indock{position:absolute;inset:0;width:100%;height:100%;z-index:3}",
      // new design: the page already shows the Stratos logo, so the planet carries only the call to action
      ".sx-indock .sx-mark{display:none}.sx-indock .sx-rule{width:54px;margin:0 0 12px}.sx-indock .sx-txt{font-size:20px;letter-spacing:1.4px;line-height:1.12}.sx-indock .sx-plus{font-size:34px;margin-bottom:6px}",
      "@media (max-width:1100px){.sx-indock .sx-txt{font-size:15px;letter-spacing:1px}.sx-indock .sx-rule{width:40px;margin-bottom:9px}}",
      "@media (max-width:1000px){.sx-indock .sx-txt{font-size:11.5px;letter-spacing:.6px}.sx-indock .sx-rule{width:30px;margin-bottom:6px}}",
      "@media (max-width:760px){.sx-bubble.sx-indock{width:100%;height:100%}.sx-indock .sx-rule{width:24px;margin:0 0 5px}.sx-indock .sx-txt{font-size:9.5px;letter-spacing:.4px;line-height:1.1}.sx-indock .sx-plus{font-size:18px;margin-bottom:2px}}",
      "@media (max-width:600px){.sx-bubble.sx-inbar{width:134px;height:134px;top:0;margin-top:-14px;right:-6px}.sx-inbar .sx-mark{width:50px}.sx-inbar .sx-rule{width:30px;margin:4px 0 4px}.sx-inbar .sx-txt{font-size:9px;letter-spacing:.5px;line-height:1.12}.sx-inbar .sx-plus{font-size:16px}}",
      ".sx-bubble:focus-visible{outline:none}.sx-bubble:focus-visible .sx-orb{outline:2px solid #fff;outline-offset:-30px;border-radius:50%}",
      ".sx-float{position:relative;width:100%;height:100%;animation:sx-drift 7s ease-in-out infinite}",
      "@keyframes sx-drift{0%,100%{transform:translate(0,0)}25%{transform:translate(3px,-8px)}50%{transform:translate(-2px,-3px)}75%{transform:translate(2px,5px)}}",
      ".sx-orb{position:absolute;inset:0;filter:drop-shadow(0 0 22px rgba(134,32,254,.45));transition:transform .3s cubic-bezier(.2,.9,.3,1.3),filter .3s}",
      ".sx-bubble:hover .sx-orb{transform:scale(1.05);filter:drop-shadow(0 0 32px rgba(134,32,254,.75))}",
      ".sx-orb svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;display:block}",
      ".sx-surf,.sx-star{transform-box:fill-box;transform-origin:center}",
      ".sx-surf{animation:sx-surf 26s linear infinite}",
      "@keyframes sx-surf{from{transform:translateX(0)}to{transform:translateX(-160px)}}",
      ".sx-star{animation:sx-twinkle var(--t) ease-in-out infinite;animation-delay:var(--d)}",
      "@keyframes sx-twinkle{0%,100%{opacity:.15}50%{opacity:1}}",
      ".sx-label{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;z-index:3;text-shadow:0 1px 10px rgba(0,0,0,.7)}",
      ".sx-mark{display:block;width:78px;height:auto;filter:drop-shadow(0 1px 6px rgba(0,0,0,.6))}",
      ".sx-rule{width:46px;height:2px;margin:7px 0 7px;border-radius:2px;background:linear-gradient(90deg,transparent,#8620FE,#1B53FF,transparent)}",
      ".sx-plus{display:none;font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:26px;line-height:1;color:#fff;margin-bottom:2px}",
      ".sx-txt{font-family:'Space Grotesk','Segoe UI',sans-serif;font-weight:700;font-size:14px;letter-spacing:1.1px;text-transform:uppercase;color:#fff;text-align:center;line-height:1.15;text-shadow:0 0 14px rgba(var(--sx-th-rgb),.9),0 1px 3px rgba(0,0,0,.9)}",
      ".sx-bubble.sx-applied{cursor:default}.sx-bubble.sx-applied .sx-plus{display:block}",
      ".sx-bubble.sx-arrive .sx-orb{animation:sx-arrive .5s cubic-bezier(.2,.9,.3,1.4)}",
      "@keyframes sx-arrive{from{transform:scale(.85)}to{transform:scale(1)}}",
      "@media (max-width:600px){.sx-bubble{width:176px;height:176px}.sx-mark{width:60px}.sx-txt{font-size:11px;letter-spacing:.8px}}",
      "@media (prefers-reduced-motion:reduce){.sx-bubble *{animation:none!important}}",
      /* the planet skin the form window wears while it grows out of / shrinks into the bubble */
      ".sx-skin{position:absolute;inset:0;z-index:30;pointer-events:none;opacity:0;background:radial-gradient(circle at 42% 38%,#3b2d82 0,#17113d 34%,#05040d 72%)}",

      ".sx-ov{position:fixed;inset:0;z-index:10500;background:rgba(5,4,15,.62);backdrop-filter:blur(3px);display:none;align-items:center;justify-content:center;padding:16px;font-family:'Space Grotesk','Segoe UI',system-ui,sans-serif;color:#fff}",
      ".sx-ov.sx-open{display:flex}",
      ".sx-modal{position:relative;width:100%;max-width:540px;height:min(640px,calc(100vh - 32px));display:flex;flex-direction:column;background:#12122a;border:1px solid rgba(255,255,255,.08);border-radius:16px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6)}",
      "@keyframes sx-pop{from{transform:scale(.88);opacity:0}to{transform:scale(1);opacity:1}}",
      "@media (max-width:600px){.sx-ov{padding:0}.sx-modal{max-width:none;height:100%;border-radius:0;border:0}}",
      ".sx-head{position:relative;padding:20px 58px 19px 24px;background:linear-gradient(100deg,#8620FE,#1B53FF 55%,#1B53FF);flex:none}",
      ".sx-head h2{margin:0;font-weight:500;font-size:19px;line-height:1.25;letter-spacing:.2px;color:#fff}",
      ".sx-head p{display:none}",
      ".sx-tline{position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,transparent,var(--sx-th) 30%,var(--sx-th) 70%,transparent)}",
      ".sx-x{position:absolute;top:50%;right:12px;transform:translateY(-50%);width:34px;height:34px;background:none;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer;border-radius:8px}",
      ".sx-x:hover{background:rgba(255,255,255,.1)}",
      ".sx-dots{display:flex;justify-content:center;align-items:center;gap:10px;padding:16px 0 6px;flex:none}",
      ".sx-dot{display:block;width:10px;height:10px;border-radius:999px;background:#3a3a66;border:0;padding:0;cursor:default;transition:width .25s ease,background-color .25s ease}",
      ".sx-dot.sx-done{background:#c4b5fd;cursor:pointer}",
      ".sx-dot.sx-cur{background:var(--sx-th);width:30px}",
      ".sx-steptitle{font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:500;text-align:center;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#fff;padding-bottom:10px;flex:none}",
      ".sx-view{flex:1;overflow:hidden;overflow:clip;position:relative;min-height:0}",
      ".sx-track{display:flex;height:100%;transition:transform .38s cubic-bezier(.4,0,.2,1)}",
      ".sx-step{flex:0 0 100%;height:100%;overflow-y:auto;padding:6px 18px 12px 24px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;scrollbar-gutter:stable}",
      ".sx-step::-webkit-scrollbar{width:10px}",
      ".sx-step::-webkit-scrollbar-track{background:#12122a}",
      ".sx-step::-webkit-scrollbar-thumb{background:#b8bfcc;border-radius:999px;border:2px solid #12122a}",
      ".sx-step::-webkit-scrollbar-thumb:hover{background:#d6dbe4}",
      ".sx-step::-webkit-scrollbar-button{display:none;width:0;height:0}",
      "@supports not selector(::-webkit-scrollbar){.sx-step{scrollbar-width:thin;scrollbar-color:#b8bfcc #12122a}}",
      ".sx-step h3{margin:0;font-size:20px;font-weight:500;letter-spacing:-.01em;color:#fff}",
      ".sx-step .sx-sub{margin:-6px 0 14px;opacity:.75;font-size:13px;color:#fff}",
      ".sx-f{display:grid;gap:6px}",
      ".sx-f>span{font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:500;font-size:12px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:#fff}",
      ".sx-f input[type=text],.sx-f input[type=url],.sx-f input[type=email],.sx-f select,.sx-f textarea{width:100%;box-sizing:border-box;background:#0d0d22;border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:11px 12px;color:#fff;font:inherit;font-size:14px;transition:border-color .15s,box-shadow .15s}",
      ".sx-f select{appearance:auto;color-scheme:dark}",
      ".sx-f textarea{resize:vertical;min-height:76px}",
      ".sx-f ::placeholder{color:rgba(255,255,255,.45);opacity:1}",
      ".sx-f input:focus,.sx-f select:focus,.sx-f textarea:focus{outline:none;border-color:rgba(var(--sx-th-rgb),.75);box-shadow:0 0 0 3px rgba(var(--sx-th-rgb),.12),0 0 14px rgba(var(--sx-th-rgb),.22)}",
      ".sx-f.sx-bad input,.sx-f.sx-bad select,.sx-f.sx-bad textarea,.sx-f.sx-bad .sx-file,.sx-f.sx-bad .sx-choices{border-color:#ef4444}",
      ".sx-err{font-size:12px;color:#f87171;min-height:0}",
      ".sx-hint{font-size:12px;color:#fff}",
      ".sx-count{font-size:11px;color:#fff;text-align:right}",
      ".sx-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}",
      "@media (max-width:600px){.sx-row{grid-template-columns:1fr}}",
      ".sx-file{display:flex;align-items:center;gap:12px;background:#0d0d22;border:1px dashed rgba(255,255,255,.2);border-radius:10px;padding:10px 12px;cursor:pointer;font-size:14px;color:#fff;transition:border-color .15s,box-shadow .15s}",
      ".sx-file:hover{border-color:rgba(var(--sx-th-rgb),.75);box-shadow:0 0 0 3px rgba(var(--sx-th-rgb),.12),0 0 14px rgba(var(--sx-th-rgb),.22)}",
      ".sx-file .sx-btn{background:#fff;color:#1e1b4b;border-radius:7px;padding:6px 10px;font-size:12px;font-weight:700;letter-spacing:.6px;flex:none}",
      ".sx-file img{width:44px;height:44px;object-fit:contain;background:#f1f5f9;border-radius:6px;flex:none}",
      ".sx-choices{display:flex;gap:8px;flex-wrap:wrap;border:1px solid transparent;border-radius:10px}",
      ".sx-choices label{flex:1;min-width:110px;position:relative}",
      ".sx-choices input{position:absolute;opacity:0;pointer-events:none}",
      ".sx-choices span{display:block;text-align:center;padding:11px 10px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:#0d0d22;cursor:pointer;font-size:14px;font-weight:700;color:#fff;transition:border-color .15s,box-shadow .15s,background .15s}",
      ".sx-choices span:hover{border-color:rgba(var(--sx-th-rgb),.75)}",
      ".sx-choices input:checked+span{border-color:rgba(var(--sx-th-rgb),.75);background:linear-gradient(100deg,rgba(134,32,254,.45),rgba(27,83,255,.45));color:#fff;box-shadow:0 0 0 3px rgba(var(--sx-th-rgb),.12),0 0 14px rgba(var(--sx-th-rgb),.22)}",
      ".sx-choices input:focus-visible+span{box-shadow:0 0 0 3px rgba(134,32,254,.35)}",
      ".sx-side label{min-width:150px}",
      ".sx-q{font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:500;font-size:12px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:#fff}",
      ".sx-side span{display:flex;flex-direction:column;gap:3px;text-align:left;padding:12px 14px}",
      ".sx-side b{font-size:14px}.sx-side small{font-size:12px;font-weight:500;color:#fff}",
      ".sx-side label[hidden]{display:none}",
      ".sx-pickwrap{display:grid;gap:8px;margin-top:6px}",
      ".sx-in{animation:sx-in .28s ease}@keyframes sx-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
      ".sx-pickwrap[hidden]{display:none}",
      ".sx-pickwrap>span{font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:500;font-size:12px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:#fff}",
      ".sx-pills{display:flex;flex-wrap:wrap;gap:8px}",
      ".sx-pills label{position:relative}",
      ".sx-pills input{position:absolute;opacity:0;pointer-events:none}",
      ".sx-pills span{display:block;padding:9px 14px;border:1px solid rgba(255,255,255,.14);border-radius:999px;background:#0d0d22;cursor:pointer;font-size:13.5px;font-weight:700;color:#fff;transition:border-color .15s,box-shadow .15s,background .15s}",
      ".sx-pills span:hover{border-color:rgba(var(--sx-th-rgb),.75)}",
      ".sx-pills input:checked+span{border-color:rgba(var(--sx-th-rgb),.75);background:linear-gradient(100deg,#8620FE,#1B53FF);color:#fff;box-shadow:0 0 0 3px rgba(var(--sx-th-rgb),.12),0 0 14px rgba(var(--sx-th-rgb),.22)}",
      ".sx-pills input:focus-visible+span{box-shadow:0 0 0 3px rgba(134,32,254,.45)}",
      ".sx-f.sx-bad .sx-pills span{border-color:#ef4444}",
      ".sx-sep{font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:500;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#fff;margin-top:4px;padding-top:12px;border-top:1px solid rgba(255,255,255,.2)}",
      ".sx-sep:first-of-type{border-top:0;padding-top:0}",
      ".sx-review{display:grid;gap:18px;padding-bottom:6px}",
      ".sx-hero{display:flex;gap:16px;align-items:center;padding:18px;border-radius:14px;background:linear-gradient(120deg,rgba(134,32,254,.28),rgba(27,83,255,.22));border:1px solid rgba(134,32,254,.45)}",
      ".sx-hero .sx-logo{width:72px;height:72px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden}",
      ".sx-hero .sx-logo img{max-width:62px;max-height:62px;object-fit:contain}",
      ".sx-hero h4{margin:0;font-size:20px;font-weight:700;color:#fff}",
      ".sx-hero a{color:#fff;font-size:13px;text-decoration:underline;text-decoration-color:rgba(255,255,255,.4);word-break:break-all}",
      ".sx-hero p{margin:6px 0 0;font-size:13px;color:#fff;line-height:1.45}",
      ".sx-rev{position:relative;border-radius:14px;padding:16px 18px 16px 20px;background:#16163a;border:1px solid #26265a;overflow:hidden}",
      ".sx-rev:before{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--acc)}",
      ".sx-rev-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}",
      ".sx-rev-h b{font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:500;font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:#fff}",
      ".sx-edit{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#fff;font:inherit;font-size:12px;font-weight:700;cursor:pointer;padding:5px 12px;border-radius:999px}",
      ".sx-edit:hover{border-color:rgba(var(--sx-th-rgb),.75);box-shadow:0 0 0 3px rgba(var(--sx-th-rgb),.12),0 0 14px rgba(var(--sx-th-rgb),.22)}",
      ".sx-rev ul{margin:0;padding:0;list-style:none;display:grid;gap:10px}",
      ".sx-rev li{display:flex;gap:10px;align-items:baseline;font-size:14px;line-height:1.4}",
      ".sx-rev li:before{content:'';flex:none;width:7px;height:7px;border-radius:50%;background:var(--acc);transform:translateY(-1px)}",
      ".sx-rev li em{font-style:normal;color:#fff;opacity:.8;flex:none;min-width:120px}",
      ".sx-rev li span{color:#fff;font-weight:700;word-break:break-word;white-space:pre-wrap}",
      ".sx-rev li span.sx-chip{display:inline-block;padding:3px 11px;border-radius:999px;background:var(--accbg);border:1px solid var(--acc);color:#fff;font-size:13px;font-weight:700;white-space:normal}",
      ".sx-none{color:#fff;opacity:.6;font-size:13px;font-style:italic;font-weight:500}",
      "@media (max-width:600px){.sx-rev li{flex-wrap:wrap}.sx-rev li em{min-width:0}.sx-hero{flex-wrap:wrap}}",
      ".sx-foot{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 22px;border-top:1px solid #23234a;background:#101026}",
      ".sx-back{background:none;border:1px solid rgba(255,255,255,.14);color:#fff;border-radius:10px;padding:11px 16px;font:inherit;font-weight:700;font-size:14px;cursor:pointer;transition:border-color .15s,box-shadow .15s}",
      ".sx-back:hover{border-color:rgba(var(--sx-th-rgb),.75);box-shadow:0 0 0 3px rgba(var(--sx-th-rgb),.12),0 0 14px rgba(var(--sx-th-rgb),.22)}",
      ".sx-back[hidden]{display:block;visibility:hidden}",
      ".sx-next{margin-left:auto;border:0;border-radius:10px;padding:12px 22px;background:linear-gradient(100deg,#8620FE,#1B53FF);color:#fff;font:inherit;font-weight:700;font-size:14px;letter-spacing:1px;cursor:pointer}",
      ".sx-next:hover{filter:brightness(1.12)}.sx-next:disabled{opacity:.6;cursor:wait}",
      ".sx-formerr{font-size:13px;color:#f87171;text-align:center;padding:0 22px 6px;flex:none}",
      ".sx-thanks{flex:1;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px}",
      ".sx-thanks h3{margin:0 0 8px;font-size:22px;font-weight:700;color:#fff}",
      ".sx-thanks p{margin:0;color:#fff;font-size:15px}",
      ".sx-tk{display:flex;flex-direction:column;align-items:center;gap:26px}",
      ".sx-tk img{width:220px;max-width:70vw;height:auto;animation:sx-draw .8s cubic-bezier(.3,.8,.3,1) both}",
      "@keyframes sx-draw{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:scale(1)}}",
      ".sx-tk-text{text-align:center;animation:sx-pop .5s .3s both}",
      ".sx-modal :focus-visible{outline:2px solid #fff!important;outline-offset:2px}",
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
      ]},
      { title: "Ownership & funding", sub: "", fields: [
        { k: "ownership", t: "choice", l: "Ownership", req: 1, opts: O.ownership, cards: 1, descs: {
          "Private": "Privately held startup or company", "Public": "Traded on a stock exchange",
          "Acquired": "Bought by another company", "N/A": "Government, military, programs, anything else" } },
        { k: "fundingStage", t: "two", l: "Funding stage", q: "Which describes you?", req: 1, sides: [
          { name: "Startup / private", desc: "Funding round or maturity", group: O.fundingGroups[0] },
          { name: "Publicly listed", desc: "Traded on a stock exchange", group: O.fundingGroups[1] },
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
          auto: function (d) { return O.fundingNotNeeded(d) ? "Unknown" : O.isInvestor(d) ? "AUM undisclosed" : d.ownership === "Acquired" ? "Acquired" : null; },
          needs: "ownership" },
        { k: "fundingNotes", t: "textarea", l: "Funding details", alt: { l: "Assets under management", ph: "Roughly how much does the fund manage? e.g. ~$250M — or \"prefer not to say\"" }, when: function (d) { return !!d.ownership; }, max: 1000, ph: "Who invested and how much? e.g. $4M seed led by …" },
      ]},
      { title: "Main contact", sub: "Who should Stratos talk to?", fields: [
        { k: "c1Name", t: "text", l: "Full name", req: 1 },
        { k: "c1Role", t: "text", l: "Role", req: 1, ph: "e.g. CEO & Co-founder" },
        { k: "c1LinkedIn", t: "url", l: "LinkedIn profile", req: 1, ph: "https://www.linkedin.com/in/…", li: 1 },
        { k: "c1Email", t: "email", l: "Email", req: 1, ph: "name@company.com" },
      ]},
      { title: "Review & apply", review: true, fields: [] },
    ];

    var data = {};       // answers
    var logo = null;     // { name, type, data(dataURL) }
    var cur = 0, maxSeen = 0, startedAt = 0, sending = false;

    /* ───────────────────────── bubble ───────────────────────── */
    var b = document.createElement("div");
    b.className = "sx-bubble";
    b.setAttribute("role", "button");
    b.setAttribute("tabindex", "0");
    b.setAttribute("aria-label", "Add your company to the map");
    var rnd = (function (seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; })(7);
    // a dark, quiet planet: slow-turning surface, thin atmosphere, a tilted ring and a red moon
    function planetSVG() {
      var stars = "";
      for (var i = 0; i < 16; i++) {
        var a = rnd() * Math.PI * 2, d = 84 + rnd() * 22;
        stars += '<circle class="sx-star" cx="' + (100 + d * Math.cos(a)).toFixed(1) + '" cy="' + (100 + d * Math.sin(a)).toFixed(1) + '" r="' + (.5 + rnd() * 1.1).toFixed(1) + '" fill="#e0e7ff" style="--t:' + (2 + rnd() * 3).toFixed(1) + 's;--d:-' + (rnd() * 4).toFixed(1) + 's"/>';
      }
      // surface bands and craters, drawn twice side by side so the turn loops seamlessly
      var surf = function (ox) {
        return '<g transform="translate(' + ox + ' 0)">' +
          '<ellipse cx="60" cy="62" rx="70" ry="7" fill="#8620FE" opacity=".22"/>' +
          '<ellipse cx="120" cy="84" rx="60" ry="5" fill="#1B53FF" opacity=".16"/>' +
          '<ellipse cx="40" cy="108" rx="66" ry="9" fill="#8620FE" opacity=".14"/>' +
          '<ellipse cx="130" cy="130" rx="54" ry="6" fill="#1B53FF" opacity=".2"/>' +
          '<ellipse cx="70" cy="150" rx="60" ry="5" fill="#8620FE" opacity=".16"/>' +
          '<circle cx="48" cy="86" r="6" fill="#05040d" opacity=".35"/><circle cx="118" cy="112" r="9" fill="#05040d" opacity=".3"/>' +
          '<circle cx="146" cy="70" r="4" fill="#05040d" opacity=".35"/><circle cx="84" cy="136" r="5" fill="#05040d" opacity=".3"/>' +
          '<ellipse cx="104" cy="96" rx="7" ry="4" style="fill:var(--sx-th)" opacity=".35"/>' +
          '</g>';
      };
      var orbit = "M6 100A94 22 0 0 0 194 100A94 22 0 0 0 6 100";
      return '<svg viewBox="0 0 200 200" aria-hidden="true"><defs>' +
        '<radialGradient id="sx-pl" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#3b2d82"/><stop offset=".45" stop-color="#17113d"/><stop offset="1" stop-color="#05040d"/></radialGradient>' +
        '<radialGradient id="sx-shade" cx="30%" cy="25%" r="85%"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></radialGradient>' +
        '<radialGradient id="sx-atm" cx="50%" cy="50%" r="50%"><stop offset=".86" stop-color="#8620FE" stop-opacity="0"/><stop offset=".94" stop-color="#8620FE" stop-opacity=".55"/><stop offset="1" stop-color="#1B53FF" stop-opacity="0"/></radialGradient>' +
        '<clipPath id="sx-pclip"><circle cx="100" cy="100" r="66"/></clipPath>' +
        '<filter id="sx-mglow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
        '</defs>' + stars +
        '<g transform="rotate(-16 100 100)"><ellipse cx="100" cy="100" rx="94" ry="22" fill="none" stroke="rgba(134,32,254,.35)" stroke-width="1.4"/>' +
        '<circle r="4" style="fill:var(--sx-th)" filter="url(#sx-mglow)"><animateMotion dur="10s" begin="-3.4s" repeatCount="indefinite" path="' + orbit + '"/></circle></g>' +
        '<circle cx="100" cy="100" r="76" fill="url(#sx-atm)"/>' +
        '<circle cx="100" cy="100" r="66" fill="url(#sx-pl)"/>' +
        '<g clip-path="url(#sx-pclip)"><g class="sx-surf">' + surf(20) + surf(180) + '</g></g>' +
        '<circle cx="100" cy="100" r="66" fill="url(#sx-shade)"/>' +
        '<circle cx="100" cy="100" r="66" fill="none" stroke="rgba(196,181,253,.5)" stroke-width=".8"/>' +
        // front half of the ring, and the moon only while it passes in front
        '<g transform="rotate(-16 100 100)"><path d="M6 100A94 22 0 0 0 194 100" fill="none" stroke="rgba(196,181,253,.7)" stroke-width="1.6"/>' +
        '<circle r="4" style="fill:var(--sx-th)" filter="url(#sx-mglow)"><animateMotion dur="10s" begin="-3.4s" repeatCount="indefinite" path="' + orbit + '"/>' +
        '<animate attributeName="opacity" dur="10s" begin="-3.4s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;.5" values="1;0"/></circle></g>' +
        '</svg>';
    }
    b.innerHTML = '<div class="sx-float"><div class="sx-orb">' + planetSVG() + "</div>" +
      '<div class="sx-label"><img class="sx-mark" src="/stratos-logo.svg" alt="Stratos Ventures" draggable="false"><div class="sx-rule"></div><div class="sx-plus">✓</div><div class="sx-txt">Add your<br>company<br>to the map</div></div></div>';
    // new design: a reserved spot in the header (.sx-dock); old design: right end of the purple bar
    var dock = document.querySelector(".sx-dock"), bar = document.querySelector(".masthead");
    if (dock) { b.classList.add("sx-indock"); dock.appendChild(b); }
    else if (bar) { b.classList.add("sx-inbar"); bar.appendChild(b); } else document.body.appendChild(b);

    // fixed in the top-right corner; a click (or Enter) opens the form
    b.addEventListener("click", function () { openForm(); });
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
      '<div class="sx-modal" role="dialog" aria-modal="true" aria-labelledby="sx-mt"><div class="sx-skin"></div>' +
        '<div class="sx-head"><button type="button" class="sx-x" aria-label="Close">×</button>' +
          '<h2 id="sx-mt">Sign to the Israeli Defense Tech Ecosystem</h2><div class="sx-tline"></div></div>' +
        '<div class="sx-dots" role="group" aria-label="Form steps"></div><div class="sx-steptitle"></div>' +
        '<form class="sx-form" novalidate style="display:contents">' +
          '<input class="sx-hp" type="text" name="website2" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<div class="sx-view"><div class="sx-track"></div></div>' +
        '</form>' +
        '<div class="sx-formerr" role="alert"></div>' +
        '<div class="sx-foot"><button type="button" class="sx-back">← Back</button><button type="button" class="sx-next">Continue →</button></div>' +
        '<div class="sx-thanks"><div class="sx-tk"><img src="/stratos-logo.svg" alt="Stratos Ventures">' +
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
          var name = (f.names && f.names[o]) || (o === "N/A" && f.k === "ownership" ? "Other" : o === "N/A" ? "Other / N/A" : o);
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
          h += '<span class="sx-file" tabindex="0" role="button" aria-label="Upload your logo"><span class="sx-btn">UPLOAD</span><span class="sx-fname">PNG, JPG or SVG · max 3 MB</span>' +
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
    function notesLabel(d) {
      if (d.ownership === "N/A") return { l: "Details", ph: "Anything Stratos should know" };
      if (d.ownership === "Acquired") return { l: "Acquisition details", ph: "Who acquired you and when? e.g. Acquired by … in 2024" };
      return O.isInvestor(d) ? notesF.alt : notesF;
    }
    function syncNotes() {
      var t = notesLabel(data);
      notesEl.querySelector("span").innerHTML = esc(t.l) + ' <em style="text-transform:none;font-style:normal;font-weight:500;opacity:.7">(optional)</em>';
      notesEl.querySelector("textarea").placeholder = t.ph;
    }
    syncNotes();

    // logo
    var fileInput = $("#sx-logo"), fileBox = $(".sx-file");
    fileBox.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); fileInput.click(); } });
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

      var type = val("companyType") === "N/A" ? "Other / N/A" : val("companyType");
      html += card("Where you fit", 1, "#8620FE", "rgba(134,32,254,.2)", "<ul>" +
        li("Sector", label(val("industry")), true) + li("Company type", type, true) + "</ul>");

      html += card("Ownership & funding", 2, "#1B53FF", "rgba(27,83,255,.2)", "<ul>" +
        li("Ownership", val("ownership") === "N/A" ? "Other" : val("ownership"), true) +
        (O.isInvestor(data) || val("ownership") === "N/A" || val("ownership") === "Acquired" ? "" : li("Funding stage", label(val("fundingStage")), true)) +
        li(notesLabel(data).l, val("fundingNotes")) + "</ul>");

      html += card("Main contact", 3, "#f472b6", "rgba(244,114,182,.2)", "<ul>" +
        li("Name", val("c1Name")) + li("Role", val("c1Role")) + li("Email", val("c1Email")) +
        li("LinkedIn", val("c1LinkedIn").replace(/^https?:\/\/(www\.)?/, "")) + "</ul>");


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

    // The window and the planet are the same object: it grows out of the planet when
    // opened and shrinks back into it when closed (skipped for reduced-motion users).
    var modal = $(".sx-modal"), skin = $(".sx-skin"), morphing = false;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function calm() { return reduce || document.documentElement.classList.contains("ax-nomotion"); }
    if (reduce) Array.prototype.forEach.call(b.querySelectorAll("svg"), function (s) { if (s.pauseAnimations) s.pauseAnimations(); });
    function morph(opening, then) {
      if (calm() || !modal.animate) { then(); return; }
      var m = modal.getBoundingClientRect(), p = b.getBoundingClientRect();
      var dx = p.left + p.width / 2 - (m.left + m.width / 2), dy = p.top + p.height / 2 - (m.top + m.height / 2);
      var small = "circle(" + (p.width * 0.33).toFixed(0) + "px at 50% 50%)", big = "circle(" + Math.ceil(Math.hypot(m.width, m.height) / 2 + 4) + "px at 50% 50%)";
      var planet = { transform: "translate(" + dx + "px," + dy + "px)", clipPath: small }, win = { transform: "translate(0,0)", clipPath: big };
      var o = { duration: 620, easing: "cubic-bezier(.65,0,.25,1)" };
      morphing = true;
      modal.animate(opening ? [planet, win] : [win, planet], o);
      skin.animate(opening ? [{ opacity: 1 }, { opacity: 1, offset: .35 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1, offset: .65 }, { opacity: 1 }], o);
      var veil = [{ backgroundColor: "rgba(5,4,15,0)", backdropFilter: "blur(0px)" }, { backgroundColor: "rgba(5,4,15,.62)", backdropFilter: "blur(3px)" }];
      ov.animate(opening ? veil : veil.slice().reverse(), o).onfinish = function () { morphing = false; then(); };
    }
    var opener = null;
    function openForm() {
      if (b.classList.contains("sx-applied") || morphing) return;
      opener = document.activeElement;
      if (!startedAt) startedAt = Date.now();
      ov.classList.add("sx-open");
      document.documentElement.style.overflow = "hidden";
      go(cur);
      b.classList.add("sx-away");
      morph(true, function () {
        var f = steps[cur].querySelector("input:not([type=file]):not([type=radio]),select,textarea"); if (f) f.focus({ preventScroll: true });
      });
    }
    function closeForm(after) {
      if (morphing || !ov.classList.contains("sx-open")) return;
      morph(false, function () {
        ov.classList.remove("sx-open");
        document.documentElement.style.overflow = "";
        if (typeof after === "function") after();
        b.classList.remove("sx-away"); b.classList.add("sx-arrive");
        setTimeout(function () { b.classList.remove("sx-arrive"); }, 600);
        if (opener && opener !== b && opener !== document.body && opener.isConnected) opener.focus(); else b.focus({ preventScroll: true });
      });
    }
    $(".sx-x").addEventListener("click", function () { closeForm(); });
    ov.addEventListener("mousedown", function (e) { if (e.target === ov) closeForm(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && ov.classList.contains("sx-open") && !sending) closeForm(); });

    ov.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var f = Array.prototype.filter.call(modal.querySelectorAll("a[href],button,input,select,textarea,[tabindex]"), function (x) {
        return !x.disabled && x.tabIndex >= 0 && !x.closest("[inert]") && x.getClientRects().length && getComputedStyle(x).visibility !== "hidden";
      });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === first || !modal.contains(at))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !modal.contains(at))) { e.preventDefault(); first.focus(); }
    });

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
      setTimeout(function () { closeForm(markApplied); }, 2800);
    }
  } catch (err) {
    console.error("[apply] widget failed to start", err);
  }
})();
