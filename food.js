// Listahan na popup (ginagamit sa Quick Add at sa Language). Sumusunod sa Back button ng phone.
window.listPopup = function (items, title) {
    const look = getComputedStyle(document.body);
    const back = document.createElement("div");
    back.className = "li-backdrop open picker";
    back.style.cssText = "z-index:99999;background:rgba(0,0,0,.55);align-items:center;justify-content:center";
    const box = document.createElement("div");
    box.setAttribute("role", "listbox");
    box.style.cssText = "width:min(320px,82vw);max-height:72vh;overflow-y:auto;border-radius:24px;border:1px solid rgba(128,128,128,.35);padding:8px 0;background:#2f2f2f;color:#fff;font-family:" + look.fontFamily;
    if (document.documentElement.dataset.theme === "light") { box.style.background = "#fff"; box.style.color = "#111"; }

    const close = () => {
        window.removeEventListener("popstate", onPop);
        back.remove();
    };
    // Back button: sinasara muna ng app ang "open", tapos tinatanggal natin
    const onPop = () => { if (!back.classList.contains("open")) close(); };
    window.addEventListener("popstate", onPop);

    if (title) {
        const head = document.createElement("div");
        head.textContent = title;
        head.style.cssText = "padding:12px 22px 8px;font-size:13px;font-weight:700;opacity:.6;letter-spacing:.04em";
        box.appendChild(head);
    }
    items.forEach(it => {
        const row = document.createElement("button");
        row.type = "button";
        row.setAttribute("role", "option");
        row.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;padding:15px 22px;background:none;border:0;color:inherit;font:inherit;font-size:16px;font-weight:600;text-align:left";
        const label = document.createElement("span");
        label.textContent = it.label;
        const right = document.createElement("span");
        right.textContent = it.right || "";
        right.style.cssText = "opacity:.6;font-weight:500;white-space:nowrap";
        row.append(label, right);
        row.addEventListener("click", () => {
            if (it.keep) { it.onPick && it.onPick(right, close); return; }
            close();
            it.onPick && it.onPick();
        });
        box.appendChild(row);
    });
    back.appendChild(box);
    back.addEventListener("click", e => { if (e.target === back) close(); });
    document.body.appendChild(back);
    return close;
};

// Quick Add na naka-grupo: pindutin ang klase para lumabas ang mga pagkain
window.addEventListener("load", () => {

    // Unang klase na tumugma ang masusunod
    const GROUPS = [
        ["🍢 Street food", /street|fish ?ball|kwek|isaw|siomai|hotdog|kikiam|squid ball|banana ?cue|betamax|tempura|siopao|balut/i],
        ["🥤 Drinks & milk", /gatas|milk|kape|coffee|milo|maylo|energen|birch|gainer|juice|softdrink/i],
        ["🍜 Noodles", /noodle|pancit|canton|spag|sotanghon|mami/i],
        ["🍚 Rice & bread", /kanin|rice|pandesal|bread|tinapay|lugaw|sinangag/i],
        ["🍲 Ulam & gulay", /tinola|adobo|sinigang|gulay|ginisa|monggo|nilaga|kare|pinakbet/i],
        ["🥩 Karne", /baboy|pork|manok|chicken|baka|beef|karne|liempo|longganisa|tocino|tapa|lechon|ham/i],
        ["🐟 Isda & itlog", /isda|fish|sardin|tuna|bangus|tilapia|galunggong|itlog|egg|hipon/i],
        ["🍌 Snacks & iba pa", /.*/]
    ];

    // Dagdag na karne at street food, isang beses lang (tantiya kada serving)
    const EXTRA = [
        ["Liempo", 330, 20], ["Adobong manok", 260, 24], ["Beef (baka)", 250, 26], ["Longganisa", 270, 12],
        ["Tocino", 280, 15], ["Lechon kawali", 420, 18], ["Fishball (10 pcs)", 180, 8], ["Kikiam (5 pcs)", 200, 7],
        ["Kwek-kwek (4 pcs)", 220, 8], ["Isaw (2 sticks)", 120, 12], ["Banana cue", 250, 2], ["Siopao", 290, 10]
    ];
    try {
        if (!localStorage.getItem("lockedInExtraFoods")) {
            const have = new Set(fitness.foods.map(f => f.name.toLowerCase()));
            EXTRA.filter(e => !have.has(e[0].toLowerCase())).forEach(([name, kcal, protein], i) =>
                fitness.foods.push({ id: "fx" + i, name, unit: "1 serving", kcal, protein }));
            fitSave();
            localStorage.setItem("lockedInExtraFoods", "1");
            renderFitness();
        }
    } catch (e) { /* ituloy kahit walang dagdag */ }

    const MOVES = [
        ["💪 Arms", /curl|tricep|bicep|braso|bukton|dips/i],
        ["🏋️ Chest", /push|bench|chest|fly/i],
        ["🔙 Back", /pull|row|deadlift|back/i],
        ["🔺 Shoulders", /shoulder|raise|overhead/i],
        ["🦵 Legs", /squat|lunge|leg|calf/i],
        ["🔥 Core", /sit-?up|plank|crunch|abs/i],
        ["🏃 Other", /.*/]
    ];

    function group(bar, GROUPS) {
        if (!bar) return;
    const menu = document.createElement("div");
    menu.className = "food-groups";
    bar.before(menu);

    function paint() {
        const chips = [...bar.children];
        const groupOf = chip => GROUPS.find(g => g[1].test(chip.textContent.split("·")[0]))[0];
        menu.innerHTML = "";
        chips.forEach(c => { c.style.display = "none"; });
        GROUPS.forEach(([name]) => {
            const mine = chips.filter(c => groupOf(c) === name);
            if (!mine.length) return;
            const button = document.createElement("button");
            button.type = "button";
            button.innerHTML = `<span>${name}</span><small>${mine.length}</small>`;
            button.addEventListener("click", () => {
                window.listPopup(mine.map(c => {
                    const [label, ...rest] = c.textContent.split("·");
                    return { label: label.trim(), right: rest.join("·").trim(), onPick: () => c.click() };
                }), name);
            });
            menu.appendChild(button);
        });
    }

        new MutationObserver(paint).observe(bar, { childList: true });
        paint();
    }

    const css = document.createElement("style");
    css.textContent = `
    .food-groups{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
    .food-groups button{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:14px 12px;border-radius:14px;border:1px solid rgba(128,128,140,.25);background:var(--card);color:var(--white);font:inherit;font-size:.85rem;text-align:left}
    .food-groups button.on{border-color:var(--red);background:var(--red-glow)}
    .food-groups small{color:var(--muted)}`;
    css.textContent += '[data-panel="water"] .chart-fill{background:var(--red)!important}';
    document.head.appendChild(css);
    group(document.querySelector('[data-panel="calories"] [data-el="foods"]'), GROUPS);
    group(document.querySelector('[data-el="common"]'), MOVES);
});
