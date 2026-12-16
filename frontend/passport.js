(function () {
    const RANKS = [
        { min: 0,  name: "Tourist" },
        { min: 25, name: "Explorer" },
        { min: 50, name: "Foodie" },
        { min: 80, name: "World Traveler" }
    ];
    const CUISINE_NAMES = { asian: "Asian", italian: "Italian", mexican: "Mexican", egyptian: "Egyptian" };

    const root = document.getElementById("passport-root");
    const titleEl = document.getElementById("pp-title");

    function esc(s) {
        return String(s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
    }
    function formatDate(iso) {
        const d = new Date(iso);
        return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    }

    async function apiRequest(url, options) {
        const res = await fetch(url, { credentials: "same-origin", ...options });
        const body = await res.json().catch(() => ({}));
        return { ok: res.ok && body.success !== false, status: res.status, data: body.data };
    }

    async function loadPassport() {
        let result = await apiRequest("/api/passport");
        if (result.status === 404) {
            const created = await apiRequest("/api/passport", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: "{}"
            });
            if (!created.ok && created.status !== 409) throw new Error("Could not create your passport.");
            result = await apiRequest("/api/passport");
        }
        if (!result.ok) throw new Error("Could not load your passport.");
        return result.data;
    }

    async function loadList(url) {
        const result = await apiRequest(url);
        if (!result.ok || !Array.isArray(result.data)) throw new Error("Could not load data.");
        return result.data;
    }

    function showMessage(title, text, linkHref, linkText) {
        root.innerHTML = `
            <div class="pp-empty">
                <h2>${esc(title)}</h2>
                <p>${esc(text)}</p>
                <a class="pp-btn" href="${linkHref}">${esc(linkText)}</a>
            </div>`;
    }

    function render(user, passport, dishes, stamps) {
        const dishIds = new Set(dishes.map(d => d._id));
        const stampByDish = new Map();
        stamps.forEach(s => {
            if (dishIds.has(s.dishId)) stampByDish.set(s.dishId, s);
        });

        const countries = [...new Set(dishes.map(d => d.country))];
        const countryDishes = c => dishes.filter(d => d.country === c);
        const collectedIn = c => countryDishes(c).filter(d => stampByDish.has(d._id));
        const discovered = countries.filter(c => collectedIn(c).length > 0);

        const total = dishes.length;
        const got = stampByDish.size;
        const percent = passport.progress;
        const rankName = passport.rank;
        const nextRank = RANKS.find(r => r.min > percent);

        titleEl.textContent = `${user.name.split(" ")[0]}'s Food Passport`;

        const stampHtml = (d, i) => {
            const s = stampByDish.get(d._id);
            const rot = ((i * 7 + parseInt(d._id.slice(-6), 16) * 3) % 21) - 10;
            return `<a class="pp-stamp${s ? "" : " off"}" href="dish.html?id=${encodeURIComponent(d._id)}" title="${esc(d.name)}${s ? "" : " - not collected yet"}">
            <span class="pp-stamp-art" style="--r:${rot}deg"><img src="icons/stamp.svg" alt=""></span>
            <span class="pp-stamp-name">${esc(d.name)}</span>
            <span class="pp-stamp-date">${s ? esc(formatDate(s.date)) : "Not collected"}</span>
        </a>`;
        };

        const countryHtml = c => {
            const all = countryDishes(c);
            const n = collectedIn(c).length;
            const open = n > 0;
            return `<article class="pp-country${open ? "" : " locked"}">
            <div class="pp-country-head">
                <h3>${esc(c)}</h3>
                <span class="pp-tag">${esc(CUISINE_NAMES[all[0].cuisine] || all[0].cuisine)}</span>
            </div>
            <div class="pp-count">${open ? "Discovered" : "Not discovered yet"} · ${n} / ${all.length} stamps</div>
            <div class="pp-bar sm"><i style="width:${n / all.length * 100}%"></i></div>
            <div class="pp-stamps">${all.map(stampHtml).join("")}</div>
        </article>`;
        };

        const emptyHtml = got === 0 ? `
        <div class="pp-empty">
            <h2>Your passport is empty</h2>
            <p>You have no stamps yet. Pick a dish, try it, and collect its stamp to start your journey.</p>
            <a class="pp-btn" href="explore.html">Explore Food</a>
        </div>` : "";

        root.innerHTML = `
        <section class="pp-cover">
            <div class="pp-seal" aria-hidden="true"><img src="icons/globe.svg" alt=""></div>
            <div>
                <h2>${esc(user.name)}</h2>
                <p>Passport No. ${esc(passport.passportNumber)} · Taste The World</p>
                <span class="pp-rank">${esc(rankName)}</span>
            </div>
        </section>

        <section class="pp-stats" aria-label="Passport summary">
            <div class="pp-stat"><b>${got}</b><span>Dishes collected</span></div>
            <div class="pp-stat"><b>${discovered.length} / ${countries.length}</b><span>Countries discovered</span></div>
            <div class="pp-stat"><b>${percent}%</b><span>Passport progress</span></div>
        </section>

        <section class="pp-progress" aria-label="Progress">
            <div class="pp-progress-top">
                <span>${got} of ${total} dishes · ${discovered.length} of ${countries.length} countries</span>
                <span>${nextRank ? "Next rank: " + esc(nextRank.name) + " at " + nextRank.min + "%" : "You reached the top rank!"}</span>
            </div>
            <div class="pp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i id="pp-fill"></i></div>
        </section>

        ${emptyHtml}

        <h2 class="pp-section-title">Countries &amp; Stamps</h2>
        <div class="pp-countries">${countries.map(countryHtml).join("")}</div>`;

        requestAnimationFrame(() => setTimeout(() => {
            const fill = document.getElementById("pp-fill");
            if (fill) fill.style.width = percent + "%";
        }, 50));
    }

    async function init() {
        await Accounts.ready;
        const user = Accounts.getCurrentUser();

        if (!user) {
            document.title = "My Passport - Passport";
            showMessage(
                "Your passport is waiting",
                "Log in to see your stamps, the countries you have discovered and your progress.",
                "login.html",
                "Log in or Sign up"
            );
            return;
        }

        try {
            const [passport, dishes, stamps] = await Promise.all([
                loadPassport(),
                loadList("/api/dishes"),
                loadList("/api/stamps/me")
            ]);
            render(user, passport, dishes, stamps);
        } catch (error) {
            showMessage("Something went wrong", error.message, "passport.html", "Try again");
        }
    }

    init();
})();
