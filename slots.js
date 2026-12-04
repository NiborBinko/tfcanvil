/* TFC Anvil — ad slots
 *
 * AdSense client is set; <head> already loads adsbygoogle.js.
 * Slots with data-ad-slot-id="" stay as grey placeholders until you
 * create ad units in AdSense and paste their slot IDs into index.html.
 *
 * After approval:
 *   1. AdSense → Anzeigen → By ad unit → create units
 *   2. Put each unit's slot number in data-ad-slot-id="..." on index.html
 *   3. Push — placeholders for those slots turn into real ads.
 */
(function () {
  "use strict";

  // ===== CONFIG =====
  const ADSENSE_CLIENT = "ca-pub-9952701028906184";

  const slots = () => document.querySelectorAll("[data-ad-slot]");

  function fillPlaceholder(el) {
    el.classList.add("ad-slot", "ad-slot--placeholder");
    if (!el.dataset.adPlaceholderDone) {
      const w = el.getAttribute("data-ad-width") || "300";
      const h = el.getAttribute("data-ad-height") || "250";
      const label = el.getAttribute("data-ad-label") || "Ad";
      el.innerHTML =
        '<span class="ad-slot__ph">' + label + "<br>" + w + "×" + h + "</span>";
      el.dataset.adPlaceholderDone = "1";
    }
    el.hidden = false;
  }

  function showAllPlaceholders() {
    slots().forEach(fillPlaceholder);
    document.documentElement.classList.add("ads-test-mode");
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
    if (!ADSENSE_CLIENT || ADSENSE_CLIENT.indexOf("ca-pub-") !== 0) {
      showAllPlaceholders();
      return;
    }

    ensureAdsenseScript();

    let anyLive = false;
    slots().forEach((el) => {
      const slotId = (el.getAttribute("data-ad-slot-id") || "").trim();
      if (slotId) {
        anyLive = true;
        mountRealAd(el, slotId);
      } else {
        fillPlaceholder(el);
      }
    });

    document.documentElement.classList.add(
      anyLive ? "ads-live-mode" : "ads-test-mode"
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.TFCAds = {
    reload: init,
    mode: () => (ADSENSE_CLIENT ? "live" : "test"),
  };
})();
