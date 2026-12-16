// Search & Filter for the Explore page.
// Uses window.Explore from explore.js. Everything is done by the backend:
//   GET /api/dishes?search=&cuisine=&country=&category=&spiceLevel=&difficulty=&vegetarian=
//   GET /api/dishes/filters  -> values of the dropdowns (so new / edited / deleted dishes show up automatically)
// All controls work together (AND). The state is kept in the URL, e.g. explore.html?cuisine=egyptian&search=ful

(function () {
    "use strict";

    const { request, loadDishes, cuisineName, cuisineTagline } = window.Explore;

    const input = document.getElementById("sf-input");
    const clearBtn = document.getElementById("sf-clear");
    const resetBtn = document.getElementById("sf-reset");
    const titleEl = document.getElementById("ex-title");
    const subEl = document.getElementById("ex-sub");
    const allLink = document.getElementById("ex-all");

    const DEFAULT_TITLE = "All Dishes";
    const DEFAULT_SUB = "Pick a dish, learn its story, and collect its stamp for your passport.";
    const SEARCH_DELAY = 300; // ms to wait after the last key press

    // key = query-string name used by the API = id suffix of the <select>
    const SELECTS = {};
    ["country", "cuisine", "category", "spiceLevel", "difficulty", "vegetarian"].forEach(key => {
        SELECTS[key] = document.getElementById(`sf-${key}`);
    });
    // options that come from /api/dishes/filters  (response key -> select)
    const OPTION_SOURCES = {
        countries: "country", cuisines: "cuisine", categories: "category",
        spiceLevels: "spiceLevel", difficulties: "difficulty"
    };
    // dropdowns that are hidden while the database has no values for them
    const OPTIONAL = ["category", "spiceLevel", "difficulty"];

    let searchTimer = null;

    /* state <-> controls <-> URL */

    function getState() {
        const state = { search: input.value.trim() };
        Object.keys(SELECTS).forEach(key => { state[key] = SELECTS[key].value; });
        return state;
    }

    function ensureOption(select, value) {
        if (value && ![...select.options].some(o => o.value === value)) {
            select.add(new Option(select.id === "sf-cuisine" ? cuisineName(value) : value, value));
        }
    }

    function setState(state) {
        input.value = state.search || "";
        Object.keys(SELECTS).forEach(key => {
            ensureOption(SELECTS[key], state[key]);
            SELECTS[key].value = state[key] || "";
        });
    }

    function readUrl() {
        const p = new URLSearchParams(window.location.search);
        const state = { search: p.get("search") || "" };
        Object.keys(SELECTS).forEach(key => { state[key] = p.get(key) || ""; });
        if (!["true", "false"].includes(state.vegetarian)) state.vegetarian = "";
        return state;
    }

    function writeUrl(state) {
        const p = new URLSearchParams();
        Object.entries(state).forEach(([k, v]) => { if (v) p.set(k, v); });
        const qs = p.toString();
        history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : ""));
    }

    function hasFilters(state) {
        return Object.values(state).some(Boolean);
    }

    function updateUi(state) {
        clearBtn.hidden = !input.value;
        resetBtn.hidden = !hasFilters(state);
        if (state.cuisine) {
            titleEl.textContent = cuisineName(state.cuisine);
            subEl.textContent = cuisineTagline(state.cuisine);
            document.title = `${cuisineName(state.cuisine)} - Passport`;
        } else {
            titleEl.textContent = DEFAULT_TITLE;
            subEl.textContent = DEFAULT_SUB;
            document.title = "Explore Food - Passport";
        }
        allLink.hidden = !state.cuisine;
    }

    /* search + filter */

    function applyFilters() {
        clearTimeout(searchTimer);
        const state = getState();
        updateUi(state);
        writeUrl(state);
        return loadDishes(state);
    }

    function resetAll() {
        setState({});
        applyFilters();
        input.focus();
    }

    /* dropdown options (API) */

    function fillSelect(select, values, labelFn) {
        const keep = select.value;
        const first = select.options[0]; // the "All ..." option
        select.length = 0;
        select.add(first);
        values.forEach(v => select.add(new Option(labelFn ? labelFn(v) : v, v)));
        // if the selected value was deleted from the database it falls back to "All"
        select.value = values.includes(keep) ? keep : "";
    }

    async function loadOptions() {
        try {
            const [{ data }, hasVeg, hasNonVeg] = await Promise.all([
                request("/api/dishes/filters"),
                request("/api/dishes", { vegetarian: "true", limit: 1 }).then(r => r.count > 0).catch(() => false),
                request("/api/dishes", { vegetarian: "false", limit: 1 }).then(r => r.count > 0).catch(() => false)
            ]);

            Object.entries(OPTION_SOURCES).forEach(([apiKey, key]) => {
                const values = (data[apiKey] || []).filter(Boolean);
                fillSelect(SELECTS[key], values, key === "cuisine" ? cuisineName : null);
                if (OPTIONAL.includes(key)) {
                    document.getElementById(`sf-${key}-field`).hidden = values.length === 0;
                }
            });

            // Diet filter only makes sense if some dishes have the "vegetarian" field filled
            const vegField = document.getElementById("sf-vegetarian-field");
            vegField.hidden = !(hasVeg || hasNonVeg);
            if (vegField.hidden) SELECTS.vegetarian.value = "";
        } catch (err) {
            // Dropdowns stay as they are; the dish list shows its own error message.
            console.warn("Could not load filter options:", err.message);
        }
    }

    /*  events */

    input.addEventListener("input", () => {
        clearBtn.hidden = !input.value;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(applyFilters, SEARCH_DELAY);
    });
    input.addEventListener("keydown", e => {
        if (e.key === "Enter") applyFilters();
        if (e.key === "Escape" && input.value) { input.value = ""; applyFilters(); }
    });
    clearBtn.addEventListener("click", () => { input.value = ""; applyFilters(); input.focus(); });
    Object.values(SELECTS).forEach(select => select.addEventListener("change", applyFilters));
    resetBtn.addEventListener("click", resetAll);

    document.addEventListener("explore:reset", resetAll);
    document.addEventListener("explore:retry", async () => { await loadOptions(); applyFilters(); });

    // Come back to the tab / page after adding, editing or deleting a dish elsewhere -> show fresh data
    async function refresh() {
        await loadOptions();   // a value that no longer exists falls back to "All"
        applyFilters();
    }
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
    window.addEventListener("pageshow", e => { if (e.persisted) refresh(); }); // back button (bfcache)

    /* start */

    (async function init() {
        const initial = readUrl();   // e.g. coming from the home page: explore.html?cuisine=asian
        await loadOptions();
        setState(initial);
        applyFilters();
    })();
})();
