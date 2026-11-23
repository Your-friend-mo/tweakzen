(function () {
  // Theme initialization & toggle
  const html = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");

  function applyTheme(isDark) {
    if (isDark) {
      html.classList.add("dark");
    } else {
      html.classList.remove("dark");
    }
    if (themeToggle) {
      const icon = themeToggle.querySelector("i");
      if (icon) {
        icon.className = isDark
          ? "fa-solid fa-sun text-amber-400 text-base"
          : "fa-solid fa-moon text-slate-700 text-base";
      }
    }
  }

  const savedTheme = localStorage.getItem("tweakzen-theme");
  applyTheme(savedTheme === "dark");

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const nextDark = !html.classList.contains("dark");
      localStorage.setItem("tweakzen-theme", nextDark ? "dark" : "light");
      applyTheme(nextDark);
    });
  }

  // Check for search bar and apps grid
  const appsGrid = document.getElementById("appsGrid");
  const searchInput = document.getElementById("searchInput");
  const searchBtn = document.getElementById("searchBtn");
  const categoryButtons = document.querySelectorAll("#categoryFilter [data-cat]");
  const emptyState = document.getElementById("emptyState");

  if (!appsGrid || !Array.isArray(window.TWEAKZEN_APPS)) return;

  // International Text Normalization (removes accents, trademarks, special symbols)
  function normalizeText(str) {
    if (!str) return "";
    return str
      .toString()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // strip diacritics / accents
      .toLowerCase()
      .replace(/[™®©]/g, "") // strip trademark / copyright symbols
      .replace(/[^a-z0-9\s]/g, " ") // normalize punctuation to spaces
      .replace(/\s+/g, " ")
      .trim();
  }

  // Damerau-Levenshtein distance (handles insertions, deletions, substitutions, and transpositions)
  function damerauLevenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const d = [];
    for (let i = 0; i <= a.length; i++) d[i] = [i];
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(
          d[i - 1][j] + 1,
          d[i][j - 1] + 1,
          d[i - 1][j - 1] + cost
        );
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[a.length][b.length];
  }

  // Rich gaming synonyms, aliases, and keyword associations
  const APP_SYNONYMS = {
    "roblox": ["robux", "roblox", "rbx", "robox", "roblx", "robux generator", "free robux"],
    "fc-mobile-26": ["fifa", "ea fc", "fc mobile", "fifa mobile", "fifa 26", "fc 26", "football", "soccer", "points", "fc points"],
    "efootball": ["pes", "pro evolution soccer", "efootball", "pes mobile", "football", "soccer", "gp", "coins"],
    "dream-league-soccer-2026": ["dls", "dream league soccer", "dls 2026", "dls 26", "soccer", "football", "diamonds"],
    "cod-mobile": ["cod", "call of duty", "codm", "warzone mobile", "shooter", "fps", "cp points", "credits"],
    "delta-executor": ["delta", "executor", "roblox executor", "script executor", "delta mobile", "exploit", "keyless"],
    "blox-fruits-script": ["blox fruits", "blox fruit", "roblox script", "devil fruit", "one piece", "bf script", "scripts"],
    "pokemon-go": ["pokemon", "pokemongo", "pogo", "spoofer", "niantic", "pikachu", "pokecoins", "radar"],
    "monopoly-go": ["monopoly", "mogo", "dice rolls", "scopely", "board game", "dice", "rolls", "money"],
    "pocket-fm": ["pocket fm", "pocketfm", "audiobook", "stories", "audio", "coins", "episodes"],
    "bitlife": ["bit life", "life simulator", "god mode", "candywriter", "bitizen", "perks"],
    "coin-master": ["coin master", "coinmaster", "spins", "moon active", "spin", "coins"],
    "candy-crush": ["candy crush", "candy crush saga", "king", "match 3", "gold bars", "candies"],
    "sims-freeplay": ["sims", "the sims", "freeplay", "ea sims", "simoleons", "vip", "lp"],
    "subway-surfers": ["subway", "subway surfers", "sybo", "endless runner", "keys", "coins"],
    "top-eleven": ["top eleven", "topeleven", "football manager", "nordeus", "tokens"],
    "reelshort": ["reelshort", "reel short", "short drama", "episodes", "coins"],
    "cooking-fever": ["cooking fever", "cooking", "nordcurrent", "restaurant", "gems", "coins"],
    "tiktok": ["tiktok", "tik tok", "douyin", "social", "no ads", "coins"],
    "shadow-fight-3": ["shadow fight", "shadowfight", "nekki", "sf3", "fighting", "gems", "energy"],
    "dragon-city": ["dragon city", "dragoncity", "social point", "dragons", "gems", "breeding"],
    "8-ball-pool": ["8 ball", "8ball", "pool", "billiards", "miniclip", "cash", "coins"],
    "baseball-9": ["baseball 9", "baseball", "baseball9", "gems", "coins"],
    "dragon-mania-legends": ["dragon mania", "dragon mania legends", "gameloft", "gems", "dragons"]
  };

  // High-performance relevance scoring algorithm
  function scoreApp(app, rawQuery) {
    const q = normalizeText(rawQuery);
    if (!q) return 100;

    const qNoSpace = q.replace(/\s+/g, "");
    const qTokens = q.split(" ").filter(Boolean);

    const nameNorm = normalizeText(app.name);
    const nameNoSpace = nameNorm.replace(/\s+/g, "");
    const subNorm = normalizeText(app.subtitle);
    const catNorm = normalizeText(app.category);
    const aliases = (APP_SYNONYMS[app.slug] || []).map(normalizeText);
    const payloads = Array.isArray(app.payloads) ? app.payloads.map(normalizeText) : [];

    const allText = [nameNorm, subNorm, catNorm, ...aliases, ...payloads].join(" ");
    const allNoSpace = allText.replace(/\s+/g, "");
    const words = allText.split(" ").filter(Boolean);

    let bestScore = 0;

    // 1. Exact match on app name
    if (nameNorm === q) return 1000;
    if (nameNoSpace === qNoSpace) return 950;

    // 2. Starts with query (Prefix match: single letters or words)
    if (nameNorm.startsWith(q)) bestScore = Math.max(bestScore, 800 + (10 - Math.min(10, q.length)));
    if (nameNoSpace.startsWith(qNoSpace)) bestScore = Math.max(bestScore, 750);

    // 3. Substring match in name or aliases
    if (nameNorm.includes(q)) bestScore = Math.max(bestScore, 600);
    if (nameNoSpace.includes(qNoSpace)) bestScore = Math.max(bestScore, 580);

    for (const alias of aliases) {
      if (alias === q) bestScore = Math.max(bestScore, 550);
      else if (alias.startsWith(q)) bestScore = Math.max(bestScore, 500);
      else if (alias.includes(q)) bestScore = Math.max(bestScore, 450);
      else if (alias.replace(/\s+/g, "").includes(qNoSpace)) bestScore = Math.max(bestScore, 440);
    }

    // 4. Substring match in subtitle, category, or payloads
    if (subNorm.includes(q)) bestScore = Math.max(bestScore, 400);
    if (catNorm.includes(q)) bestScore = Math.max(bestScore, 350);
    for (const p of payloads) {
      if (p.includes(q)) bestScore = Math.max(bestScore, 320);
    }

    // 5. Acronym match (e.g. 'dls' for 'Dream League Soccer', 'cod' for 'Call of Duty')
    const acronym = words.map((w) => w[0]).join("");
    if (acronym.includes(qNoSpace)) bestScore = Math.max(bestScore, 520);

    // 6. Word-level token matching
    let matchedTokens = 0;
    for (const qt of qTokens) {
      let tokenMatched = false;
      for (const w of words) {
        if (w === qt) {
          tokenMatched = true;
          bestScore = Math.max(bestScore, 300);
          break;
        } else if (w.startsWith(qt)) {
          tokenMatched = true;
          bestScore = Math.max(bestScore, 250);
          break;
        } else if (w.includes(qt)) {
          tokenMatched = true;
          bestScore = Math.max(bestScore, 200);
          break;
        }
      }
      if (tokenMatched) matchedTokens++;
    }
    if (matchedTokens === qTokens.length && qTokens.length > 1) {
      bestScore = Math.max(bestScore, 400 + matchedTokens * 20);
    }

    // 7. Typo / Fuzzy tolerance (Levenshtein distance)
    if (q.length >= 4) {
      const maxDist = q.length <= 5 ? 1 : q.length <= 8 ? 2 : 3;
      for (const w of words) {
        if (w.length >= 3) {
          const dist = damerauLevenshtein(q, w);
          if (dist <= maxDist) {
            bestScore = Math.max(bestScore, 280 - dist * 40);
          }
        }
      }

      // Sliding window fuzzy match against nameNoSpace and all aliases
      const candidateTexts = [nameNoSpace, ...aliases.map((a) => a.replace(/\s+/g, ""))];
      for (const cText of candidateTexts) {
        if (cText.length >= 4) {
          const qLen = qNoSpace.length;
          for (let len = Math.max(4, qLen - 1); len <= Math.min(cText.length, qLen + 2); len++) {
            for (let i = 0; i <= cText.length - len; i++) {
              const win = cText.substring(i, i + len);
              const dist = damerauLevenshtein(qNoSpace, win);
              if (dist <= maxDist) {
                bestScore = Math.max(bestScore, 350 - dist * 40);
              }
            }
          }
        }
      }
    }

    return bestScore;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function createFallbackDataUri(name) {
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || "")
      .join("")
      .toUpperCase();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6366f1"/><stop offset="100%" stop-color="#06b6d4"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="22">${initials}</text></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  let activeCategory = "all";
  let searchQuery = "";
  let debounceTimer = null;

  function renderCards(skipCategoryOverride) {
    const rawQ = searchQuery.trim();
    const isSearching = rawQ.length > 0;

    // Score all apps
    const scoredApps = window.TWEAKZEN_APPS.map((app) => ({
      app,
      score: isSearching ? scoreApp(app, rawQ) : 100
    }));

    let matchingApps = isSearching
      ? scoredApps.filter((item) => item.score > 0).sort((a, b) => b.score - a.score)
      : scoredApps;

    // Check if current category has results
    let filtered = matchingApps.filter((item) => {
      return activeCategory === "all" || item.app.category === activeCategory;
    });

    // Smart Category Fallback: If category filter yields 0 results while other categories match,
    // automatically search across all categories so the user gets their result instantly!
    if (isSearching && filtered.length === 0 && matchingApps.length > 0 && !skipCategoryOverride) {
      activeCategory = "all";
      updateCategoryPills();
      filtered = matchingApps;
    }

    appsGrid.innerHTML = "";

    if (filtered.length === 0) {
      if (emptyState) {
        emptyState.classList.remove("hidden");
        const msg = emptyState.querySelector("p");
        if (msg) {
          msg.innerHTML = isSearching
            ? `No matching games or apps found for "<span class="text-indigo-600 dark:text-indigo-400">${escapeHtml(rawQ)}</span>"`
            : "No matching games or apps found";
        }
        let clearBtn = emptyState.querySelector("#clearSearchBtn");
        if (!clearBtn) {
          clearBtn = document.createElement("button");
          clearBtn.id = "clearSearchBtn";
          clearBtn.type = "button";
          clearBtn.className =
            "mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md transition-all";
          clearBtn.innerHTML = '<i class="fa-solid fa-rotate-left"></i> View All Games &amp; Apps';
          clearBtn.addEventListener("click", () => {
            if (searchInput) searchInput.value = "";
            searchQuery = "";
            activeCategory = "all";
            updateCategoryPills();
            renderCards();
            syncUrl();
          });
          emptyState.appendChild(clearBtn);
        }
      }
      return;
    }

    if (emptyState) emptyState.classList.add("hidden");

    const fragment = document.createDocumentFragment();
    filtered.forEach(({ app }) => {
      const card = document.createElement("a");
      card.href = `${encodeURIComponent(app.slug)}.html`;
      card.dataset.category = app.category;
      card.className =
        "card-hover-effect group flex items-center gap-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-4 shadow-sm";

      const fallbackSrc = createFallbackDataUri(app.name);
      const isNoAccessPage = document.body.dataset.noAccess === "true";
      const actionHtml = isNoAccessPage
        ? `<div class="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
            <i class="fa-solid fa-arrow-right text-xs"></i>
          </div>`
        : `<button
            type="button"
            class="card-dl-btn w-10 h-10 rounded-full bg-indigo-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors"
            aria-label="Download ${app.name}"
          >
            <i class="fa-solid fa-download text-sm"></i>
          </button>`;

      card.innerHTML = `
        <img
          src="${app.icon}"
          alt="${app.name} Official Icon - Verified Mobile Download"
          loading="lazy"
          onerror="this.onerror=null;this.src='${fallbackSrc}'"
          class="w-16 h-16 rounded-2xl object-cover shrink-0 shadow-sm bg-slate-100 dark:bg-slate-800"
        />
        <div class="min-w-0 flex-1">
          <h3 class="text-[15px] font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            ${app.name}
          </h3>
          <p class="text-xs font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
            ${app.subtitle}
          </p>
          <div class="flex items-center gap-1 mt-1.5">
            <div class="flex items-center gap-0.5 text-amber-400 text-[11px]">
              <i class="fa-solid fa-star"></i>
              <i class="fa-solid fa-star"></i>
              <i class="fa-solid fa-star"></i>
              <i class="fa-solid fa-star"></i>
              <i class="fa-solid fa-star"></i>
            </div>
            <span class="text-[11px] font-semibold text-slate-400 dark:text-slate-500 ml-1">${app.rating}</span>
          </div>
        </div>
        ${actionHtml}
      `;

      const dlBtn = card.querySelector(".card-dl-btn");
      if (dlBtn) {
        dlBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (typeof window.openContentLocker === "function") {
            window.openContentLocker(app.name, app.icon, app.subtitle);
          } else {
            window.location.href = `${encodeURIComponent(app.slug)}.html`;
          }
        });
      }

      fragment.appendChild(card);
    });

    appsGrid.appendChild(fragment);
  }

  function updateCategoryPills() {
    categoryButtons.forEach((btn) => {
      const isActive = btn.dataset.cat === activeCategory;
      if (isActive) {
        btn.className =
          "active-cat px-5 py-2 rounded-full text-sm font-bold bg-indigo-600 text-white shadow-sm shadow-indigo-500/30 transition-all";
      } else {
        btn.className =
          "px-5 py-2 rounded-full text-sm font-semibold bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all";
      }
    });
  }

  function syncUrl() {
    try {
      const url = new URL(window.location.href);
      if (searchQuery.trim()) {
        url.searchParams.set("q", searchQuery.trim());
      } else {
        url.searchParams.delete("q");
        url.searchParams.delete("search");
        url.searchParams.delete("s");
      }
      window.history.replaceState({}, "", url.toString());
    } catch (e) {}
  }

  function handleSearchInput() {
    if (!searchInput) return;
    searchQuery = searchInput.value;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      renderCards();
      syncUrl();
    }, 20); // 20ms debounce: instant, silky-smooth response
  }

  categoryButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.cat;
      updateCategoryPills();
      renderCards(true);
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", handleSearchInput);
    searchInput.addEventListener("change", handleSearchInput);
    searchInput.addEventListener("paste", () => setTimeout(handleSearchInput, 10));
    searchInput.addEventListener("search", () => {
      searchQuery = searchInput.value;
      renderCards();
      syncUrl();
    });
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        searchQuery = searchInput.value;
        renderCards();
        syncUrl();
        const appsSection = document.getElementById("apps");
        if (appsSection) {
          appsSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    });
  }

  if (searchBtn) {
    searchBtn.addEventListener("click", () => {
      if (searchInput) searchQuery = searchInput.value;
      renderCards();
      syncUrl();
      const appsSection = document.getElementById("apps");
      if (appsSection) {
        appsSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  // Pre-fill from URL query param if present
  try {
    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get("q") || params.get("search") || params.get("s");
    if (initialQ && searchInput) {
      searchInput.value = initialQ;
      searchQuery = initialQ;
    }
  } catch (e) {}

  updateCategoryPills();
  renderCards();
})();
