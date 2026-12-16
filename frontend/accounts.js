const Accounts = (function () {
    let current = null;
    // Never use the old plaintext local account store for authentication.
    try { localStorage.removeItem("passport_users"); localStorage.removeItem("passport_current_user"); localStorage.removeItem("passport_stamps"); } catch {}
    async function request(route, method = "GET", body) {
        try {
            const res = await fetch("/api/auth/" + route, {method, credentials:"same-origin", headers: body ? {"Content-Type":"application/json"} : {}, ...(body ? {body:JSON.stringify(body)} : {})});
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data.success === false) return {ok:false, status:res.status, error: res.status === 404 ? "Authentication service is not available yet." : (data.message || data.error?.message || (typeof data.error === "string" ? data.error : "Authentication request failed.")), field:data.field};
            return {ok:true, data};
        } catch { return {ok:false, error:"Cannot reach the server. Please try again."}; }
    }
    function getCurrentUser() { return current; }
    async function refresh() {
        const result = await request("me");
        const data = result.data;
        const user = data?.data?.user || data?.user || data?.data || data;
        current = result.ok && user?.email ? {name:user.name || user.email, email:user.email, _id:user._id || user.id} : null;
        updateHeader();
        return current;
    }
    async function authenticate(route, body) {
        const result = await request(route, "POST", body);
        if (!result.ok) return result;
        await refresh();
        return {ok:true, user:current};
    }
    const signUp = (name,email,password) => authenticate("signup", {name:name.trim(),email:email.trim().toLowerCase(),password});
    const logIn = (email,password) => authenticate("login", {email:email.trim().toLowerCase(),password});
    async function logOut() {
        const result = await request("logout", "POST");
        if (result.ok || result.status === 401) { current = null; updateHeader(); return {ok:true}; }
        return result;
    }
    function updateHeader() {
        const link = document.querySelector(".ex-login");
        if (!link) return;
        document.getElementById("logout-btn")?.remove();
        link.textContent = current ? current.name.split(" ")[0] : "Login";
        link.href = current ? "passport.html" : "login.html";
        if (!current) return;
        const btn = document.createElement("button");
        btn.type = "button"; btn.id = "logout-btn"; btn.className = "ex-logout"; btn.textContent = "Logout";
        btn.onclick = async () => {
            btn.disabled = true;
            const result = await logOut();
            if (result.ok) location.href = "login.html";
            else { btn.disabled = false; btn.textContent = "Retry logout"; btn.title = result.error; }
        };
        link.after(btn);
    }
    const ready = refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", e => { if (e.persisted) refresh(); });
    return {ready, refresh, signUp, logIn, logOut, getCurrentUser, updateHeader};
})();
