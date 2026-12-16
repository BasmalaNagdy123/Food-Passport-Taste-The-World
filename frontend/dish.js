(async function () {
    const CUISINE_NAMES = {
        asian: "Asian Flavors",
        italian: "Italian Cuisine",
        mexican: "Mexican Street Food",
        egyptian: "Egyptian Classics"
    };

    const root = document.getElementById("dish-root");
    const toast = document.getElementById("dd-toast");
    const id = new URLSearchParams(window.location.search).get("id");
    if (!root) return;

    root.innerHTML = '<p role="status">Loading dish details...</p>';
    let dish;
    try {
        if (!id || !/^[a-fA-F0-9]{24}$/.test(id)) {
            throw new Error("Invalid Dish ID");
        }
        const response = await fetch(`/api/dishes/${encodeURIComponent(id)}`);
        const result = await response.json();
        if (!response.ok || !result.success || !result.data) {
            throw new Error(response.status === 404 ? "Dish Not Found" : "Unable to load dish");
        }
        dish = result.data;
    } catch (error) {
        document.title = "Dish unavailable - Passport";
        root.innerHTML = `<div class="dd-missing">
            <h1>${esc(error.message)}</h1>
            <p>Unable to display this dish.</p>
            <a href="explore.html">Back to Explore</a>
        </div>`;
        return;
    }

    function esc(s) {
        return String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
    }

    function formatDate(iso) {
        const d = new Date(iso);
        return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    }

    let toastTimer;
    function showToast(text) {
        toast.textContent = text;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
    }

    document.title = `${dish.name} - Passport`;
    const cuisineName = CUISINE_NAMES[dish.cuisine] || dish.cuisine;
    const dishUrl = `dish.html?id=${encodeURIComponent(dish._id)}`;

    let related = [];
    try {
        const params = new URLSearchParams({ cuisine: dish.cuisine, exclude: id, limit: "3" });
        const response = await fetch(`/api/dishes?${params}`);
        const result = await response.json();
        if (response.ok && result.success && Array.isArray(result.data)) {
            related = result.data;
        }
    } catch (error) {
        console.error("Failed to load related dishes:", error);
    }
    const relatedHtml = related.length ? `
        <section class="dd-more" aria-labelledby="dd-more-title">
            <div class="dd-more-head">
                <h2 id="dd-more-title">More from ${esc(cuisineName)}</h2>
                <a href="explore.html?cuisine=${encodeURIComponent(dish.cuisine)}">See all</a>
            </div>
            <div class="dish-grid">
                ${related.map(d => `
                <a class="dish-card" href="dish.html?id=${encodeURIComponent(d._id)}">
                    <div class="dish-img">
                        <img src="${esc(d.image)}" alt="${esc(d.name)}" loading="lazy">
                        <span class="dish-badge">${esc(d.country)}</span>
                    </div>
                    <div class="dish-body">
                        <span class="dish-cuisine">${esc(CUISINE_NAMES[d.cuisine] || d.cuisine)}</span>
                        <h3>${esc(d.name)}</h3>
                        <p>${esc(d.description)}</p>
                        <span class="dish-cta">View Dish →</span>
                    </div>
                </a>`).join("")}
            </div>
        </section>` : "";

    const extraDetails = [
        ["Category", dish.category], ["Spice level", dish.spiceLevel],
        ["Difficulty", dish.difficulty],
        ["Prep time", typeof dish.prepTime === "number" ? `${dish.prepTime} min` : null],
        ["Rating", typeof dish.rating === "number" ? `${dish.rating}/5` : null],
        ["Vegetarian", typeof dish.vegetarian === "boolean" ? (dish.vegetarian ? "Yes" : "No") : null]
    ].filter(([, value]) => value !== undefined && value !== null && value !== "");

    root.innerHTML = `
        <nav class="dd-crumbs" aria-label="Breadcrumb">
            <a href="index.html">Home</a><span aria-hidden="true">/</span>
            <a href="explore.html">Explore</a><span aria-hidden="true">/</span>
            <span aria-current="page">${esc(dish.name)}</span>
        </nav>

        <section class="dd-top">
            <div class="dd-photo">
                <img src="${esc(dish.image)}" alt="${esc(dish.name)}">
                <span class="dish-badge">${esc(dish.country)}</span>
            </div>

            <div class="dd-info">
                <span class="dd-cuisine">${esc(cuisineName)}</span>
                <h1>${esc(dish.name)}</h1>
                <div class="dd-meta">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>
                    <span>Country: ${esc(dish.country)}</span>
                </div>
                <p class="dd-desc">${esc(dish.description)}</p>
                ${extraDetails.length ? `<dl class="dd-extra">${extraDetails.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>` : ""}

                <h2>Ingredients</h2>
                <ul class="dd-ingredients">
                    ${Array.isArray(dish.ingredients) && dish.ingredients.length ? dish.ingredients.map(i => `<li>${esc(i)}</li>`).join("") : "<li>No ingredients available</li>"}
                </ul>

                <div class="dd-stamp" id="dd-stamp">
                    <div class="dd-stamp-art" aria-hidden="true">
                        <span>Passport<b>${esc(dish.country)}</b></span>
                    </div>
                    <div class="dd-stamp-text">
                        <h2>Collect Your Stamp</h2>
                        <p id="dd-stamp-msg" role="status" aria-live="polite">Checking stamp status...</p>
                        <form id="dd-stamp-form" class="dd-stamp-form" novalidate>
                            <fieldset id="dd-stamp-fields" disabled>
                                <fieldset class="dd-rating">
                                    <legend>Your rating (required)</legend>
                                    <div class="dd-stars">
                                        ${[1, 2, 3, 4, 5].map(n => `<label class="dd-star"><input type="radio" name="rating" value="${n}" required aria-label="${n} out of 5 stars"><span aria-hidden="true">★</span></label>`).join("")}
                                    </div>
                                </fieldset>
                                <label for="dd-notes">Your notes (optional)</label>
                                <textarea id="dd-notes" name="notes" maxlength="500" rows="3" placeholder="Tell us about your experience..."></textarea>
                                <small id="dd-notes-count">0 / 500</small>
                                <label class="dd-again"><input type="checkbox" name="wouldTryAgain" checked> I would try it again</label>
                            </fieldset>
                            <p id="dd-form-error" class="dd-form-error" role="alert" hidden></p>
                            <button type="submit" class="dd-stamp-btn" id="dd-stamp-btn" disabled>Collect Stamp</button>
                        </form>
                        <a class="dd-stamp-btn" id="dd-login-link" href="login.html?next=${encodeURIComponent(dishUrl)}" hidden>Login to Collect Stamp</a>
                        <button type="button" class="dd-stamp-btn" id="dd-retry" hidden>Retry</button>
                    </div>
                </div>
            </div>
        </section>
        ${relatedHtml}`;

    const stampBox = document.getElementById("dd-stamp");
    const stampMsg = document.getElementById("dd-stamp-msg");
    const form = document.getElementById("dd-stamp-form");
    const fields = document.getElementById("dd-stamp-fields");
    const stampBtn = document.getElementById("dd-stamp-btn");
    const loginLink = document.getElementById("dd-login-link");
    const retryBtn = document.getElementById("dd-retry");
    const errorEl = document.getElementById("dd-form-error");
    const notes = document.getElementById("dd-notes");
    const counter = document.getElementById("dd-notes-count");
    const stars = [...form.querySelectorAll('input[name="rating"]')];
    let busy = false;
    let collected = false;
    let verified = false;

    function setError(message = "") {
        errorEl.textContent = message;
        errorEl.hidden = !message;
    }

    function setEnabled(enabled) {
        fields.disabled = !enabled;
        stampBtn.disabled = !enabled;
    }

    function showLogin(message = "Log in to collect this dish's stamp.") {
        verified = false;
        setEnabled(false);
        stampMsg.textContent = message;
        loginLink.hidden = false;
        retryBtn.hidden = true;
        stampBtn.hidden = true;
    }

    function showCollected(stamp, justCollected = false) {
        collected = true;
        setEnabled(false);
        setError();
        form.hidden = true;
        loginLink.hidden = true;
        retryBtn.hidden = true;
        stampBox.classList.add("collected");
        if (justCollected) stampBox.classList.add("just-collected");
        const when = stamp?.date ? formatDate(stamp.date) : "";
        stampMsg.textContent = `Stamp Collected ✓${when ? " — " + when : ""}${stamp?.rating ? " | Rating: " + stamp.rating + "/5" : ""}`;
    }

    async function stampRequest(path, options = {}) {
        const response = await fetch(path, { credentials: "same-origin", ...options });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) {
            const error = new Error(result.message || "Unable to complete the stamp request.");
            error.status = response.status;
            throw error;
        }
        return result.data;
    }

    async function loadStampState() {
        verified = false;
        setEnabled(false);
        setError();
        stampBtn.hidden = false;
        loginLink.hidden = true;
        retryBtn.hidden = true;
        stampMsg.textContent = "Checking stamp status...";
        try {
            const user = await Accounts.refresh();
            if (!user) {
                showLogin();
                return;
            }
            const stamps = await stampRequest(`/api/stamps/me?dishId=${encodeURIComponent(dish._id)}`);
            if (!Array.isArray(stamps)) throw new Error("Invalid stamp response.");
            if (stamps.length) {
                showCollected(stamps[0]);
                return;
            }
            collected = false;
            verified = true;
            stampMsg.textContent = `Tried ${dish.name}? Rate it and collect its stamp.`;
            setEnabled(true);
        } catch (error) {
            if (error.status === 401) {
                showLogin("Your session is unavailable. Please log in to collect a stamp.");
            } else {
                stampMsg.textContent = "Could not check your stamp status.";
                setError(error.message);
                retryBtn.hidden = false;
            }
        }
    }

    notes.addEventListener("input", () => {
        counter.textContent = `${notes.value.length} / 500`;
    });
    stars.forEach(input => input.addEventListener("change", () => {
        const value = Number(input.value);
        stars.forEach(star => star.parentElement.classList.toggle("selected", Number(star.value) <= value));
        setError();
    }));
    retryBtn.addEventListener("click", loadStampState);

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (busy || collected || !verified) return;
        setError();
        const rating = Number(form.querySelector('input[name="rating"]:checked')?.value);
        const noteText = notes.value.trim();
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            setError("Please select a rating from 1 to 5 stars.");
            stars[0].focus();
            return;
        }
        if (noteText.length > 500) {
            setError("Notes must be at most 500 characters.");
            notes.focus();
            return;
        }
        const payload = {
            dishId: dish._id,
            rating,
            notes: noteText,
            wouldTryAgain: form.querySelector('[name="wouldTryAgain"]').checked
        };
        busy = true;
        setEnabled(false);
        stampBtn.textContent = "Collecting...";
        try {
            const stamp = await stampRequest("/api/stamps", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            showCollected(stamp, true);
            showToast(`New stamp! ${dish.country} added to your passport.`);
        } catch (error) {
            if (error.status === 409) {
                showCollected(null);
                showToast("You already collected this stamp.");
            } else if (error.status === 401) {
                showLogin("Please log in again to collect this stamp.");
            } else if (error.status === 404) {
                verified = false;
                stampMsg.textContent = "This dish is no longer available.";
                setError(error.message);
            } else {
                setError(error.message || "Could not save your stamp. Please try again.");
            }
        } finally {
            busy = false;
            stampBtn.textContent = "Collect Stamp";
            if (verified && !collected) setEnabled(true);
        }
    });

    await loadStampState();
})();
