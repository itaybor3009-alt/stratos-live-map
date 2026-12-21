// Stratos DefenseTech Map — accessibility button and options panel.
// Self-contained: injects its own styles and markup. The page effects live in
// a11y-modes.css. Everything is wrapped so a failure here can never break the map.
(function () {
  "use strict";
  try {
    if (window.__stratosA11y) return;
    window.__stratosA11y = true;

    var KEY = "stratosA11y", html = document.documentElement;
    var DEF = { size: 100, colour: "", font: 0, space: 0, lh: 0, links: 0, focus: 0, cursor: 0, guide: 0, motion: 0, read: 0 };
    var canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
    var state = copy(DEF);
    function copy(o) { var c = {}; for (var k in o) c[k] = o[k]; return c; }
    function loadState() {
      try { var s = JSON.parse(localStorage.getItem(KEY) || "{}"); for (var k in DEF) if (typeof s[k] === typeof DEF[k]) state[k] = s[k]; } catch (e) {}
    }
    function saveState() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

    /* ───────────── icons (simple line drawings) ───────────── */
    function icon(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
    function txt(t) { return '<b class="ax-glyph" aria-hidden="true">' + t + "</b>"; }
    var I = {
      eye: icon('<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
      pause: icon('<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>'),
      book: icon('<path d="M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zm0 0v13"/>'),
      keys: icon('<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.1M10 10h.1M14 10h.1M18 10h.1M7 14h10"/>'),
      space: icon('<path d="M3 5v14M21 5v14M8 12h8M10 9l-3 3 3 3M14 9l3 3-3 3"/>'),
      lines: icon('<path d="M10 6h11M10 12h11M10 18h11M5 4v16M3 6l2-2 2 2M3 18l2 2 2-2"/>'),
      moon: icon('<path d="M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z"/>'),
      sun: icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>'),
      half: icon('<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>'),
      drop: icon('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/><path d="M8 15h8"/>'),
      drops: icon('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M6.5 12h11c.3.7.5 1.4.5 2a6 6 0 0 1-12 0c0-.6.2-1.3.5-2z" fill="currentColor"/>'),
      link: icon('<path d="M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 6 6l1-1"/>'),
      target: icon('<rect x="3" y="3" width="18" height="18" rx="3" stroke-dasharray="4 3"/><rect x="8" y="8" width="8" height="8" rx="1"/>'),
      cursor: icon('<path d="M5 3l14 9h-6l3 7-3 1.3-3-7-5 4.2z"/>'),
      ruler: icon('<path d="M3 8h18M3 16h18"/><rect x="2" y="10.5" width="20" height="3" fill="currentColor"/>'),
      speak: icon('<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>')
    };

    /* ───────────── options ───────────── */
    var PROFILES = {
      lowvision: { size: 130, colour: "dark", links: 1 },
      calm: { motion: 1 },
      dyslexia: { font: 1, space: 1 },
      keyboard: { focus: 1 }
    };
    var GROUPS = [
      { id: "profiles", name: "Quick profiles", open: true, items: [
        { p: "lowvision", l: "Low vision", i: I.eye }, { p: "calm", l: "Motion sensitive", i: I.pause },
        { p: "dyslexia", l: "Dyslexia friendly", i: I.book }, { p: "keyboard", l: "Keyboard user", i: I.keys } ] },
      { id: "text", name: "Text", open: true, items: [
        { k: "size", v: 100, l: "100%", i: txt("A") }, { k: "size", v: 115, l: "115%", i: txt("A+") },
        { k: "size", v: 130, l: "130%", i: txt("A++") }, { k: "size", v: 150, l: "150%", i: txt("A+++") },
        { k: "font", v: 1, l: "Readable font", i: txt("Aa") }, { k: "space", v: 1, l: "Letter spacing", i: I.space },
        { k: "lh", v: 1, l: "Line height", i: I.lines } ] },
      { id: "colour", name: "Colour", items: [
        { k: "colour", v: "dark", l: "Dark contrast", i: I.moon }, { k: "colour", v: "light", l: "Light contrast", i: I.sun },
        { k: "colour", v: "mono", l: "Black and white", i: I.half }, { k: "colour", v: "lowsat", l: "Low saturation", i: I.drop },
        { k: "colour", v: "highsat", l: "High saturation", i: I.drops } ] },
      { id: "nav", name: "Navigation", items: [
        { k: "links", v: 1, l: "Highlight links", i: I.link }, { k: "focus", v: 1, l: "Strong focus", i: I.target },
        { k: "cursor", v: 1, l: "Large cursor", i: I.cursor }, { k: "guide", v: 1, l: "Reading guide", i: I.ruler },
        { k: "motion", v: 1, l: "Stop motion", i: I.pause } ] }
    ];
    if (canSpeak) GROUPS.push({ id: "read", name: "Read aloud", items: [
      { k: "read", v: 1, l: "Click to read", i: I.speak } ] });

    /* ───────────── apply to the page ───────────── */
    function apply(resize) {
      [115, 130, 150].forEach(function (z) { html.classList.toggle("ax-z" + z, state.size === z); });
      ["dark", "light", "mono", "lowsat", "highsat"].forEach(function (c) { html.classList.toggle("ax-" + c, state.colour === c); });
      ["font", "space", "lh", "links", "focus", "cursor"].forEach(function (k) { html.classList.toggle("ax-" + k, !!state[k]); });
      html.classList.toggle("ax-nomotion", !!state.motion);
      html.classList.toggle("ax-read", !!state.read && canSpeak);
      motion();
      if (guide) guide.style.display = state.guide ? "block" : "none";
      if (toast) toast.hidden = !(state.read && canSpeak);
      if (!state.read && canSpeak) speechSynthesis.cancel();
      sync();
      // the logo grid measures itself again
      if (resize) setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 30);
    }
    // CSS cannot stop the planet's SVG animations
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function motion() {
      var stop = !!state.motion || reduced;
      Array.prototype.forEach.call(document.querySelectorAll("svg"), function (s) {
        if (stop && s.pauseAnimations) s.pauseAnimations();
        else if (!stop && s.unpauseAnimations) s.unpauseAnimations();
      });
    }

    /* ───────────── styles of the button and panel ───────────── */
    var font = document.createElement("link");
    font.rel = "stylesheet";
    font.href = "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Space+Grotesk:wght@400;500;700&display=swap";
    document.head.appendChild(font);
    var SANS = "font-family:'Space Grotesk','Segoe UI',system-ui,sans-serif", MONO = "font-family:'JetBrains Mono',ui-monospace,monospace";
    var st = document.createElement("style");
    st.textContent = [
      ".ax-btn{position:fixed;left:12px;top:calc(50% - 24px);z-index:9000;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:#1B53FF;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.35)}",
      ".ax-btn svg{width:100%;height:100%;display:block}",
      ".ax-btn:focus-visible{outline:3px solid #ffe500!important;outline-offset:4px}",
      "@media (max-width:1100px){.ax-btn{top:auto;bottom:24px;left:8px;width:44px;height:44px}}",
      ".ax-veil{position:fixed;inset:0;z-index:9400}",
      ".ax-panel{position:fixed;left:0;top:0;bottom:0;z-index:9500;width:400px;max-width:100%;display:flex;flex-direction:column;background:#12122a;color:#fff;box-shadow:0 0 60px rgba(0,0,0,.6);border-right:1px solid rgba(255,255,255,.14);" + SANS + "}",
      "@media (max-width:600px){.ax-panel{width:100%;border:0}}",
      ".ax-veil[hidden],.ax-panel[hidden],.ax-toast[hidden]{display:none}",
      ".ax-panel *{box-sizing:border-box}",
      ".ax-panel button,.ax-panel a,.ax-toast button{font:inherit;color:inherit;cursor:pointer}",
      ".ax-panel :focus-visible,.ax-toast :focus-visible{outline:2px solid #fff;outline-offset:2px}",
      ".ax-head{flex:none;display:flex;align-items:center;justify-content:space-between;padding:18px 16px 18px 22px;background:linear-gradient(100deg,#8620FE,#1B53FF)}",
      ".ax-head h2{margin:0;font-weight:500;font-size:19px;color:#fff}",
      ".ax-x{width:36px;height:36px;background:none;border:0;border-radius:8px;font-size:26px!important;line-height:1}",
      ".ax-x:hover{background:rgba(255,255,255,.14)}",
      ".ax-body{flex:1;overflow-y:auto;padding:6px 18px 18px}",
      ".ax-group{border-bottom:1px solid rgba(255,255,255,.14);padding:4px 0}",
      ".ax-group h3{margin:0;font-size:12px}",
      ".ax-toggle{width:100%;display:flex;justify-content:space-between;align-items:center;background:none;border:0;padding:14px 2px;" + MONO + "!important;font-weight:700!important;font-size:12px!important;letter-spacing:.1em;text-transform:uppercase}",
      ".ax-toggle span{width:24px;height:24px;border-radius:6px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font-size:16px}",
      ".ax-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:0 0 14px}",
      ".ax-grid[hidden]{display:none}",
      ".ax-tile{min-height:88px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:10px 6px;text-align:center;background:#0d0d22;border:1px solid rgba(255,255,255,.14);border-radius:10px;font-size:12.5px!important;font-weight:500!important;line-height:1.25}",
      ".ax-tile:hover{border-color:#8620FE}",
      ".ax-tile svg{width:28px;height:28px}",
      ".ax-glyph{font-size:21px;line-height:28px}",
      ".ax-tile[aria-pressed=true]{background:linear-gradient(100deg,#8620FE,#1B53FF);border-color:#fff}",
      ".ax-foot{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 18px;border-top:1px solid #23234a;background:#101026}",
      ".ax-reset{background:#fff;color:#12122a!important;border:0;border-radius:10px;padding:10px 16px;font-weight:700!important;font-size:14px!important}",
      ".ax-foot a{font-size:14px;text-decoration:underline;text-underline-offset:4px}",
      ".ax-guide{position:fixed;left:0;right:0;height:12px;top:50%;z-index:10900;pointer-events:none;background:rgba(255,229,0,.45);border-top:2px solid #000;border-bottom:2px solid #000;display:none}",
      ".ax-toast{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:10800;width:min(520px,calc(100% - 24px));display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 14px 12px 16px;border-radius:12px;background:#12122a;color:#fff;border:1px solid rgba(255,255,255,.3);font-size:13px;" + SANS + "}",
      ".ax-toast button{flex:none;background:#fff;color:#12122a;border:0;border-radius:8px;padding:8px 14px;font-weight:700}"
    ].join("\n");
    document.head.appendChild(st);

    /* ───────────── markup ───────────── */
    function el(tag, cls, inner) { var e = document.createElement(tag); e.className = cls; if (inner) e.innerHTML = inner; return e; }
    var root = el("div", "ax-root");
    var btn = el("button", "ax-btn",
      '<svg viewBox="0 12 366 366" aria-hidden="true" fill="none" stroke="#fff" stroke-linecap="round">' +
      '<circle cx="183" cy="101" r="26" fill="#fff" stroke="none"/>' +
      '<path d="M106 120Q150 139 183 139Q216 139 260 120" stroke-width="29"/>' +
      '<path d="M159 134H207L204 185L210 217H156L162 185Z" fill="#fff" stroke="none"/>' +
      '<path d="M173 207L143 281M193 207L223 281" stroke-width="31"/></svg>');
    btn.type = "button";
    btn.setAttribute("aria-label", "Accessibility options");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-haspopup", "dialog");

    var veil = el("div", "ax-veil"); veil.hidden = true;
    var groups = GROUPS.map(function (g) {
      return '<div class="ax-group"><h3><button type="button" class="ax-toggle" aria-expanded="' + !!g.open + '" aria-controls="ax-g-' + g.id + '">' + g.name +
        '<span aria-hidden="true">' + (g.open ? "−" : "+") + '</span></button></h3><div class="ax-grid" id="ax-g-' + g.id + '"' + (g.open ? "" : " hidden") + ">" +
        g.items.map(function (it) {
          var d = it.p ? 'data-p="' + it.p + '"' : 'data-k="' + it.k + '" data-v="' + it.v + '"';
          return '<button type="button" class="ax-tile" ' + d + ' aria-pressed="false">' + it.i + "<span>" + it.l + "</span></button>";
        }).join("") + "</div></div>";
    }).join("");
    var panel = el("div", "ax-panel",
      '<div class="ax-head"><h2 id="ax-title">Accessibility</h2><button type="button" class="ax-x" aria-label="Close">×</button></div>' +
      '<div class="ax-body">' + groups + "</div>" +
      '<div class="ax-foot"><button type="button" class="ax-reset">Reset all</button><a href="/accessibility.html">Accessibility statement</a></div>');
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "ax-title");

    var guide = el("div", "ax-guide"); guide.setAttribute("aria-hidden", "true");
    var toast = el("div", "ax-toast", '<span role="status">Read aloud is on. Click text or a company to hear it; company links don\'t open.</span><button type="button">Stop</button>');
    toast.hidden = true;
    [btn, veil, panel, guide, toast].forEach(function (e) { root.appendChild(e); });
    // right after the skip link, so it is early in the Tab order
    var skip = document.querySelector(".skip");
    document.body.insertBefore(root, skip ? skip.nextSibling : document.body.firstChild);

    function $$(s) { return Array.prototype.slice.call(panel.querySelectorAll(s)); }
    function profileOn(p) { var o = PROFILES[p]; for (var k in o) if (k === "size" ? state.size < o.size : state[k] !== o[k]) return false; return true; }
    function sync() {
      $$(".ax-tile").forEach(function (t) {
        var p = t.getAttribute("data-p"), k = t.getAttribute("data-k");
        var on = p ? profileOn(p) : String(state[k]) === t.getAttribute("data-v");
        t.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    function choose(t) {
      var p = t.getAttribute("data-p");
      if (p) {
        var o = PROFILES[p], on = profileOn(p);
        for (var k in o) state[k] = on ? DEF[k] : o[k];
      } else {
        var key = t.getAttribute("data-k"), v = t.getAttribute("data-v");
        if (key === "size") state.size = +v;
        else if (key === "colour") state.colour = state.colour === v ? "" : v;
        else state[key] = state[key] ? 0 : 1;
      }
      saveState(); apply(true);
    }

    function open() {
      veil.hidden = false; panel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      panel.querySelector(".ax-x").focus();
    }
    function close() {
      veil.hidden = true; panel.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      btn.focus({ preventScroll: true });
    }
    btn.addEventListener("click", function () { if (panel.hidden) open(); else close(); });
    veil.addEventListener("click", close);
    panel.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      if (t.classList.contains("ax-x")) close();
      else if (t.classList.contains("ax-reset")) { state = copy(DEF); saveState(); apply(true); }
      else if (t.classList.contains("ax-toggle")) {
        var on = t.getAttribute("aria-expanded") !== "true";
        t.setAttribute("aria-expanded", on);
        t.querySelector("span").textContent = on ? "−" : "+";
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      } else if (t.classList.contains("ax-tile")) choose(t);
    });
    panel.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); close(); return; }
      if (e.key !== "Tab") return;
      var f = $$("button,a[href]").filter(function (x) { return x.getClientRects().length; });
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) close(); });

    /* reading guide follows the pointer, or the focused item for keyboard users */
    function place(y) { if (state.guide) guide.style.top = (y - 6) + "px"; }
    document.addEventListener("mousemove", function (e) { place(e.clientY); }, { passive: true });
    document.addEventListener("touchmove", function (e) { place(e.touches[0].clientY); }, { passive: true });
    document.addEventListener("focusin", function (e) { if (state.guide && e.target.getBoundingClientRect && e.target.matches(":focus-visible")) place(e.target.getBoundingClientRect().bottom + 6); });

    /* read aloud: the browser's own voice */
    function say(text) {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text.slice(0, 600));
      u.lang = /[\u0590-\u05FF]/.test(text) ? "he-IL" : "en-US";
      speechSynthesis.speak(u);
    }
    document.addEventListener("click", function (e) {
      if (!state.read || !canSpeak || !e.target.closest || e.target.closest(".ax-root")) return;
      var co = e.target.closest(".co");
      if (co) { e.preventDefault(); e.stopPropagation(); say(co.getAttribute("aria-label") || ""); return; }
      var t = e.target.closest("h1,h2,h3,p,li,a,button,label,span,small,.edition,.legal,.empty");
      if (!t) return;
      var words = (t.getAttribute("aria-label") || t.innerText || "").trim();
      if (words) say(words);
    }, true);
    toast.querySelector("button").addEventListener("click", function () { state.read = 0; saveState(); apply(false); });
    window.addEventListener("pagehide", function () { if (canSpeak) speechSynthesis.cancel(); });

    // the planet is added after the page loads: stop it too if motion is off
    window.addEventListener("load", motion); setTimeout(motion, 600);
    // another tab (disclaimer, statement) changed a choice
    window.addEventListener("storage", function (e) { if (e.key === KEY) { state = copy(DEF); loadState(); apply(true); } });

    loadState();
    apply(state.size !== 100 || !!state.font || !!state.space);
  } catch (err) {
    console.error("[a11y] widget failed to start", err);
  }
})();
