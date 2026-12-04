/* TFC Anvil — ad slots
 *
 * TEST MODE (default): ADSENSE_CLIENT is "" → grey layout placeholders only.
 *   Local:  python3 -m http.server 8080   → http://localhost:8080/
 *   No ads load; you only check spacing/layout.
 *
 * LIVE MODE: after AdSense approval, set client below and reload:
 *   const ADSENSE_CLIENT = "ca-pub-XXXXXXXXXXXXXXXX";
 *   Then paste your ad unit codes in index.html (data-ad-slot attributes).
 *
 * Until Google approves the site, leave ADSENSE_CLIENT empty so visitors
 * never see a broken/empty ad frame.
 */
(function () {
  "use strict";

  // ===== CONFIG =====
  const ADSENSE_CLIENT = ""; // e.g. "ca-pub-1234567890123456" — leave "" until approved
  const ADSENSE_LOADED_KEY = "adsense-script-loaded";

  const slots = () => document.querySelectorAll("[data-ad-slot]");

  function showPlaceholders() {
    slots().forEach((el) => {
      el.classList.add("ad-slot", "ad-slot--placeholder");
      if (!el.dataset.adPlaceholderDone) {
        const w = el.getAttribute("data-ad-width") || "300";
        const h = el.getAttribute("data-ad-height") || "250";
        const label = el.getAttribute("data-ad-label") || "Ad";
        el.innerHTML =
          '<span class="ad-slot__ph">' +
          label +
          "<br>" +
          w +
          "×" +
          h +
          "</span>";
        el.dataset.adPlaceholderDone = "1";
      }
      el.hidden = false;
    });
    document.documentElement.classList.add("ads-test-mode");
  }

  function loadRealAds() {
    if (!ADSENSE_CLIENT || ADSENSE_CLIENT.indexOf("ca-pub-") !== 0) {
      showPlaceholders();
      return;
    }

    // Inject AdSense library once
    if (!window.__adsbygoogleLoaded) {
      const s = document.createElement("script");
      s.async = true;
      s.crossOrigin = "anonymous";
      s.src =
        "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
        encodeURIComponent(ADSENSE_CLIENT);
      s.onerror = () => showPlaceholders();
      document.head.appendChild(s);
      window.__adsbygoogleLoaded = true;
    }

    slots().forEach((el) => {
      const slot = el.getAttribute("data-ad-slot-id") || "";
      if (!slot) {
        showPlaceholders();
        return;
      }
      el.classList.add("ad-slot");
      el.classList.remove("ad-slot--placeholder");
      el.innerHTML = "";
      const ins = document.createElement("ins");
      ins.className = "adsbygoogle";
      ins.style.display = "block";
      ins.dataset.adClient = ADSENSE_CLIENT;
      ins.dataset.adSlot = slot;
      ins.dataset.adFormat = el.getAttribute("data-ad-format") || "auto";
      ins.dataset.fullWidthResponsive =
        el.getAttribute("data-ad-responsive") || "true";
      el.appendChild(ins);
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (e) {
        /* ad blocker or not yet approved — leave slot empty */
      }
      el.hidden = false;
    });
    document.documentElement.classList.add("ads-live-mode");
  }

  function init() {
    // Only run on pages that declare ad slots
    if (!document.querySelector("[data-ad-slot]")) return;
    if (ADSENSE_CLIENT) loadRealAds();
    else showPlaceholders();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Re-check if markup is injected later
  window.TFCAds = { reload: init, mode: () => (ADSENSE_CLIENT ? "live" : "test") };
})();
