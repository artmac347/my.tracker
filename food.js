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
    let open = "";

    function paint() {
        const chips = [...bar.children];
        const groupOf = chip => GROUPS.find(g => g[1].test(chip.textContent.split("·")[0]))[0];
        menu.innerHTML = "";
        GROUPS.forEach(([name]) => {
            const count = chips.filter(c => groupOf(c) === name).length;
            if (!count) return;
            const button = document.createElement("button");
            button.type = "button";
            button.className = name === open ? "on" : "";
            button.innerHTML = `<span>${name}</span><small>${count}</small>`;
            button.addEventListener("click", () => {
                open = open === name ? "" : name;
                paint();
            });
            menu.appendChild(button);
        });
        chips.forEach(c => { c.style.display = groupOf(c) === open ? "" : "none"; });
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
