/* TFC Anvil — ad slots
 *
 * AdSense client is set; <head> already loads adsbygoogle.js.
 *
 * Behaviour:
 *   - data-ad-slot-id set     → real AdSense unit
 *   - data-ad-slot-id empty   → slot stays HIDDEN (no grey boxes for
 *     AdSense reviewers / visitors before approval)
 *
 * Local grey placeholders (layout testing only) are kept in
 * slots.placeholders.local.js (not deployed). Copy over slots.js to
 * preview boxes, then `git checkout -- slots.js`.
 *
 * After approval:
 *   1. AdSense → Anzeigen → By ad unit → create units
 *   2. Put each unit's slot number in data-ad-slot-id="..." on index.html
 *   3. Push — those slots become real ads.
 */
(function () {
  "use strict";

  // ===== CONFIG =====
  const ADSENSE_CLIENT = "ca-pub-9952701028906184";

  const slots = () => document.querySelectorAll("[data-ad-slot]");

  function hideEmpty(el) {
    el.classList.remove("ad-slot--placeholder");
    el.hidden = true;
    el.innerHTML = "";
    delete el.dataset.adPlaceholderDone;
  }

  function ensureAdsenseScript() {
    if (window.__adsenseHeadPresent) return;
    const existing = document.querySelector(
      'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
    );
    if (existing) {
      window.__adsenseHeadPresent = true;
      return;
    }
    if (window.__adsenseInjected) return;
    const s = document.createElement("script");
    s.async = true;
    s.crossOrigin = "anonymous";
    s.src =
      "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
      encodeURIComponent(ADSENSE_CLIENT);
    document.head.appendChild(s);
    window.__adsenseInjected = true;
  }

  function mountRealAd(el, slotId) {
    el.classList.add("ad-slot");
    el.classList.remove("ad-slot--placeholder");
    el.innerHTML = "";
    const ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    ins.style.display = "block";
    ins.dataset.adClient = ADSENSE_CLIENT;
    ins.dataset.adSlot = slotId;
    ins.dataset.adFormat = el.getAttribute("data-ad-format") || "auto";
    ins.dataset.fullWidthResponsive =
      el.getAttribute("data-ad-responsive") || "true";
    el.appendChild(ins);
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {
      /* blocked or not approved yet */
    }
    el.hidden = false;
  }

  function init() {
    if (!document.querySelector("[data-ad-slot]")) return;

    ensureAdsenseScript();

    let anyLive = false;
    slots().forEach((el) => {
      const slotId = (el.getAttribute("data-ad-slot-id") || "").trim();
      if (slotId) {
        anyLive = true;
        mountRealAd(el, slotId);
      } else {
        hideEmpty(el);
      }
    });

    document.documentElement.classList.toggle("ads-live-mode", anyLive);
    document.documentElement.classList.remove("ads-test-mode");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.TFCAds = {
    reload: init,
    mode: () => (document.documentElement.classList.contains("ads-live-mode") ? "live" : "hidden"),
  };
})();
