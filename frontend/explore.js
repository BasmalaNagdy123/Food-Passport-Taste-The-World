// Explore page (data comes from the API / MongoDB, no hard-coded dishes).
//
//   GET /api/dishes?search=&cuisine=&country=&category=&spiceLevel=&difficulty=&vegetarian=
//   GET /api/dishes/filters   (used by search-filter.js to fill the dropdowns)
//
// This file: API helper, dish cards, loading / empty / error states, stale-request protection.
// search-filter.js: search box + filter controls, they call Explore.loadDishes(params).

(function () {
    "use strict";

    // Same server serves the pages and the API (http://localhost:3000).
    // If the page is opened with VS Code Live Server (5500/5501) or from a file, call the backend directly.
    // You can also set window.API_BASE before this script to override.
    const API_BASE = (function () {
        if (typeof window.API_BASE === "string") return window.API_BASE;
        const { protocol, port } = window.location;
        if (protocol === "file:" || port === "5500" || port === "5501") return "http://localhost:3000";
        return "";
    })();

    // Titles for the 4 known cuisines. New cuisines from the database still work (see cuisineName).
    const CUISINES = {
        asian:    { name: "Asian Flavors",       tagline: "A fusion of tradition, flavor, and artistry." },
        italian:  { name: "Italian Cuisine",     tagline: "Where timeless recipes meet passion." },
        mexican:  { name: "Mexican Street Food", tagline: "Bold spices and vibrant street culture." },
        egyptian: { name: "Egyptian Classics",   tagline: "Authentic flavors rooted in heritage." }
    };

    const FALLBACK_IMAGE = "hero-food.jpg";
    const SKELETON_COUNT = 6;

    const grid = document.getElementById("dishes-grid");
    const countEl = document.getElementById("ex-count");

    let controller = null;   // AbortController of the request in flight
    let requestId = 0;       // only the newest request is allowed to update the page
    let lastParams = {};

    function esc(value) {
        return String(value ?? "").replace(/[&<>"']/g, ch =>
            ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
    }

    function titleCase(text) {
        return String(text || "").replace(/\b\w/g, c => c.toUpperCase());
    }

    function cuisineName(key) {
        return CUISINES[key] ? CUISINES[key].name : titleCase(key);
    }

    function cuisineTagline(key) {
        return CUISINES[key] ? CUISINES[key].tagline : `Dishes from ${titleCase(key)} cuisine.`;
    }

    /* API */

    async function request(path, params, signal) {
        const query = new URLSearchParams();
        Object.entries(params || {}).forEach(([key, value]) => {
            if (value !== undefined && value !== null && String(value).trim() !== "") query.set(key, String(value).trim());
        });
        const url = `${API_BASE}${path}${query.toString() ? "?" + query : ""}`;

        let res;
        try {
            res = await fetch(url, { signal, headers: { Accept: "application/json" } });
        } catch (err) {
            if (err.name === "AbortError") throw err;
            throw new Error("Can't reach the server. Make sure the backend is running (npm run dev).");
        }

        let body = null;
        try { body = await res.json(); } catch (_) { /* not JSON */ }

        if (!res.ok || !body || body.success === false) {
            throw new Error((body && body.message) || `Request failed (${res.status})`);
        }
        return body;
    }

    /* Rendering */

    function dishCard(d) {
        const image = d.image ? esc(d.image) : FALLBACK_IMAGE;
        const meta = [
            d.prepTime ? `${esc(d.prepTime)} min` : "",
            d.difficulty ? esc(d.difficulty) : "",
            typeof d.rating === "number" ? `★ ${esc(d.rating.toFixed(1))}` : ""
        ].filter(Boolean);

        return `<a class="dish-card" href="dish.html?id=${encodeURIComponent(d._id)}">
        <div class="dish-img">
            <img src="${image}" alt="${esc(d.name)}" loading="lazy">
            <span class="dish-badge">${esc(d.country)}</span>
        </div>
        <div class="dish-body">
            <span class="dish-cuisine">${esc(cuisineName(d.cuisine))}</span>
            <h3>${esc(d.name)}</h3>
            <p>${esc(d.description)}</p>
            ${meta.length ? `<span class="dish-meta">${meta.join(" · ")}</span>` : ""}
            <span class="dish-cta">View Dish →</span>
        </div>
    </a>`;
    }

    function setCount(text) {
        countEl.textContent = text;
    }

    function renderDishes(list) {
        grid.classList.remove("is-loading");
        grid.setAttribute("aria-busy", "false");
        setCount(`${list.length} ${list.length === 1 ? "dish" : "dishes"}`);

        if (!list.length) {
            const hasFilters = Object.values(lastParams).some(v => String(v || "").trim() !== "");
            const what = lastParams.search ? `“${esc(lastParams.search)}”` : "your filters";
            grid.innerHTML = `
            <div class="ex-empty-box" role="status">
                <span class="ex-empty-icon" aria-hidden="true">🍽️</span>
                <h3>No dishes found</h3>
                <p>${hasFilters
                    ? `We couldn't find any dish matching ${what}. Try a different name or change the filters.`
                    : "There are no dishes yet. Please check back soon."}</p>
                ${hasFilters ? '<button type="button" data-action="reset">Reset filters</button>' : ""}
            </div>`;
            return;
        }
        grid.innerHTML = list.map(dishCard).join("");
    }

    function showLoading() {
        grid.setAttribute("aria-busy", "true");
        setCount("Loading…");
        if (grid.querySelector(".dish-card")) {
            // keep the old cards (dimmed) so the page doesn't jump while typing
            grid.classList.add("is-loading");
        } else {
            grid.classList.remove("is-loading");
            grid.innerHTML = Array.from({ length: SKELETON_COUNT }, () => `
            <div class="dish-card dish-skeleton" aria-hidden="true">
                <div class="dish-img"></div>
                <div class="dish-body"><span></span><span></span><span></span></div>
            </div>`).join("");
        }
    }

    function showError(message) {
        grid.classList.remove("is-loading");
        grid.setAttribute("aria-busy", "false");
        setCount("");
        grid.innerHTML = `
        <div class="ex-empty-box ex-error-box" role="alert">
            <span class="ex-empty-icon" aria-hidden="true">⚠️</span>
            <h3>Something went wrong</h3>
            <p>${esc(message)}</p>
            <button type="button" data-action="retry">Try again</button>
        </div>`;
    }

    /**
     * Loads dishes from the API with the given query params and renders them.
     * Calling it again cancels the previous request, so old results never overwrite newer ones.
     * Resolves to the list of dishes, or null if the request was replaced / failed.
     */
    async function loadDishes(params) {
        lastParams = { ...params };
        const myId = ++requestId;
        if (controller) controller.abort();
        controller = new AbortController();
        const signal = controller.signal;

        showLoading();
        try {
            const body = await request("/api/dishes", params, signal);
            if (myId !== requestId) return null;
            renderDishes(body.data || []);
            return body.data || [];
        } catch (err) {
            if (err.name === "AbortError" || myId !== requestId) return null;
            showError(err.message);
            return null;
        }
    }

    // Buttons inside the empty / error boxes
    grid.addEventListener("click", e => {
        const btn = e.target.closest("[data-action]");
        if (!btn) return;
        if (btn.dataset.action === "retry") document.dispatchEvent(new CustomEvent("explore:retry"));
        if (btn.dataset.action === "reset") document.dispatchEvent(new CustomEvent("explore:reset"));
    });

    // Broken or missing images -> fallback picture
    grid.addEventListener("error", e => {
        const img = e.target;
        if (img.tagName === "IMG" && !img.dataset.failed) {
            img.dataset.failed = "1";
            img.src = FALLBACK_IMAGE;
        }
    }, true);

    window.Explore = { API_BASE, CUISINES, cuisineName, cuisineTagline, request, loadDishes, esc };
})();
