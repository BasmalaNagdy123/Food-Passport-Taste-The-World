(function () {
    const form = document.getElementById("fb-form");
    const notice = document.getElementById("fb-notice");
    const list = document.getElementById("fb-list");
    const submitBtn = document.getElementById("fb-submit");
    const counter = document.getElementById("fb-counter");
    const messageInput = document.getElementById("fb-message");
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (!form || !list) return;

    function showNotice(text, type) {
        notice.textContent = text;
        notice.className = "fb-notice" + (type ? " " + type : "");
        notice.hidden = !text;
    }

    function setFieldError(field, text) {
        const error = form.querySelector(`[data-for="${field}"]`);
        const input = form.elements[field];
        if (error) error.textContent = text || "";
        if (input) input.closest(".fb-field").classList.toggle("invalid", Boolean(text));
    }

    function clearErrors() {
        ["name", "email", "category", "rating", "message"].forEach(field => setFieldError(field, ""));
    }

    function readForm() {
        return {
            name: form.elements.name.value.trim(),
            email: form.elements.email.value.trim(),
            category: form.elements.category.value,
            rating: Number(form.elements.rating.value),
            message: form.elements.message.value.trim()
        };
    }

    function validate(data) {
        const errors = {};
        if (data.name.length < 2) errors.name = "Please enter your name (at least 2 characters).";
        if (!EMAIL_RE.test(data.email)) errors.email = "Please enter a valid email address.";
        if (!form.elements.rating.value) errors.rating = "Please choose a rating.";
        if (data.message.length < 5) errors.message = "Please write at least 5 characters.";
        if (data.message.length > 500) errors.message = "Message must be at most 500 characters.";
        return errors;
    }

    function formatDate(iso) {
        const d = new Date(iso);
        return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    }

    function createItem(item) {
        const article = document.createElement("article");
        article.className = "fb-item";

        const top = document.createElement("div");
        top.className = "fb-item-top";
        const name = document.createElement("span");
        name.className = "fb-item-name";
        name.textContent = item.name;
        const stars = document.createElement("span");
        stars.className = "fb-item-stars";
        stars.setAttribute("aria-label", `${item.rating} out of 5`);
        stars.textContent = "★".repeat(item.rating) + "☆".repeat(5 - item.rating);
        top.append(name, stars);

        const meta = document.createElement("p");
        meta.className = "fb-item-meta";
        meta.textContent = [item.category, formatDate(item.createdAt)].filter(Boolean).join(" · ");

        const text = document.createElement("p");
        text.className = "fb-item-text";
        text.textContent = item.message;

        article.append(top, meta, text);
        return article;
    }

    function renderList(items) {
        if (!items.length) {
            const empty = document.createElement("p");
            empty.className = "fb-empty";
            empty.textContent = "No feedback yet. Be the first to share your thoughts.";
            list.replaceChildren(empty);
            return;
        }
        list.replaceChildren(...items.map(createItem));
    }

    async function loadList() {
        try {
            const response = await fetch("/api/feedback?limit=20");
            const result = await response.json();
            if (!response.ok || !result.success || !Array.isArray(result.data)) throw new Error();
            renderList(result.data);
        } catch {
            const error = document.createElement("p");
            error.className = "fb-empty";
            error.textContent = "Could not load feedback. Please refresh the page.";
            list.replaceChildren(error);
        }
    }

    async function submit(event) {
        event.preventDefault();
        showNotice("");
        clearErrors();

        const data = readForm();
        const errors = validate(data);
        const fields = Object.keys(errors);
        if (fields.length) {
            fields.forEach(field => setFieldError(field, errors[field]));
            form.elements[fields[0]].focus();
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
        try {
            const response = await fetch("/api/feedback", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data)
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) {
                throw new Error(result.message || "Could not send your feedback. Please try again.");
            }
            form.elements.rating.value = "";
            form.elements.category.value = "General";
            messageInput.value = "";
            counter.textContent = "0 / 500";
            showNotice("Thank you! Your feedback was sent.", "success");
            await loadList();
        } catch (error) {
            showNotice(error.message);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = "Send Feedback";
        }
    }

    async function prefillUser() {
        try {
            await Accounts.ready;
            const user = Accounts.getCurrentUser();
            if (!user) return;
            if (!form.elements.name.value) form.elements.name.value = user.name;
            if (!form.elements.email.value) form.elements.email.value = user.email;
        } catch {
            return;
        }
    }

    messageInput.addEventListener("input", () => {
        counter.textContent = `${messageInput.value.length} / 500`;
    });
    form.addEventListener("submit", submit);

    prefillUser();
    loadList();
})();
