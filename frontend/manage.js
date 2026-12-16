(function () {
    const API_BASE =
        window.API_BASE ||
        (window.location.protocol === "file:" ||
        ["5500", "5501"].includes(window.location.port)
            ? "http://localhost:3000"
            : "");

    const form = document.getElementById("dish-form");
    const dishesList = document.getElementById("dishes-list");
    const message = document.getElementById("manage-message");
    const loading = document.getElementById("manage-loading");
    const empty = document.getElementById("manage-empty");
    const errorState = document.getElementById("manage-error");

    const formTitle = document.getElementById("form-title");
    const saveButton = document.getElementById("save-dish-btn");
    const cancelButton = document.getElementById("cancel-edit-btn");
    const retryButton = document.getElementById("retry-load-btn");

    let dishes = [];
    let editingId = null;

    function value(id) {
        return document.getElementById(id).value.trim();
    }

    function showMessage(text, type) {
        message.textContent = text;
        message.className = "manage-message " + type;
        message.hidden = false;

        window.scrollTo({
            top: message.offsetTop - 100,
            behavior: "smooth"
        });
    }

    function hideMessage() {
        message.hidden = true;
        message.textContent = "";
    }

    async function apiRequest(path, method = "GET", body = null) {
        const options = {
            method,
            headers: {
                "Accept": "application/json"
            },
            credentials: "same-origin"
        };

        if (body !== null) {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(body);
        }

        const response = await fetch(API_BASE + path, options);

        let result = {};

        try {
            result = await response.json();
        } catch {
            result = {};
        }

        if (!response.ok || result.success === false) {
            if (response.status === 401) {
                throw new Error("Please log in to perform this action.");
            }

            if (response.status === 403) {
                throw new Error("You do not have permission to manage dishes.");
            }

            throw new Error(result.message || "Something went wrong.");
        }

        return result;
    }

    function getDishesArray(result) {
        if (Array.isArray(result.data)) return result.data;
        if (Array.isArray(result.data?.dishes)) return result.data.dishes;
        if (Array.isArray(result.dishes)) return result.dishes;

        return [];
    }

    function escapeHTML(text) {
        return String(text ?? "").replace(/[&<>"']/g, function (char) {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[char];
        });
    }

    function showLoading() {
        loading.hidden = false;
        empty.hidden = true;
        errorState.hidden = true;
        dishesList.hidden = true;
    }

    async function loadDishes(keepMessage = false) {
        showLoading();

        if (!keepMessage) {
            hideMessage();
        }

        try {
            const result = await apiRequest("/api/dishes");
            dishes = getDishesArray(result);

            loading.hidden = true;
            errorState.hidden = true;

            renderDishes();

        } catch (error) {
            loading.hidden = true;
            dishesList.hidden = true;
            empty.hidden = true;
            errorState.hidden = false;

            showMessage(error.message, "error");
        }
    }

    function renderDishes() {
        dishesList.innerHTML = "";

        if (dishes.length === 0) {
            dishesList.hidden = true;
            empty.hidden = false;
            return;
        }

        empty.hidden = true;
        dishesList.hidden = false;

        dishes.forEach(function (dish) {
            const card = document.createElement("article");
            card.className = "manage-dish-card";

            const imageHTML = dish.image
                ? `<img src="${escapeHTML(dish.image)}"
                    alt="${escapeHTML(dish.name)}"
                    loading="lazy">`
                : `<div class="manage-image-placeholder">No image available</div>`;

            card.innerHTML = `
                ${imageHTML}

                <div class="manage-dish-info">
                    <h3>${escapeHTML(dish.name)}</h3>

                    <p>
                        <strong>Cuisine:</strong>
                        ${escapeHTML(dish.cuisine)}
                    </p>

                    <p>
                        <strong>Country:</strong>
                        ${escapeHTML(dish.country)}
                    </p>

                    <p>
                        ${escapeHTML(dish.description)}
                    </p>

                    <div class="manage-dish-meta">
                        ${dish.category ? `<span>${escapeHTML(dish.category)}</span>` : ""}
                        ${dish.spiceLevel ? `<span>${escapeHTML(dish.spiceLevel)}</span>` : ""}
                        ${dish.difficulty ? `<span>${escapeHTML(dish.difficulty)}</span>` : ""}
                        ${dish.vegetarian ? "<span>Vegetarian</span>" : ""}
                    </div>

                    <div class="manage-dish-actions">
                        <button type="button"
                            class="manage-edit-btn"
                            data-action="edit">
                            Edit
                        </button>

                        <button type="button"
                            class="manage-delete-btn"
                            data-action="delete">
                            Delete
                        </button>
                    </div>
                </div>
            `;

            card.querySelector('[data-action="edit"]').addEventListener(
                "click",
                function () {
                    editDish(dish);
                }
            );

            card.querySelector('[data-action="delete"]').addEventListener(
                "click",
                function () {
                    deleteDish(dish);
                }
            );

            dishesList.appendChild(card);
        });
    }

    function validateForm() {
        const name = value("dish-name");
        const cuisine = value("dish-cuisine");
        const country = value("dish-country");
        const description = value("dish-description");
        const image = value("dish-image");
        const prepTime = value("dish-prep-time");
        const rating = value("dish-rating");

        if (name.length < 2 || name.length > 100) {
            return "Dish name must be between 2 and 100 characters.";
        }

        if (!cuisine || cuisine.length > 50) {
            return "Please enter a valid cuisine (maximum 50 characters).";
        }

        if (!country || country.length > 60) {
            return "Please enter a valid country (maximum 60 characters).";
        }

        if (!description || description.length > 1000) {
            return "Description is required and must be under 1000 characters.";
        }

        if (image.length > 300) {
            return "Image URL must be under 300 characters.";
        }

        if (prepTime && (
            !Number.isInteger(Number(prepTime)) ||
            Number(prepTime) < 1 ||
            Number(prepTime) > 1440
        )) {
            return "Preparation time must be between 1 and 1440 minutes.";
        }

        if (rating && (
            Number(rating) < 0 ||
            Number(rating) > 5
        )) {
            return "Rating must be between 0 and 5.";
        }

        return "";
    }

    function getFormData() {
        const data = {
            name: value("dish-name"),
            cuisine: value("dish-cuisine"),
            country: value("dish-country"),
            description: value("dish-description"),
            vegetarian: document.getElementById("dish-vegetarian").checked,
            ingredients: value("dish-ingredients")
                .split(",")
                .map(item => item.trim())
                .filter(Boolean)
        };

        const category = value("dish-category");
        const image = value("dish-image");
        const prepTime = value("dish-prep-time");
        const spiceLevel = value("dish-spice");
        const difficulty = value("dish-difficulty");
        const rating = value("dish-rating");

        if (category) data.category = category;
        if (image) data.image = image;
        if (prepTime) data.prepTime = Number(prepTime);
        if (spiceLevel) data.spiceLevel = spiceLevel;
        if (difficulty) data.difficulty = difficulty;
        if (rating) data.rating = Number(rating);

        return data;
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        hideMessage();

        const validationError = validateForm();

        if (validationError) {
            showMessage(validationError, "error");
            return;
        }

        const data = getFormData();

        saveButton.disabled = true;
        saveButton.textContent = editingId ? "Updating..." : "Adding...";

        try {
            if (editingId) {
                await apiRequest(
                    "/api/dishes/" + encodeURIComponent(editingId),
                    "PUT",
                    data
                );

                showMessage("Dish updated successfully!", "success");

            } else {
                await apiRequest("/api/dishes", "POST", data);

                showMessage("Dish added successfully!", "success");
            }

            resetForm();
            await loadDishes(true);

        } catch (error) {
            showMessage(error.message, "error");

        } finally {
            saveButton.disabled = false;
            saveButton.textContent = editingId ? "Update Dish" : "Add Dish";
        }
    });

    function editDish(dish) {
        editingId = dish._id;

        document.getElementById("dish-name").value = dish.name || "";
        document.getElementById("dish-cuisine").value = dish.cuisine || "";
        document.getElementById("dish-country").value = dish.country || "";
        document.getElementById("dish-category").value = dish.category || "";
        document.getElementById("dish-image").value = dish.image || "";
        document.getElementById("dish-prep-time").value = dish.prepTime ?? "";
        document.getElementById("dish-spice").value = dish.spiceLevel || "";
        document.getElementById("dish-difficulty").value = dish.difficulty || "";
        document.getElementById("dish-rating").value = dish.rating ?? "";

        document.getElementById("dish-vegetarian").checked =
            Boolean(dish.vegetarian);

        document.getElementById("dish-ingredients").value =
            Array.isArray(dish.ingredients)
                ? dish.ingredients.join(", ")
                : "";

        formTitle.textContent = "Edit Dish";
        saveButton.textContent = "Update Dish";
        cancelButton.hidden = false;

        window.scrollTo({
            top: form.offsetTop - 100,
            behavior: "smooth"
        });
    }

    function resetForm() {
        form.reset();
        editingId = null;

        formTitle.textContent = "Add New Dish";
        saveButton.textContent = "Add Dish";
        cancelButton.hidden = true;
    }

    cancelButton.addEventListener("click", function () {
        resetForm();
        hideMessage();
    });

    async function deleteDish(dish) {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${dish.name}"?`
        );

        if (!confirmed) return;

        try {
            await apiRequest(
                "/api/dishes/" + encodeURIComponent(dish._id),
                "DELETE"
            );

            if (editingId === dish._id) {
                resetForm();
            }

            showMessage("Dish deleted successfully!", "success");
            await loadDishes(true);

        } catch (error) {
            showMessage(error.message, "error");
        }
    }

    retryButton.addEventListener("click", loadDishes);

    loadDishes();

})();
