(async function () {
    const root = document.getElementById("challenges-root");

    if (!root) return;

    await Accounts.ready;
    const user = Accounts.getCurrentUser();

    if (!user) {
        root.innerHTML = `
            <div class="ch-empty">
                <h2>Start Your Food Journey!</h2>
                <p>Log in to track your challenges and unlock achievements.</p>
                <a href="login.html">Log In</a>
            </div>`;
        return;
    }

    let dishes = [];
    let stamps = [];

    try {
        const [dishesRes, stampsRes] = await Promise.all([
            fetch("/api/dishes"),
            fetch("/api/stamps/me", { credentials: "same-origin" })
        ]);
        const dishesBody = await dishesRes.json();
        const stampsBody = await stampsRes.json();
        if (!dishesRes.ok || !stampsRes.ok || !Array.isArray(dishesBody.data) || !Array.isArray(stampsBody.data)) {
            throw new Error("Request failed");
        }
        dishes = dishesBody.data;
        stamps = stampsBody.data;
    } catch {
        root.innerHTML = `
            <div class="ch-empty">
                <h2>Something went wrong</h2>
                <p>We could not load your challenges. Please try again.</p>
                <a href="challenges.html">Try Again</a>
            </div>`;
        return;
    }

    const validStamps = stamps.filter(stamp =>
        dishes.some(dish => dish._id === stamp.dishId)
    );

    const collectedCount = validStamps.length;
    const totalDishes = dishes.length;

    const collectedDishIds = validStamps.map(stamp => stamp.dishId);

    const discoveredCountries = [
        ...new Set(
            dishes
                .filter(dish => collectedDishIds.includes(dish._id))
                .map(dish => dish.country)
        )
    ];

    const countryCount = discoveredCountries.length;

    // Available challenges
    const challenges = [
        {
            title: "First Taste",
            description: "Collect your first food stamp.",
            target: 1,
            progress: collectedCount,
            icon: "icons/stamp.svg"
        },
        {
            title: "Food Explorer",
            description: "Collect stamps from 5 different dishes.",
            target: 5,
            progress: collectedCount,
            icon: "icons/chefhat.svg"
        },
        {
            title: "Around the World",
            description: "Discover food from 3 different countries.",
            target: 3,
            progress: countryCount,
            icon: "icons/globe.svg"
        },
        {
            title: "Master Collector",
            description: "Collect 10 food stamps.",
            target: 10,
            progress: collectedCount,
            icon: "icons/target.svg"
        }
    ];

    // Available achievements
    const achievements = [
        {
            title: "First Step",
            description: "Collected your first food stamp.",
            unlocked: collectedCount >= 1,
            icon: "icons/medal.svg"
        },
        {
            title: "Food Lover",
            description: "Collected 5 different dishes.",
            unlocked: collectedCount >= 5,
            icon: "icons/chefhat.svg"
        },
        {
            title: "World Traveler",
            description: "Discovered 3 different countries.",
            unlocked: countryCount >= 3,
            icon: "icons/globe.svg"
        },
        {
            title: "Stamp Master",
            description: "Collected 10 food stamps.",
            unlocked: collectedCount >= 10,
            icon: "icons/trophy.svg"
        },
        {
            title: "Passport Complete",
            description: "Collected all available food stamps.",
            unlocked: totalDishes > 0 && collectedCount === totalDishes,
            icon: "icons/gift.svg"
        }
    ];

    // Count unlocked achievements
    const unlockedCount = achievements.filter(
        achievement => achievement.unlocked
    ).length;

    // Display statistics
    const statsHTML = `
        <div class="ch-stats">
            <div class="ch-stat">
                <img src="icons/stamp.svg" alt="">
                <h3>${collectedCount}</h3>
                <p>Dishes Collected</p>
            </div>

            <div class="ch-stat">
                <img src="icons/globe.svg" alt="">
                <h3>${countryCount}</h3>
                <p>Countries Discovered</p>
            </div>

            <div class="ch-stat">
                <img src="icons/trophy.svg" alt="">
                <h3>${unlockedCount}/${achievements.length}</h3>
                <p>Achievements Unlocked</p>
            </div>
        </div>
    `;

    // Display challenges and their progress
    const challengesHTML = `
        <section class="ch-section">
            <h2 class="ch-section-title">Your Challenges</h2>

            <div class="ch-grid">
                ${challenges.map(challenge => {
                    const progress = Math.min(
                        challenge.progress,
                        challenge.target
                    );

                    const percentage = Math.round(
                        (progress / challenge.target) * 100
                    );

                    const completed = progress >= challenge.target;

                    return `
                        <article class="ch-card">
                            <div class="ch-card-top">
                                <div class="ch-icon">
                                    <img src="${challenge.icon}" alt="">
                                </div>
                                <h3>${challenge.title}</h3>
                            </div>

                            <p>${challenge.description}</p>

                            <div class="ch-progress-info">
                                <span>Progress</span>
                                <span>${progress} / ${challenge.target}</span>
                            </div>

                            <div class="ch-progress-bar">
                                <div class="ch-progress-fill"
                                     style="width: ${percentage}%">
                                </div>
                            </div>

                            <span class="ch-status">
                                ${completed ? "Completed" : "In Progress"}
                            </span>
                        </article>
                    `;
                }).join("")}
            </div>
        </section>
    `;

    // Display achievements
    const achievementsHTML = `
        <section class="ch-section">
            <h2 class="ch-section-title">Your Achievements</h2>

            <div class="ch-achievements">
                ${achievements.map(achievement => `
                    <article class="ch-achievement
                        ${achievement.unlocked ? "unlocked" : "locked"}">

                        <img src="${achievement.icon}" alt="">

                        <h3>${achievement.title}</h3>

                        <p>${achievement.description}</p>

                        <span class="ch-achievement-badge">
                            ${achievement.unlocked ? "Unlocked" : "Locked"}
                        </span>
                    </article>
                `).join("")}
            </div>
        </section>
    `;

    // Show all page content
    root.innerHTML = `
        ${statsHTML}
        ${challengesHTML}
        ${achievementsHTML}
    `;

})();
