(() => {
  if (window.__obz) return;
  window.__obz = true;

  const DOMAINS = ["popads.net", "popcash.net", "propellerads.com", "onclickads.net", "adsterra.com", "highperformanceformat.com", "exoclick.com", "exosrv.com", "juicyads.com", "hilltopads.net", "adcash.com", "clickadu.com", "a-ads.com", "doubleclick.net", "googlesyndication.com", "googleadservices.com", "adservice.google.com", "mgid.com", "taboola.com", "outbrain.com", "revcontent.com", "trafficjunky.net", "trafficstars.com", "adskeeper.com", "admaven.com", "ad-maven.com", "richpush.co", "pushame.com", "galaksion.com", "monetag.com", "popmyads.com", "runative-syndicate.com", "tsyndicate.com", "bidvertiser.com", "yllix.com", "zeropark.com", "mobidea.com", "adnium.com", "adspyglass.com", "llvpn.com"];
  const CSS = "[id^=\"ad-\"], [id^=\"ads-\"], [class^=\"ad-\"], [class*=\" ad-\"], .ads, .adsbox, .ad-banner,\n[id*=\"banner_ad\"], [class*=\"banner-ad\"], [class*=\"popunder\"], [id*=\"popunder\"],\niframe[src*=\"ads\"], iframe[src*=\"doubleclick\"], iframe[src*=\"banner\"],\na[href*=\"popads\"], a[href*=\"adsterra\"], a[href*=\"exoclick\"],\ndiv[style*=\"z-index: 2147483647\"]:not(:has(video)) {\n  display: none !important;\n}\n";

  const isBlocked = (url) => {
    try {
      const host = new URL(url, location.href).hostname.toLowerCase();
      return host.includes("melbet") || DOMAINS.some((d) => host === d || host.endsWith("." + d));
    } catch { return false; }
  };

  // 1. Never load ad scripts or frames: refuse the src before it is set.
  for (const Type of [HTMLScriptElement, HTMLIFrameElement]) {
    const desc = Object.getOwnPropertyDescriptor(Type.prototype, "src");
    Object.defineProperty(Type.prototype, "src", {
      ...desc,
      set(value) { if (!isBlocked(value)) desc.set.call(this, value); },
    });
  }

  // 2. No popups or popunders.
  const fakeWin = new Proxy({}, { get: () => () => fakeWin });
  try { Object.defineProperty(window, "open", { value: () => fakeWin }); } catch {}
  addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (a && (isBlocked(a.href) || (a.target === "_blank" && a.host !== location.host))) {
      e.preventDefault();
      e.stopImmediatePropagation();
    } else if (a && a.target === "_blank") {
      a.target = "_self";
    }
  }, true);

  // 3. Leave blocked pages straight away.
  const isAdSearch = /(^|\.)google\./.test(location.hostname) && location.pathname === "/search";
  if (window === top && (isBlocked(location.href) || isAdSearch)) history.back();

  // 4. Hide ad elements and remove invisible full-screen overlays.
  const isOverlay = (el) => {
    if (!(el instanceof HTMLElement) || el.querySelector("video")) return false;
    const s = getComputedStyle(el);
    if (s.position !== "fixed" && s.position !== "absolute") return false;
    if ((parseInt(s.zIndex) || 0) < 1000) return false;
    const r = el.getBoundingClientRect();
    return r.width >= innerWidth * 0.8 && r.height >= innerHeight * 0.8 &&
      (parseFloat(s.opacity) < 0.1 || s.backgroundColor === "rgba(0, 0, 0, 0)") &&
      !el.innerText.trim();
  };
  const sweep = () => document.querySelectorAll("body > div, body > a, body > iframe")
    .forEach((el) => { if (el.id !== "__obz_cursor" && isOverlay(el)) el.remove(); });

  // 5. Remote-driven cursor.
  let x = 200, y = 200, dot;
  const draw = () => {
    if (!dot) {
      dot = document.createElement("div");
      dot.id = "__obz_cursor";
      dot.style.cssText = "position:fixed;width:24px;height:24px;margin:-12px 0 0 -12px;" +
        "border-radius:50%;background:#ffc107;border:3px solid #000;box-sizing:border-box;" +
        "pointer-events:none;z-index:2147483646";
    }
    if (!dot.isConnected) document.documentElement.appendChild(dot);
    dot.style.left = x + "px";
    dot.style.top = y + "px";
  };

  // Search by address, so no click or submit event reaches ad scripts.
  const search = (input) => {
    const term = input && input.value.trim();
    if (term) location.assign("https://wmovies.cc/?s=" + encodeURIComponent(term));
  };

  const click = () => {
    const el = document.elementFromPoint(x, y);
    if (!el) return;
    if (el.tagName === "IFRAME") {
      // Keys and scripts cannot reach inside another site's frame, so open it as the page.
      if (el.src && !isBlocked(el.src)) location.href = el.src;
      return;
    }
    if (el.tagName === "VIDEO") { el.paused ? el.play() : el.pause(); return; }
    // wmovies play and server buttons: open the player's address directly, without a click.
    const choice = el.closest("#play, .server");
    if (choice && window.Servers) {
      const server = choice.id === "play" ? document.querySelector(".server.active") : choice;
      const name = /\((\w+)\)/.exec((server && server.getAttribute("onclick")) || "");
      const url = name && window.Servers[name[1]];
      if (url && !isBlocked(url)) { location.assign(url); return; }
    }
    // Follow links ourselves: no click event means ad scripts have nothing to hijack.
    const link = el.closest("a[href]");
    const href = link && link.getAttribute("href");
    if (href && !href.startsWith("#") && /^https?:$/.test(link.protocol)) {
      if (!isBlocked(link.href)) location.assign(link.href);
      return;
    }
    // Search box: only open the keyboard. Search button: go straight to the results.
    if (el.matches("input, textarea")) { el.focus(); return; }
    const form = el.closest("form");
    const box = form && form.querySelector('input[name="s"]');
    if (box && el.closest("button")) { search(box); return; }
    const opts = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y };
    el.dispatchEvent(new MouseEvent("mousedown", opts));
    el.dispatchEvent(new MouseEvent("mouseup", opts));
    el.dispatchEvent(new MouseEvent("click", opts));
  };

  addEventListener("keydown", (e) => {
    // 65376 is the "Done" key on the TV's on-screen keyboard.
    const typed = document.activeElement;
    if (e.keyCode === 65376 && typed && typed.name === "s") {
      e.preventDefault();
      e.stopImmediatePropagation();
      search(typed);
      return;
    }
    const step = e.repeat ? 60 : 30;
    const move = { 37: [-step, 0], 38: [0, -step], 39: [step, 0], 40: [0, step] }[e.keyCode];
    if (move) {
      const nx = x + move[0], ny = y + move[1];
      if (ny < 0 || ny > innerHeight) scrollBy(0, move[1] * 4);
      x = Math.max(0, Math.min(nx, innerWidth - 1));
      y = Math.max(0, Math.min(ny, innerHeight - 1));
      draw();
    } else if (e.keyCode === 13) {
      click();
    } else if (e.keyCode === 10009) {
      history.back();
    } else {
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  const start = () => {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.documentElement.appendChild(style);
    new MutationObserver(sweep).observe(document.documentElement, { childList: true, subtree: true });
    sweep();
    draw();
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start);
  else start();
})();
