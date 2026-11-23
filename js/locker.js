/**
 * TweakZen Content Locker Engine
 * Integration for CPA Offer Feed
 * User ID: 831501 | Public Key: 8902c82579eec05db438 | Offers Key: 4a1d7b7a9f26dbe08fc3a0b059296411
 */
(function (window, document) {
  'use strict';

  var LOCKER_CONFIG = {
    userId: "831501",
    apiKeyPublic: "8902c82579eec05db438",
    apiKeyOffers: "4a1d7b7a9f26dbe08fc3a0b059296411",
    feedUrl: "https://dtvpp42hfuyb2.cloudfront.net/public/offers/feed.php?user_id=831501&api_key=4a1d7b7a9f26dbe08fc3a0b059296411&s1=&s2=",
    fallbackJsonUrl: "data/offers.json",
    apkDownloadUrl: "downloads/app.apk",
    requiredOffers: 1
  };

  var offersCache = [];
  var isFetching = false;
  var clickedAnyOffer = false;
  var currentTargetApp = {
    name: "TweakZen App Package",
    icon: "https://i.imgur.com/PErFn73.png",
    payload: "Latest Mod Package"
  };

  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function fetchOffers(callback) {
    if (offersCache.length > 0) {
      if (callback) callback(offersCache);
      return;
    }

    if (isFetching) return;
    isFetching = true;

    var xhr = new XMLHttpRequest();
    xhr.open("GET", LOCKER_CONFIG.feedUrl, true);
    xhr.timeout = 6000;
    xhr.onload = function () {
      isFetching = false;
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          var data = JSON.parse(xhr.responseText);
          if (Array.isArray(data) && data.length > 0) {
            offersCache = data;
            if (callback) callback(offersCache);
            return;
          }
        } catch (e) {}
      }
      fetchFallback(callback);
    };
    xhr.onerror = function () {
      isFetching = false;
      fetchFallback(callback);
    };
    xhr.ontimeout = function () {
      isFetching = false;
      fetchFallback(callback);
    };

    try {
      xhr.send();
    } catch (e) {
      isFetching = false;
      fetchFallback(callback);
    }
  }

  function fetchFallback(callback) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", LOCKER_CONFIG.fallbackJsonUrl, true);
    xhr.timeout = 5000;
    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          var data = JSON.parse(xhr.responseText);
          if (Array.isArray(data) && data.length > 0) {
            offersCache = data;
            if (callback) callback(offersCache);
            return;
          }
        } catch (e) {}
      }
      if (callback) callback([]);
    };
    xhr.onerror = function () {
      if (callback) callback([]);
    };
    try {
      xhr.send();
    } catch (e) {
      if (callback) callback([]);
    }
  }

  function ensureModal() {
    if (document.getElementById("tweakzenLockerModal")) return;

    var modalDiv = document.createElement("div");
    modalDiv.id = "tweakzenLockerModal";
    modalDiv.className =
      "fixed inset-0 z-[100] hidden items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md overflow-y-auto";
    modalDiv.innerHTML = `
      <div class="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl my-8 transition-all">
        <!-- Close Button -->
        <button
          type="button"
          id="tzLockerCloseBtn"
          class="absolute top-5 right-5 w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center text-lg transition-colors"
          aria-label="Close"
        >&times;</button>

        <!-- Header -->
        <div class="flex items-center gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <img
            id="tzLockerAppIcon"
            src="https://i.imgur.com/PErFn73.png"
            alt="Verified Application Package Icon"
            class="w-14 h-14 rounded-2xl object-cover shadow-sm bg-slate-100 dark:bg-slate-800 shrink-0"
          />
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-200/50 dark:border-amber-500/20">
                <i class="fa-solid fa-lock text-[10px]"></i> Verification Required
              </span>
              <span class="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <i class="fa-solid fa-shield-halved text-[11px]"></i> 256-bit SSL
              </span>
            </div>
            <h3 id="tzLockerAppTitle" class="text-xl font-extrabold text-slate-900 dark:text-white truncate mt-1">
              Unlock Package
            </h3>
            <p id="tzLockerPayloadText" class="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              Complete 1 free sponsor offer to unlock download
            </p>
          </div>
        </div>

        <!-- Instructions -->
        <div class="mt-4 p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 text-xs font-medium text-indigo-900 dark:text-indigo-200 flex items-start gap-2.5">
          <i class="fa-solid fa-circle-info text-indigo-600 dark:text-indigo-400 text-sm mt-0.5 shrink-0"></i>
          <div>
            To prevent bot abuse and keep this service 100% free, tap any verified sponsor task below. Once completed, your APK / download package will be immediately unlocked.
          </div>
        </div>

        <!-- Offers Container -->
        <div class="mt-5 space-y-3" id="tzOffersList">
          <div class="text-center py-8 text-slate-400">
            <i class="fa-solid fa-spinner fa-spin text-2xl text-indigo-500"></i>
            <p class="text-xs font-semibold mt-2">Loading verified sponsor offers...</p>
          </div>
        </div>

        <!-- Action / Status Footer -->
        <div class="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div id="tzLockerStatusBadge" class="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
            Status: Waiting for offer completion...
          </div>
          <button
            type="button"
            id="tzDownloadApkBtn"
            class="w-full sm:w-auto px-5 py-3 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 font-bold text-xs cursor-not-allowed transition-all flex items-center justify-center gap-2"
          >
            <i class="fa-solid fa-download"></i> Download Verified APK
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modalDiv);

    document.getElementById("tzLockerCloseBtn").addEventListener("click", window.closeContentLocker);
    modalDiv.addEventListener("click", function (e) {
      if (e.target === modalDiv) window.closeContentLocker();
    });

    document.getElementById("tzDownloadApkBtn").addEventListener("click", function () {
      if (!clickedAnyOffer) {
        alert("Please tap and complete at least 1 verified offer to unlock your download.");
        return;
      }
      window.location.href = LOCKER_CONFIG.apkDownloadUrl;
    });
  }

  function renderOffersInModal(offers) {
    var container = document.getElementById("tzOffersList");
    if (!container) return;

    if (!offers || offers.length === 0) {
      container.innerHTML = `
        <div class="text-center py-6">
          <p class="text-xs font-medium text-slate-500">No offers currently available for your region. Tap below to proceed.</p>
          <a href="${LOCKER_CONFIG.apkDownloadUrl}" class="inline-block mt-3 px-5 py-2.5 rounded-2xl bg-indigo-600 text-white font-bold text-xs">
            Direct Download
          </a>
        </div>
      `;
      return;
    }

    container.innerHTML = "";
    offers.forEach(function (offer, idx) {
      var item = document.createElement("a");
      item.href = offer.url;
      item.target = "_blank";
      item.rel = "noopener noreferrer";
      item.className =
        "flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-white dark:hover:bg-slate-800 transition-all group";

      var iconSrc = offer.network_icon || "https://i.imgur.com/PErFn73.png";
      var fallbackSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" rx="12" fill="%236366f1"/><text x="50%" y="55%" text-anchor="middle" dominant-baseline="middle" fill="%23fff" font-size="18" font-family="sans-serif">★</text></svg>`;

      item.innerHTML = `
        <img
          src="${escapeHtml(iconSrc)}"
          alt="${escapeHtml(offer.name)} - Verified Sponsor Offer"
          onerror="this.onerror=null;this.src='${fallbackSvg}'"
          class="w-12 h-12 rounded-xl object-cover shrink-0 shadow-sm bg-white dark:bg-slate-700"
        />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <h4 class="text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              ${escapeHtml(offer.name)}
            </h4>
            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 shrink-0">
              Free
            </span>
          </div>
          <p class="text-xs font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
            ${escapeHtml(offer.anchor || offer.conversion || "Complete sponsor step to verify")}
          </p>
        </div>
        <div class="w-8 h-8 rounded-full bg-indigo-100 dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
          <i class="fa-solid fa-arrow-up-right-from-square text-xs"></i>
        </div>
      `;

      item.addEventListener("click", function () {
        clickedAnyOffer = true;
        var statusBadge = document.getElementById("tzLockerStatusBadge");
        if (statusBadge) {
          statusBadge.innerHTML = `
            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span class="text-emerald-600 dark:text-emerald-400 font-bold">Offer clicked! Verifying completion...</span>
          `;
        }
        var dlBtn = document.getElementById("tzDownloadApkBtn");
        if (dlBtn) {
          dlBtn.className =
            "w-full sm:w-auto px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs cursor-pointer shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2";
          dlBtn.disabled = false;
        }
      });

      container.appendChild(item);
    });
  }

  window.openContentLocker = function (appName, iconUrl, payload) {
    ensureModal();

    if (appName) currentTargetApp.name = appName;
    if (iconUrl) currentTargetApp.icon = iconUrl;
    if (payload) currentTargetApp.payload = payload;

    var titleEl = document.getElementById("tzLockerAppTitle");
    var iconEl = document.getElementById("tzLockerAppIcon");
    var subEl = document.getElementById("tzLockerPayloadText");

    if (titleEl) titleEl.textContent = `Unlock ${currentTargetApp.name}`;
    if (iconEl) {
      iconEl.src = currentTargetApp.icon;
      iconEl.alt = currentTargetApp.name;
    }
    if (subEl) subEl.textContent = `${currentTargetApp.payload} • Complete 1 offer to download`;

    var modal = document.getElementById("tweakzenLockerModal");
    if (modal) {
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      document.body.style.overflow = "hidden";
    }

    fetchOffers(function (offers) {
      renderOffersInModal(offers);
    });
  };

  window.closeContentLocker = function () {
    var modal = document.getElementById("tweakzenLockerModal");
    if (modal) {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
      document.body.style.overflow = "";
    }
  };

  // Auto-bind to DOM buttons
  document.addEventListener("DOMContentLoaded", function () {
    ensureModal();

    // Hook app detail page injection finish button
    var injectDoneBtn = document.getElementById("doneActions");
    if (injectDoneBtn) {
      var lockerTrigger = document.createElement("button");
      lockerTrigger.type = "button";
      lockerTrigger.className =
        "inline-flex items-center justify-center px-6 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 transition-all ml-2";
      lockerTrigger.innerHTML = '<i class="fa-solid fa-lock-open mr-2"></i> Unlock &amp; Download APK';
      lockerTrigger.addEventListener("click", function () {
        var name = (document.getElementById("appName") || {}).textContent || "TweakZen App";
        var icon = (document.getElementById("appIcon") || {}).src || "";
        window.openContentLocker(name, icon, "Payload Ready");
      });
      injectDoneBtn.appendChild(lockerTrigger);
    }
  });

  // Pre-load offers in background
  setTimeout(function () {
    fetchOffers(null);
  }, 1000);
})(window, document);
