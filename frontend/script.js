// Get Theme Elements

const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");

// Load Saved Theme

const savedTheme = localStorage.getItem("theme");

if (savedTheme === "dark") {
    document.body.classList.add("dark-theme");
} else {
    document.body.classList.add("light-theme");
}

// Update Theme Icon

function updateThemeIcon() {

    if (document.body.classList.contains("dark-theme")) {
        themeIcon.textContent = "☀️";
        themeToggle.setAttribute("aria-label", "Switch to light mode");
    } else {
        themeIcon.textContent = "☾";
        themeToggle.setAttribute("aria-label", "Switch to dark mode");
    }

}

// Change Theme

themeToggle.addEventListener("click", function () {

    if (document.body.classList.contains("light-theme")) {

        document.body.classList.remove("light-theme");
        document.body.classList.add("dark-theme");

        localStorage.setItem("theme", "dark");

    } else {

        document.body.classList.remove("dark-theme");
        document.body.classList.add("light-theme");

        localStorage.setItem("theme", "light");

    }

    updateThemeIcon();

});

// Set Icon When Page Loads

updateThemeIcon();


// Landing cards use the same API as Explore.
const landingGrid = document.getElementById("cuisines");
if (landingGrid && landingGrid.classList.contains("cuisine-grid")) {
    const loadDishes = async () => {
        landingGrid.setAttribute("aria-busy", "true");
        const status = document.createElement("p");
        status.className = "dish-load-status";
        status.setAttribute("role", "status");
        status.textContent = "Loading dishes…";
        landingGrid.replaceChildren(status);
        try {
            const response = await fetch("/api/dishes");
            const result = await response.json();
            if (!response.ok || !result.success || !Array.isArray(result.data)) throw new Error();
            const selected = [];
            for (const cuisine of ["asian", "italian", "mexican", "egyptian"]) {
                const dish = result.data.find(d => d.cuisine?.toLowerCase() === cuisine && d._id);
                if (dish) selected.push(dish);
            }
            for (const dish of result.data) {
                if (selected.length >= 4) break;
                if (dish._id && !selected.some(d => d._id === dish._id)) selected.push(dish);
            }
            if (!selected.length) { status.textContent = "No dishes available yet."; return; }
            const cards = selected.map((dish, i) => {
                const card = document.createElement("a");
                card.className = "cuisine-card";
                card.href = "dish.html?id=" + encodeURIComponent(dish._id);
                const img = document.createElement("img");
                img.alt = dish.name;
                img.src = dish.image || "hero-food.jpg";
                img.addEventListener("error", () => { img.src = "hero-food.jpg"; }, {once:true});
                const overlay = document.createElement("span");
                overlay.className = "cuisine-overlay";
                const content = document.createElement("span");
                content.className = "cuisine-card-content";
                for (const [cls, value] of [["cuisine-number", String(i+1).padStart(2,"0")], ["cuisine-name", dish.name], ["cuisine-caption", dish.country]]) {
                    const span = document.createElement("span");
                    span.className = cls;
                    span.textContent = value || "";
                    content.append(span);
                }
                card.append(img, overlay, content);
                return card;
            });
            landingGrid.replaceChildren(...cards);
        } catch {
            status.textContent = "Could not load dishes. ";
            const retry = document.createElement("button");
            retry.type = "button"; retry.textContent = "Retry";
            retry.addEventListener("click", loadDishes);
            status.append(retry);
        } finally { landingGrid.setAttribute("aria-busy", "false"); }
    };
    loadDishes();
}

// FAQ ACCORDION 
const faqItems = document.querySelectorAll(".faq-item");

function closeFaq(item) {
    item.classList.remove("open");
    item.querySelector(".faq-answer").style.maxHeight = null;
    item.querySelector(".faq-question").setAttribute("aria-expanded", "false");
}

function openFaq(item) {
    item.classList.add("open");
    const answer = item.querySelector(".faq-answer");
    answer.style.maxHeight = answer.scrollHeight + "px";
    item.querySelector(".faq-question").setAttribute("aria-expanded", "true");
}

faqItems.forEach(item => {
    item.querySelector(".faq-question").addEventListener("click", () => {
        const wasOpen = item.classList.contains("open");
        faqItems.forEach(closeFaq);
        if (!wasOpen) openFaq(item);
    });
});
