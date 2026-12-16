(function () {
    const tabLogin = document.getElementById("tab-login");
    const tabSignup = document.getElementById("tab-signup");
    const loginForm = document.getElementById("login-form");
    const signupForm = document.getElementById("signup-form");
    const notice = document.getElementById("auth-notice");

    function getNext() {
        const next = new URLSearchParams(window.location.search).get("next");
        return next && /^[\w\-./?=&%]+$/.test(next) && !next.startsWith("//") ? next : "explore.html";
    }

    function showTab(which) {
        const isLogin = which === "login";
        loginForm.hidden = !isLogin;
        signupForm.hidden = isLogin;
        tabLogin.classList.toggle("active", isLogin);
        tabSignup.classList.toggle("active", !isLogin);
        tabLogin.setAttribute("aria-selected", String(isLogin));
        tabSignup.setAttribute("aria-selected", String(!isLogin));
        clearNotice();
    }
    tabLogin.addEventListener("click", () => showTab("login"));
    tabSignup.addEventListener("click", () => showTab("signup"));
    document.querySelectorAll("[data-go]").forEach(b =>
        b.addEventListener("click", () => showTab(b.dataset.go)));
    if (window.location.hash === "#signup") showTab("signup");

    function showNotice(text, type) {
        notice.textContent = text;
        notice.className = "auth-notice" + (type ? " " + type : "");
        notice.hidden = false;
    }
    function clearNotice() { notice.hidden = true; notice.textContent = ""; }

    function setError(prefix, field, message) {
        const input = document.getElementById(`${prefix}-${field}`);
        const err = document.getElementById(`${prefix}-${field}-error`);
        err.textContent = message || "";
        input.closest(".auth-field").classList.toggle("invalid", !!message);
        input.setAttribute("aria-invalid", message ? "true" : "false");
    }
    function clearErrors(prefix, fields) { fields.forEach(f => setError(prefix, f, "")); }

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    function validateName(v) {
        v = v.trim();
        if (!v) return "Please enter your name.";
        if (v.length < 2) return "Name must be at least 2 characters.";
        if (!/^[\p{L}][\p{L}\s.'-]*$/u.test(v)) return "Name can only contain letters and spaces.";
        return "";
    }
    function validateEmail(v) {
        v = v.trim();
        if (!v) return "Please enter your email.";
        if (!EMAIL_RE.test(v)) return "Please enter a valid email, like name@example.com.";
        return "";
    }
    function validateNewPassword(v) {
        if (!v) return "Please enter a password.";
        if (v.length < 6) return "Password must be at least 6 characters.";
        if (!/[A-Za-z\u0600-\u06FF]/.test(v) || !/\d/.test(v)) return "Password must contain at least one letter and one number.";
        return "";
    }

    document.querySelectorAll(".auth-eye").forEach(btn => {
        btn.addEventListener("click", () => {
            const input = document.getElementById(btn.dataset.target);
            const show = input.type === "password";
            input.type = show ? "text" : "password";
            btn.textContent = show ? "Hide" : "Show";
            btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
        });
    });

    [["login", ["email", "password"]], ["signup", ["name", "email", "password"]]].forEach(([prefix, fields]) => {
        fields.forEach(f => document.getElementById(`${prefix}-${f}`)
            .addEventListener("input", () => { setError(prefix, f, ""); clearNotice(); }));
    });

    function goNext() {
        setTimeout(() => { window.location.href = getNext(); }, 900);
    }

    signupForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        const name = document.getElementById("signup-name").value;
        const email = document.getElementById("signup-email").value;
        const password = document.getElementById("signup-password").value;

        const errors = {
            name: validateName(name),
            email: validateEmail(email),
            password: validateNewPassword(password)
        };
        Object.keys(errors).forEach(f => setError("signup", f, errors[f]));
        const firstBad = Object.keys(errors).find(f => errors[f]);
        if (firstBad) { document.getElementById(`signup-${firstBad}`).focus(); return; }

        const submit = signupForm.querySelector("button[type=submit]");
        submit.disabled = true;
        const result = await Accounts.signUp(name, email, password);
        submit.disabled = false;
        if (!result.ok) {
            if (/email/i.test(result.error)) setError("signup", "email", result.error);
            else showNotice(result.error);
            return;
        }
        if (!result.user) { showTab("login"); showNotice("Account created. Please log in.", "success"); return; }
        showNotice(`Welcome to Passport, ${name.trim().split(" ")[0]}! Your account is ready.`, "success");
        goNext();
    });

    loginForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        const email = document.getElementById("login-email").value;
        const password = document.getElementById("login-password").value;

        const errors = {
            email: validateEmail(email),
            password: password ? "" : "Please enter your password."
        };
        Object.keys(errors).forEach(f => setError("login", f, errors[f]));
        const firstBad = Object.keys(errors).find(f => errors[f]);
        if (firstBad) { document.getElementById(`login-${firstBad}`).focus(); return; }

        const submit = loginForm.querySelector("button[type=submit]");
        submit.disabled = true;
        const result = await Accounts.logIn(email, password);
        submit.disabled = false;
        if (!result.ok) { if (["email", "password"].includes(result.field)) setError("login", result.field, result.error); else showNotice(result.error); return; }
        if (!result.user) { showNotice("Login could not be verified. Please try again."); return; }

        const user = Accounts.getCurrentUser();
        showNotice(`Welcome back, ${user.name.split(" ")[0]}!`, "success");
        goNext();
    });

    Accounts.ready.then(current => {
    if (current) {
        showNotice(`You are already logged in as ${current.name}. Use the Logout button at the top to switch accounts.`);
    }

    if (!current && new URLSearchParams(window.location.search).get("next")) {
        showNotice("Please log in (or create an account) to collect stamps.");
    }
    });
})();
