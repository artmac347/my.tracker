// Light / Dark / System theme. Ilagay sa <head> ng index.html.
(function () {
    const KEY = "lockedInTheme";
    const NAMES = { system: "Device default", light: "Light", dark: "Dark" };
    const media = window.matchMedia ? matchMedia("(prefers-color-scheme: light)") : null;
    const saved = () => {
        try { return localStorage.getItem(KEY) || "system"; } catch (e) { return "system"; }
    };

    function apply() {
        const mode = saved();
        const light = mode === "light" || (mode === "system" && media && media.matches);
        document.documentElement.dataset.theme = light ? "light" : "dark";
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.content = light ? "#f2f3f7" : "#09090d";
    }

    // Kulay para sa light theme
    const L = "html[data-theme=light]";
    const rule = (selectors, body) =>
        selectors.split(",").map(s => `${L} ${s.trim()}`).join(",") + `{${body}}`;
    const style = document.createElement("style");
    style.textContent = [
        `${L}{color-scheme:light;--bg:#f2f3f7;--card:#ffffff;--card-light:#eceef3;--border:rgba(20,22,35,.11);--white:#17181f;--muted:#666b7a;--red:#e0264c;--red-glow:rgba(224,38,76,.12);--green:#12875a;--amber:#a86400;--blue:#1769d1}`,
        rule("body", "background:var(--bg);color:var(--white)"),
        rule("#bottomNav,.sidebar,.li-panel,.streak,.progress-card,.menu-btn,.donut-in,.ring-in", "background:#fff;color:var(--white);border-color:var(--border);box-shadow:0 2px 10px rgba(20,22,35,.07)"),
        rule(".donut-in,.ring-in", "box-shadow:none"),
        rule(".li-btn:not(.on),.li-close,.li-input,.field,.seg-btn:not(.on),.habit-form input,.day-btn,.job-chip:not(.active),.entry,.calendar-day.off", "background:#eceef3;color:var(--white);border-color:var(--border)"),
        rule(".habit-item,.stats-card,.work-row,.calendar-card,.rec-card,.date-section", "background:#fff;color:var(--white);border-color:var(--border);box-shadow:0 2px 10px rgba(20,22,35,.06)"),
        rule(".habit-item.completed", "background:#e6f5ee;border-color:#b5dfcb"),
        rule(".li-section,.debt-pay,.fit-row,.toggle-btn", "border-color:var(--border)"),
        rule(".li-toast", "background:#17181f;color:#fff"),
        rule(".donut", "background-color:rgba(20,22,35,.08)"),
        rule(".chart-column.active small", "color:var(--white)"),
        rule(".chart-column.active .chart-fill", "box-shadow:0 0 0 2px var(--white)"),
        rule(".fb-settings,.fb-settings .li-panel", "background:#fff;box-shadow:none"),
        rule(".fb-settings .li-close", "background:none"),
        rule(".set-pic,.set-camera", "background-color:#e4e6eb;color:#17181f"),
        rule(".set-camera", "border-color:#fff"),
        rule(".set-row", "color:var(--white)"),
        rule(".set-group,.set-text small", "color:var(--muted)")
    ].join("\n");

    apply();
    if (media && media.addEventListener) media.addEventListener("change", apply);

    document.addEventListener("DOMContentLoaded", () => {
        document.head.appendChild(style); // huli para manaig sa ibang style

        const menu = document.querySelector(".set-menu");
        if (!menu) return;

        const row = makeEl("button", "set-row");
        row.type = "button";
        const text = makeEl("span", "set-text");
        const current = makeEl("small", "", NAMES[saved()]);
        text.append(makeEl("b", "", "Theme"), current);
        row.append(svgIcon('<path d="M20 14.5A8.5 8.5 0 019.500 4a8.5 8.5 0 1010.500 10.500z"/>'), text);

        const data = [...menu.querySelectorAll(".set-group")].find(g => g.textContent === "Your data");
        menu.insertBefore(row, data || null);

        row.addEventListener("click", () => {
            const back = makeEl("div", "li-backdrop open card-menu");
            const box = makeEl("div", "li-panel");
            const head = makeEl("div", "li-head");
            const x = makeEl("button", "li-close", "✕");
            x.type = "button";
            x.addEventListener("click", () => back.remove());
            head.append(makeEl("h2", "", "Theme"), x);
            box.appendChild(head);

            Object.keys(NAMES).forEach(mode => {
                const option = makeEl("button", "set-row", (saved() === mode ? "● " : "○ ") + NAMES[mode]);
                option.type = "button";
                option.addEventListener("click", () => {
                    try { localStorage.setItem(KEY, mode); } catch (e) { /* ignore */ }
                    current.textContent = NAMES[mode];
                    apply();
                    back.remove();
                });
                box.appendChild(option);
            });

            back.appendChild(box);
            back.addEventListener("click", e => { if (e.target === back) back.remove(); });
            document.body.appendChild(back);
        });
    });
})();
