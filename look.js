// Fitness-dashboard na design: charcoal cards, lime accent, line icons
window.addEventListener("load", () => {
    const D = "html:not([data-theme=light])";
    const css = document.createElement("style");
    css.textContent = `
    :root{--red:#55bbf7;--red-glow:rgba(85,187,247,.14)}
    ${D}{--bg:#0a1016;--card:#171c22;--card-light:#303034;--border:transparent;--muted:#9a9aa2}
    html[data-theme=light]{--red:#1769d1;--red-glow:rgba(23,105,209,.12)}
    ${D} body{background:#0a1016}
    ${D} :is(.stats-card,.work-row,.habit-item,.calendar-card,.rec-card,.date-section,.progress-card,.streak,.home-hero){background:#171c22;border:0;border-radius:20px;box-shadow:none}
    ${D} :is(.li-panel,.sidebar){background:#12171d}
    ${D} .habit-item.completed{background:#142c40}
    :is(.stats-card,.progress-card,.calendar-card)::before{display:none}
    .primary-btn,.habit-form button,.nav-plus,.seg-btn.on,.li-btn.on,.job-chip.active,.filter-btn.active,.brand-icon{background:var(--red)!important;color:#111!important;box-shadow:none}
    html[data-theme=light] :is(.primary-btn,.habit-form button,.nav-plus,.seg-btn.on,.li-btn.on,.brand-icon){color:#fff!important}
    .ring{background:conic-gradient(var(--red) calc(var(--p)*1%),rgba(128,128,140,.25) 0)!important}
    .progress-fill,.cat-fill{background:var(--red)!important;box-shadow:none}
    .budget-row.over .cat-fill{background:#ff8a3d!important}
    .money-stats .stats-top h3.neg,.li-btn.danger,.danger-btn{color:#ff6b5e!important}
    .eyebrow{letter-spacing:.04em;text-transform:none;font-size:.85rem}
    #bottomNav{left:0;right:0;bottom:0;width:100%;max-width:none;transform:none;margin:0;border-radius:0;border:0;padding:8px 4px calc(8px + env(safe-area-inset-bottom,0px));justify-content:space-around;background:var(--card)}
    #bottomNav .nav-btn{display:flex;flex-direction:column;align-items:center;gap:3px;background:none;color:var(--muted);font-size:.65rem;width:auto;height:auto;min-width:56px;padding:4px}
    #bottomNav .nav-btn.on{color:var(--red);background:none}
    #bottomNav .nav-btn svg{width:24px;height:24px}
    #bottomNav .nav-plus{border-radius:16px;min-width:52px;padding:8px}
    #bottomNav .nav-plus span{display:none}`;
    document.head.appendChild(css);

    const ICONS = [
        [/add/i, "M12 5v14M5 12h14"],
        [/balance|wallet/i, "M3 7h18v12H3zM3 7l13-3v3M16 13h2"],
        [/trans|record/i, "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"],
        [/report/i, "M5 20V11M12 20V4M19 20v-6"],
        [/profile/i, "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-6 15-6 16 0"],
        [/home/i, "M3 11l9-8 9 8M5 10v10h14V10"],
        [/task|habit/i, "M4 12l5 5L20 6"],
        [/job|work(?!out)/i, "M3 8h18v12H3zM9 8V5h6v3"],
        [/vitamin/i, "M9 4l11 11a4 4 0 01-5 5L4 9a4 4 0 015-5zM8 13l5-5"],
        [/debt/i, "M4 8h14l-4-4M20 16H6l4 4"],
        [/calor/i, "M12 3c1 5 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-6 1 2 2 2 2 2z"],
        [/workout/i, "M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10"],
        [/water/i, "M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"]
    ];
    const nav = document.getElementById("bottomNav");
    function paint() {
        nav.querySelectorAll(".nav-btn").forEach(btn => {
            if (btn.querySelector("svg")) return;
            const name = btn.getAttribute("aria-label") || btn.title || "";
            const hit = ICONS.find(i => i[0].test(name));
            if (!hit) return;
            btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${hit[1]}"/></svg><span></span>`;
            btn.lastChild.textContent = name.replace("My daily task", "Tasks").replace("Daily ", "");
        });
    }
    new MutationObserver(paint).observe(nav, { childList: true });
    paint();
});
