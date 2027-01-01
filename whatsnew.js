// "What's new": lalabas isang beses kada bagong update, at nasa Settings din
window.addEventListener("load", () => {
    // BAGONG UPDATE? Magdagdag ng bagong entry sa ITAAS nito.
    const UPDATES = [
        { version: "v2.9", date: "January 2, 2027", items: [
            "Language: choose English, Filipino, Cebuano and more in Settings.",
            "Quick Add: foods and exercises now open in a clean pop-up list.",
            "Attendance: hide a category from a month onward without losing old months, and show it again anytime.",
            "The phone Back button now works properly in pop-ups, menus and the full-screen chart.",
            "New Balance chart: candles or line, with 1D, 1W, 1M and 1Y views.",
            "Pinch or scroll to zoom, drag to move, tap or hover to read any candle.",
            "Indicators: MA, EMA, BOLL, volume and RSI, plus % change for Today, 7, 30, 90, 180 days and 1 year.",
            "Full-screen chart with the \u2922 button.",
            "User guide in Settings: how to use every part of the app, with search.",
            "My story in Settings: why LOCKED IN was built.",
            "More categories for expenses and income, including Family Support and From Family."
        ] },
        { version: "v2.8", date: "January 1, 2027", items: [
            "The app now counts visits and installs anonymously. Your records are never sent.",
            "Updated Privacy Policy."
        ] },
        { version: "v2.7", date: "December 31, 2026", items: [
            "What's new: see every update here and in Settings.",
            "Goals: choose a wallet when you add or withdraw savings.",
            "Charts: Week, Month, Year with Line, Bar and Candle views.",
            "Quick Add: foods and exercises are now grouped by type.",
            "Updated Privacy Policy and Terms of Use."
        ] }
    ];
    const KEY = "lockedInSeenVersion";

    function open(title, list) {
        const back = makeEl("div", "li-backdrop open card-menu news");
        const box = makeEl("div", "li-panel");
        const head = makeEl("div", "li-head");
        const x = makeEl("button", "li-close", "✕");
        x.type = "button";
        x.addEventListener("click", () => back.remove());
        head.append(makeEl("h2", "", title), x);
        box.appendChild(head);

        list.forEach(update => {
            box.appendChild(makeEl("p", "set-group", `${update.version} · ${update.date}`));
            const ul = makeEl("ul", "");
            update.items.forEach(item => ul.appendChild(makeEl("li", "", item)));
            box.appendChild(ul);
        });

        const ok = makeEl("button", "primary-btn", "Got it");
        ok.type = "button";
        ok.addEventListener("click", () => x.click());
        box.appendChild(ok);
        back.appendChild(box);
        document.body.appendChild(back);
    }

    const css = document.createElement("style");
    css.textContent = `
    .news .li-panel{max-height:80vh;overflow-y:auto}
    .news ul{margin:6px 0 16px;padding-left:20px;line-height:1.5}
    .news li{margin-bottom:6px}
    .news .primary-btn{width:100%}`;
    document.head.appendChild(css);

    const menu = document.querySelector(".set-menu");
    if (menu) {
        const row = makeEl("button", "set-row");
        row.type = "button";
        const text = makeEl("span", "set-text");
        text.append(makeEl("b", "", "What's new"), makeEl("small", "", "Latest: " + UPDATES[0].version));
        row.append(svgIcon('<path d="M12 3l2.5 6 6.5.5-5 4.200 1.5 6.300-5.5-3.5L6.500 20 8 13.700l-5-4.200 6.500-.5z"/>'), text);
        row.addEventListener("click", () => open("What's new", UPDATES));
        const data = [...menu.querySelectorAll(".set-group")].find(g => g.textContent === "Your data");
        menu.insertBefore(row, data || null);
    }

    try {
        if (localStorage.getItem(KEY) !== UPDATES[0].version) {
            localStorage.setItem(KEY, UPDATES[0].version);
            open("🎉 What's new", [UPDATES[0]]);
        }
    } catch (e) { /* walang storage: sa Settings na lang */ }
});
