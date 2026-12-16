// reviews carousel + destinations carousel (index.html only)
(function () {
    const G = '<svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

    //  Reviews carousel 
    const colors = ["#A66B45", "#5B7F6B", "#6B5B95", "#B5651D", "#3F6C8C", "#8C4A5E", "#4F7942", "#7A5C3E"];
    const vp = document.querySelector(".tm-viewport");
    const track = document.getElementById("tm-track");
    const dots = document.getElementById("tm-dots");

    const esc = v => String(v).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
    const timeAgo = iso => {
        const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
        if (!(days >= 0)) return "";
        if (days < 1) return "today";
        if (days < 30) return days + (days === 1 ? " day ago" : " days ago");
        const months = Math.floor(days / 30);
        if (months < 12) return months + (months === 1 ? " month ago" : " months ago");
        const years = Math.floor(months / 12);
        return years + (years === 1 ? " year ago" : " years ago");
    };

    const loadReviews = async () => {
        if (!vp) return;
        let reviews = [];
        try {
            const res = await fetch("/api/feedback?limit=8");
            const body = await res.json();
            if (!res.ok || !Array.isArray(body.data)) throw new Error();
            reviews = body.data;
        } catch {
            reviews = [];
        }
        if (!reviews.length) {
            document.getElementById("testimonials").style.display = "none";
            return;
        }

        track.innerHTML = reviews.map(({ name: n, category: c, rating: r, createdAt, message: x }, i) =>
            `<article class="tm-card"><div class="tm-top"><span class="tm-avatar" style="background:${colors[i % colors.length]}">${esc(n.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase())}</span><div class="tm-info"><h3>${esc(n)}</h3><p class="tm-meta">Food Explorer <b>${esc(c)} feedback</b></p><p class="tm-stars">${"★".repeat(r)}${"☆".repeat(5 - r)}<small>${timeAgo(createdAt)}</small></p></div><span class="tm-g">${G}</span></div><p class="tm-text">${esc(x)}</p></article>`
        ).join("");

        let page = 0, pages = 1;

        const go = p => {
            page = (p + pages) % pages;
            track.style.transform = `translateX(-${page * (vp.clientWidth + 38)}px)`;
            dots.querySelectorAll(".tm-dot").forEach((d, i) => (d.classList.toggle("on", i === page), d.setAttribute("aria-current", i === page ? "true" : "false")));
        };

        const layout = () => {
            const per = window.innerWidth <= 800 ? 1 : 2;
            pages = Math.ceil(reviews.length / per);
            track.style.setProperty("--per", per);
            dots.innerHTML = '<button class="tm-dot" type="button"></button>'.repeat(pages);
            dots.querySelectorAll(".tm-dot").forEach((d, i) => {
                d.setAttribute("aria-label", "Go to slide " + (i + 1));
                d.onclick = () => go(i);
            });
            go(Math.min(page, pages - 1));
        };

        document.getElementById("tm-prev").onclick = () => go(page - 1);
        document.getElementById("tm-next").onclick = () => go(page + 1);
        window.addEventListener("resize", layout);
        layout();
    };

    loadReviews();

    // Destinations carousel 
    // Which cuisines appear comes from the API; this map only holds their Figma artwork and titles.
    const ART = {
        asian: ["Asian Flavors", "images/Asian.jpeg"],
        italian: ["Italian Cuisine", "images/Italian.jpeg"],
        mexican: ["Mexican Street Food", "images/Mexican.jpeg"],
        egyptian: ["Egyptian Classics", "images/Egyptian.jpeg"]
    };
    const stage = document.getElementById("dest-stage");

    async function initDestinations(dests) {
        const nameEl = document.getElementById("dest-name");
        const marker = document.getElementById("dest-marker");
        const n = dests.length;
        let cur = 0, timer;

        const slides = dests.map(([key, label, src], i) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "dest-slide";
            b.setAttribute("aria-label", label);
            const img = document.createElement("img");
            img.src = src;
            img.alt = label;
            b.appendChild(img);
            // side slide -> bring it to the center, center slide -> open Explore for this cuisine
            b.onclick = () => i === cur ? (location.href = `explore.html?cuisine=${encodeURIComponent(key)}`) : show(i);
            stage.appendChild(b);
            return b;
        });

        function show(i) {
            cur = (i + n) % n;
            slides.forEach((s, j) => {
                const d = (j - cur + n) % n;
                s.dataset.pos = d < 2 ? d : d === n - 1 ? -1 : 2;
            });
            nameEl.textContent = dests[cur][1];
            marker.style.left = (40 + cur * Math.min(70, 210 / Math.max(n - 1, 1))) + "px";
        }

        const start = () => { clearInterval(timer); if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) timer = setInterval(() => show(cur + 1), 5000); };
        const stop = () => clearInterval(timer);
        stage.addEventListener("mouseenter", stop);
        stage.addEventListener("mouseleave", start);
        stage.addEventListener("focusin", stop);
        stage.addEventListener("focusout", start);

        show(0);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) start();
    }

    async function loadDestinations() {
        const nameEl = document.getElementById("dest-name");
        nameEl.textContent = "Loading…";
        try {
            const res = await fetch("/api/dishes/filters");
            const body = await res.json();
            if (!res.ok || !body.success) throw new Error();
            const order = Object.keys(ART);
            const rank = key => order.includes(key) ? order.indexOf(key) : order.length;
            const dests = body.data.cuisines
                .sort((a, b) => rank(a) - rank(b))
                .map(key => ART[key]
                    ? [key, ...ART[key]]
                    : [key, key.replace(/\b\w/g, c => c.toUpperCase()), "hero-food.jpg"]);
            if (!dests.length) { nameEl.textContent = "No destinations yet"; return; }
            initDestinations(dests);
        } catch {
            nameEl.textContent = "Could not load destinations";
        }
    }

    if (stage) loadDestinations();
})();
