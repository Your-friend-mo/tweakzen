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

  // Homepage apps grid, category filter, and live search
  const appsGrid = document.getElementById("appsGrid");
  if (!appsGrid || !Array.isArray(window.TWEAKZEN_APPS)) return;

  const searchInput = document.getElementById("searchInput");
  const searchBtn = document.getElementById("searchBtn");
  const categoryButtons = document.querySelectorAll("#categoryFilter [data-cat]");
  const emptyState = document.getElementById("emptyState");

  let activeCategory = "all";
  let searchQuery = "";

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

  function renderCards() {
    const q = searchQuery.trim().toLowerCase();
    const filtered = window.TWEAKZEN_APPS.filter((app) => {
      const catMatch = activeCategory === "all" || app.category === activeCategory;
      const textMatch =
        !q ||
        app.name.toLowerCase().includes(q) ||
        app.subtitle.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });

    appsGrid.innerHTML = "";

    if (filtered.length === 0) {
      if (emptyState) emptyState.classList.remove("hidden");
      return;
    }

    if (emptyState) emptyState.classList.add("hidden");

    const fragment = document.createDocumentFragment();
    filtered.forEach((app) => {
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

  categoryButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.cat;
      updateCategoryPills();
      renderCards();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderCards();
    });
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        searchQuery = searchInput.value;
        renderCards();
      }
    });
  }

  if (searchBtn) {
    searchBtn.addEventListener("click", () => {
      if (searchInput) searchQuery = searchInput.value;
      renderCards();
      const appsSection = document.getElementById("apps");
      if (appsSection) {
        appsSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  updateCategoryPills();
  renderCards();
})();
