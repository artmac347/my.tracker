// Ring, progress bar at 7-day chart sa itaas ng bawat page
window.addEventListener("load", () => {
    let keys = [], now = "";
    const stamp = () => {
        keys = [...Array(7)].map((_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - 6 + i);
            return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-");
        });
        now = keys[6];
    };
    stamp();
    const sum = (list, f) => (list || []).reduce((a, x) => a + (Number(f(x)) || 0), 0);
    const fmt = n => Math.round(n).toLocaleString("en-US");
    const peso = n => "₱" + fmt(n);
    const goal = () => fitness.goal || {};

    const dayKey = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-");
    // Mga araw sa bawat bar/candle; back = 1 ay ang nakaraang period
    function buckets(range, back) {
        const t = new Date();
        if (range === "Year") return [...Array(12)].map((_, m) => {
            const y = t.getFullYear() - back;
            return { name: new Date(y, m).toLocaleString("en-US", { month: "short" }),
                days: [...Array(new Date(y, m + 1, 0).getDate())].map((_, i) => dayKey(new Date(y, m, i + 1))).filter(k => k <= now) };
        });
        const n = range === "Week" ? 7 : 30;
        return [...Array(n)].map((_, i) => {
            const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - n + 1 + i - back * n);
            return { name: d.toLocaleString("en-US", { month: "short", day: "numeric" }), days: [dayKey(d)] };
        });
    }
    const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
    const txSum = (days, type) => sum(transactions.filter(t => t.type === type && days.includes(t.date)), t => t.amount);
    const net = k => sum(transactions.filter(t => t.date <= k), t => t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0);

    function checklist(title, tracker) {
        const h = tracker.getHistory();
        const pct = k => h[k] && h[k].total ? h[k].completed / h[k].total * 100 : 0;
        return { title, day: pct, mode: "avg", show: n => fmt(n) + "%", goal: [pct(now), 100],
            tiles: days => {
                let streak = 0;
                for (let i = days.length - 1; i >= 0 && pct(days[i]) === 100; i--) streak++;
                return [["Average", fmt(avg(days.map(pct))) + "%"], ["Perfect days", days.filter(k => pct(k) === 100).length],
                    ["Current streak", streak], ["Tasks done", sum(days, k => h[k] && h[k].completed)]];
            } };
    }

    const DATA = {
        habits: () => checklist("Habit Progress", habitsTracker),
        home: () => checklist("Daily Progress", habitsTracker),
        vitamins: () => checklist("Vitamin Intake", vitaminsTracker),
        work: () => {
            const log = getJobLog(activeJobId);
            const get = (k, f) => Number(log[k] && log[k][f]) || 0;
            const worked = days => days.filter(k => log[k] && log[k].worked);
            return { title: "Job Earnings", day: k => get(k, "pay"), mode: "sum", show: peso, goal: [worked(keys).length, 7],
                tiles: days => [["Days worked", worked(days).length], ["Total pay", peso(sum(days, k => get(k, "pay")))],
                    ["Average per day", peso(avg(worked(days).map(k => get(k, "pay"))))], ["Gas cost", peso(sum(days, k => get(k, "gas")))]] };
        },
        transactions: () => ({ title: "Spending", day: k => txSum([k], "expense"), mode: "sum", show: peso,
            tiles: days => [["Expenses", peso(txSum(days, "expense"))], ["Income", peso(txSum(days, "income"))],
                ["Biggest day", peso(Math.max(0, ...days.map(k => txSum([k], "expense"))))],
                ["No-spend days", days.filter(k => !txSum([k], "expense")).length]] }),
        balance: () => ({ title: "Money Flow", day: net, mode: "last", show: peso, type: "Candle",
            tiles: days => {
                const i = txSum(days, "income"), o = txSum(days, "expense");
                return [["Net flow", peso(net(now))], ["Income", peso(i)], ["Expenses", peso(o)], ["Saved", i ? fmt((i - o) / i * 100) + "%" : "–"]];
            } }),
        calories: () => {
            const v = k => sum(fitness.meals[k], m => m.kcal);
            const logged = days => days.filter(k => v(k));
            return { title: "Calories", day: v, mode: "avg", show: fmt, goal: [v(now), Number(goal().calories) || 0],
                tiles: days => [["Average kcal", fmt(avg(logged(days).map(v)))], ["Days logged", logged(days).length],
                    ["Highest", fmt(Math.max(0, ...days.map(v)))], ["Avg protein (g)", fmt(avg(logged(days).map(k => sum(fitness.meals[k], m => m.protein))))]] };
        },
        protein: () => {
            const v = k => sum(fitness.meals[k], m => m.protein), g = Number(goal().protein) || 0;
            const logged = days => days.filter(v);
            return { title: "Protein", day: v, mode: "avg", show: n => fmt(n) + " g", goal: [v(now), g], type: "Bar",
                tiles: days => [["Average", fmt(avg(logged(days).map(v))) + " g"], ["Goal days", g ? days.filter(k => v(k) >= g).length : "–"],
                    ["Highest", fmt(Math.max(0, ...days.map(v))) + " g"], ["Total", fmt(sum(days, v)) + " g"]] };
        },
        water: () => {
            const v = k => Number(fitness.water[k]) || 0, g = Number(goal().water) || 0;
            return { title: "Hydration", day: v, mode: "avg", show: n => fmt(n) + " ml", goal: [v(now), g], type: "Bar",
                tiles: days => [["Average", fmt(avg(days.filter(v).map(v))) + " ml"], ["Goal days", g ? days.filter(k => v(k) >= g).length : "–"],
                    ["Highest", fmt(Math.max(0, ...days.map(v))) + " ml"], ["Total", fmt(sum(days, v) / 1000) + " L"]] };
        },
        workout: () => {
            const v = k => sum(fitness.workouts[k], w => w.sets);
            return { title: "Training Load", day: v, mode: "sum", show: n => fmt(n) + " sets", goal: [keys.filter(v).length, 7], type: "Bar",
                tiles: days => [["Total sets", sum(days, v)], ["Active days", days.filter(v).length],
                    ["Heaviest (kg)", Math.max(0, ...days.flatMap(k => (fitness.workouts[k] || []).map(w => Number(w.kg) || 0)))],
                    ["Best day (sets)", Math.max(0, ...days.map(v))]] };
        },
        weight: () => {
            const all = Object.keys(fitness.weights).sort();
            const v = k => Number(fitness.weights[all.filter(x => x <= k).pop()]) || 0;
            const one = n => Math.round(n * 10) / 10 + " kg";
            return { title: "Body Weight", day: v, mode: "last", show: one,
                tiles: days => {
                    const w = days.map(k => Number(fitness.weights[k])).filter(Boolean);
                    return [["Latest", one(v(now))], ["Change", w.length ? one(w[w.length - 1] - w[0]) : "–"],
                        ["Lowest", w.length ? one(Math.min(...w)) : "–"], ["Highest", w.length ? one(Math.max(...w)) : "–"]];
                } };
        }
    };

    const state = {};
    function values(d, list) {
        return list.map(b => {
            const v = b.days.map(d.day);
            return !v.length ? 0 : d.mode === "sum" ? v.reduce((x, y) => x + y, 0) : d.mode === "avg" ? avg(v) : v[v.length - 1];
        });
    }

    function chart(d, s, list, data, old) {
        const n = data.length, w = 300 / n;
        // Candle: open = dating value, close = bago, wick = pinakamataas at pinakamababa
        const candles = data.map((close, i) => {
            const open = i ? data[i - 1] : old[n - 1];
            const all = [open, close, ...list[i].days.map(d.day).filter(() => d.mode !== "sum")];
            return { open, close, high: Math.max(...all), low: Math.min(...all) };
        });
        const all = [...data, ...old, ...(s.type === "Candle" ? candles.flatMap(c => [c.high, c.low]) : [])];
        const min = Math.min(0, ...all), max = Math.max(1, ...all);
        const y = v => 114 - (v - min) / (max - min) * 108;
        const x = i => i * w + w / 2;
        const line = a => a.map((v, i) => `${x(i)},${y(v)}`).join(" ");
        let body;
        if (s.type === "Line") body = `<polyline class="old" points="${line(old)}"/>
            <polygon points="${x(0)},118 ${line(data)} ${x(n - 1)},118"/><polyline class="now" points="${line(data)}"/>`;
        else if (s.type === "Bar") body = data.map((v, i) =>
            `<rect class="ghost" x="${i * w + w * .08}" y="${y(Math.max(old[i], 0))}" width="${w * .6}" height="${Math.abs(y(old[i]) - y(0))}" rx="2"/>
             <rect class="bar" x="${i * w + w * .28}" y="${y(Math.max(v, 0))}" width="${w * .6}" height="${Math.abs(y(v) - y(0))}" rx="2"/>`).join("");
        else body = candles.map((c, i) => {
            const cls = c.close >= c.open ? "up" : "down";
            return `<path class="${cls}" d="M${x(i)} ${y(c.high)}V${y(c.low)}"/><rect class="${cls}" x="${i * w + w * .2}" y="${y(Math.max(c.open, c.close))}" width="${w * .6}" height="${Math.max(1.5, Math.abs(y(c.open) - y(c.close)))}"/>`;
        }).join("");
        const cross = s.pick === null ? "" : `<path class="cross" d="M${x(s.pick)} 0V118M0 ${y(data[s.pick])}H300"/>`;
        return `<svg viewBox="0 0 300 118" preserveAspectRatio="none"><path class="grid" d="M0 6H300M0 60H300M0 114H300"/>${body}${cross}</svg>`;
    }

    function draw(card, id) {
        let d;
        try { d = DATA[id](); } catch (e) { return; }
        const key = card.dataset.key || id;
        const s = state[key] || (state[key] = { range: "Week", type: d.type || "Line", pick: null });
        const show = d.show;
        const list = buckets(s.range, 0), data = values(d, list), old = values(d, buckets(s.range, 1));
        const i = s.pick === null ? (s.range === "Year" ? new Date().getMonth() : data.length - 1) : s.pick;
        const tabs = (items, key) => `<div class="dash-tabs">${items.map(v =>
            `<button type="button" data-${key}="${v}" class="${s[key] === v ? "on" : ""}">${v}</button>`).join("")}</div>`;
        const pct = d.goal && d.goal[1] ? Math.min(100, Math.round(d.goal[0] / d.goal[1] * 100)) : null;
        const days = list.flatMap(b => b.days);
        const html = `<div class="dash-head"><h3>${card.dataset.title || d.title}</h3>${pct === null ? "" : `<div class="dash-ring" style="--p:${pct}"><b>${pct}%</b></div>`}</div>
            ${tabs(["Week", "Month", "Year"], "range")}
            <p class="dash-read"><strong>${show(data[i])}</strong><small>${list[i].name} · before: ${show(old[i])}</small></p>
            ${chart(d, s, list, data, old)}
            <div class="dash-axis"><small>${list[0].name}</small><small>${list[list.length - 1].name}</small></div>
            ${tabs(["Line", "Bar", "Candle"], "type")}
            <div class="dash-tiles">${d.tiles(days).map(t => `<div><small>${t[0]}</small><strong>${t[1]}</strong></div>`).join("")}</div>`;
        if (card.dataset.html !== html) {
            card.dataset.html = html;
            card.innerHTML = html;
        }
    }

    // Click on a chart card: Week/Month/Year, Line/Bar/Candle, or tap the chart to read one bar
    function pick(card, id, event) {
        const key = card.dataset.key || id, s = state[key];
        if (!s) return;
        const button = event.target.closest("button[data-range],button[data-type]");
        const svg = event.target.closest("svg");
        if (button) {
            if (button.dataset.range) { s.range = button.dataset.range; s.pick = null; }
            else s.type = button.dataset.type;
        } else if (svg) {
            const box = svg.getBoundingClientRect(), n = buckets(s.range, 0).length;
            s.pick = Math.max(0, Math.min(n - 1, Math.floor((event.clientX - box.left) / (box.width || 1) * n)));
        } else return;
        draw(card, id);
    }

    function render() {
        stamp();
        document.querySelectorAll("#panels [data-panel]").forEach(panel => {
            const id = panel.dataset.panel;
            if (id === "reports") { reportsPage(panel); return; }
            if (!DATA[id]) return;
            let card = panel.querySelector(":scope > .dash-card:not(.tv)");
            const fresh = !card;
            if (fresh) {
                card = document.createElement("section");
                card.className = "dash-card";
                panel.prepend(card);
                card.addEventListener("click", event => pick(card, id, event));
            }
            // only redraw the page that is open (the others are redrawn when you open them)
            if (fresh || panel.classList.contains("active")) draw(card, id);
        });
    }


    // =====================================================================
    // REPORTS PAGE: same look as the other pages (Week/Month/Year, Line/Bar/Candle, tiles)
    // plus overview with comparison, spending by category, highlights and export
    // =====================================================================
    const rep = { range: "Week" };
    const RANGE_LABEL = { Week: "Last 7 days", Month: "Last 30 days", Year: "This year" };
    const REPORT_CARDS = [
        { kind: "sum" },
        { kind: "chart", id: "home", title: "Tasks" },
        { kind: "chart", id: "transactions", title: "Spending" },
        { kind: "cats" },
        { kind: "chart", id: "balance", title: "Money Flow" },
        { kind: "chart", id: "calories", title: "Calories" },
        { kind: "chart", id: "protein", title: "Protein" },
        { kind: "chart", id: "water", title: "Hydration" },
        { kind: "chart", id: "workout", title: "Training Load" },
        { kind: "chart", id: "weight", title: "Body Weight" },
        { kind: "chart", id: "work", title: "Job Earnings" },
        { kind: "hi" },
        { kind: "export" }
    ];

    const periodDays = (range, back) => {
        let days = buckets(range, back).flatMap(b => b.days);
        // Year vs last year: compare the same part of the year only
        if (range === "Year" && back) days = days.filter(k => k.slice(5) <= now.slice(5));
        return days;
    };
    const longDate = k => parseDate(k).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    const kcalOf = k => sum(fitness.meals[k], m => m.kcal);
    const protOf = k => sum(fitness.meals[k], m => m.protein);
    const waterOf2 = k => Number(fitness.water[k]) || 0;
    const setsOf = k => sum(fitness.workouts[k], w => w.sets);
    const spentOn = days => { const set = new Set(days); return transactions.filter(t => t.type === "expense" && set.has(t.date)); };

    function metrics(days) {
        const hist = habitsTracker.getHistory(), vh = vitaminsTracker.getHistory();
        const withTasks = days.filter(k => (hist[k] && hist[k].total) || (vh[k] && vh[k].total));
        const income = txSum(days, "income"), spent = txSum(days, "expense");
        const w = days.map(k => Number(fitness.weights[k])).filter(Boolean);
        return {
            tasks: avg(withTasks.map(dayCompletion)), taskDays: withTasks.length,
            income, spent, net: income - spent,
            kcal: avg(days.filter(kcalOf).map(kcalOf)), water: avg(days.filter(waterOf2).map(waterOf2)),
            workout: days.filter(setsOf).length,
            weight: w.length > 1 ? w[w.length - 1] - w[0] : null
        };
    }

    // ▲/▼ compared with the previous period. good = does "up" mean better? (null = neutral)
    function delta(cur, prev, upGood, pts) {
        if (cur === null || prev === null || !isFinite(cur - prev) || (!cur && !prev)) return "";
        const diff = cur - prev, up = diff > 0;
        const cls = Math.abs(diff) < 1e-9 || upGood === null ? "" : (up === upGood ? "good" : "bad");
        if (pts) return `<em class="dl ${cls}">${up ? "▲" : "▼"} ${fmt(Math.abs(diff))}${pts === true ? " pts" : pts} vs before</em>`;
        if (!prev) return `<em class="dl">new</em>`;
        const p = Math.round(Math.abs(diff / prev) * 100);
        return p ? `<em class="dl ${cls}">${up ? "▲" : "▼"} ${p}% vs before</em>` : `<em class="dl">same as before</em>`;
    }

    const moneyOff = () => {
        let list = "";
        try { list = localStorage.getItem("lockedInHiddenAreas") || ""; } catch (e) { /* ignore */ }
        return !!list || (typeof moneyHidden !== "undefined" && moneyHidden);
    };

    const rangeTabs = () => `<div class="dash-tabs">${["Week", "Month", "Year"].map(v =>
        `<button type="button" data-rrange="${v}" class="${rep.range === v ? "on" : ""}">${v}</button>`).join("")}</div>`;
    const tileHtml = t => `<div><small>${t[0]}</small><strong>${t[1]}</strong>${t[2] || ""}</div>`;

    function sumHtml() {
        const days = periodDays(rep.range, 0), before = periodDays(rep.range, 1);
        const a = metrics(days), b = metrics(before);
        const kg = n => (n > 0 ? "+" : n < 0 ? "−" : "") + (Math.round(Math.abs(n) * 10) / 10) + " kg";
        const tiles = [
            ["Tasks done (avg)", a.taskDays ? fmt(a.tasks) + "%" : "–", a.taskDays && b.taskDays ? delta(a.tasks, b.tasks, true, true) : ""],
            ["Spent", peso(a.spent), delta(a.spent, b.spent, false)],
            ["Income", peso(a.income), delta(a.income, b.income, true)],
            [a.net >= 0 ? "Saved" : "Overspent", peso(Math.abs(a.net)), delta(a.net, b.net, true)],
            ["Avg calories", a.kcal ? fmt(a.kcal) + " kcal" : "–", a.kcal && b.kcal ? delta(a.kcal, b.kcal, null) : ""],
            ["Avg water", a.water ? fmt(a.water) + " ml" : "–", a.water && b.water ? delta(a.water, b.water, true) : ""],
            ["Workout days", a.workout, delta(a.workout, b.workout, true)],
            ["Weight change", a.weight === null ? "–" : kg(a.weight), ""]
        ];
        const pct = a.taskDays ? Math.round(a.tasks) : null;
        return `<div class="dash-head"><div><h3>Overview</h3><p class="dash-sub">${RANGE_LABEL[rep.range]} · compared with the period before</p></div>${pct === null ? "" : `<div class="dash-ring" style="--p:${pct}"><b>${pct}%</b></div>`}</div>
            ${rangeTabs()}<div class="dash-tiles">${tiles.map(tileHtml).join("")}</div>`;
    }

    function catData(days) {
        const by = {};
        let total = 0;
        spentOn(days).forEach(t => {
            const c = String(t.category || "Other").trim() || "Other";
            by[c] = (by[c] || 0) + t.amount;
            total += t.amount;
        });
        const list = Object.keys(by).map(c => ({ c, v: by[c] })).sort((x, y) => y.v - x.v);
        const top = list.slice(0, 6), rest = list.slice(6).reduce((x, y) => x + y.v, 0);
        if (rest > 0) top.push({ c: "Other", v: rest });
        return { top, total, list };
    }

    function catsHtml() {
        const days = periodDays(rep.range, 0), d = catData(days);
        const income = txSum(days, "income");
        let body;
        if (!d.total) body = `<p class="work-detail">No expenses in this period yet.</p>`;
        else {
            let acc = 0;
            const stops = [], rows = d.top.map((x, i) => {
                const color = PALETTE[i % PALETTE.length], share = x.v / d.total * 100;
                stops.push(`${color} ${acc}% ${acc + share}%`);
                acc += share;
                return `<div class="legend-row"><i style="background:${color}"></i><span>${CATEGORY_ICONS[x.c] || "•"} ${safe(x.c)}</span><b>${Math.round(share)}%</b></div>`;
            }).join("");
            body = `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(${stops.join(",")})"><div class="donut-in"><span>${money(d.total)}</span><small>expenses</small></div></div><div class="legend-list">${rows}</div></div>
                <p class="work-detail">Income ${money(income)} · Expenses ${money(d.total)} · Natira ${money(income - d.total)}</p>`;
        }
        return `<div class="dash-head"><div><h3>Where the money went</h3><p class="dash-sub">${RANGE_LABEL[rep.range]}</p></div></div>${rangeTabs()}${body}`;
    }

    // Short facts about the selected period. money:true lines are left out of the export when money is hidden.
    function highlightItems() {
        const days = periodDays(rep.range, 0), items = [];
        const add = (icon, text, isMoney) => items.push({ icon, text, money: !!isMoney });
        const hist = habitsTracker.getHistory(), vh = vitaminsTracker.getHistory();
        const taskDays = days.filter(k => (hist[k] && hist[k].total) || (vh[k] && vh[k].total));
        if (taskDays.length) {
            const best = taskDays.reduce((x, y) => dayCompletion(y) > dayCompletion(x) ? y : x);
            const perfect = taskDays.filter(k => dayCompletion(k) === 100).length;
            add("🔥", `Best task day: ${longDate(best)} (${dayCompletion(best)}%)`);
            add("✅", `Perfect task days: ${perfect} of ${taskDays.length} logged`);
        }
        const ex = spentOn(days), cats = catData(days);
        if (cats.total) {
            const c = cats.list[0];
            add("💸", `Top spending: ${CATEGORY_ICONS[c.c] || ""} ${safe(c.c)} · ${money(c.v)} (${Math.round(c.v / cats.total * 100)}%)`, true);
            const big = ex.reduce((x, y) => y.amount > x.amount ? y : x);
            add("🧾", `Biggest expense: ${money(big.amount)} · ${String(big.note || big.category || "").trim() || "no note"} · ${longDate(big.date)}`, true);
            const spendDays = new Set(ex.map(t => t.date));
            add("🌿", `No-spend days: ${days.filter(k => !spendDays.has(k)).length} of ${days.length}`);
            add("📆", `Average spent per day: ${money(cats.total / days.length)}`, true);
        }
        const kc = Number(goal().calories) || 0, pr = Number(goal().protein) || 0, wa = Number(goal().water) || 0;
        const logged = days.filter(kcalOf);
        if (kc && logged.length) add("🍽", `Calorie goal reached: ${logged.filter(k => kcalOf(k) >= kc).length} of ${logged.length} logged days`);
        if (pr && logged.length) add("🥩", `Protein goal reached: ${logged.filter(k => protOf(k) >= pr).length} of ${logged.length} logged days`);
        const wl = days.filter(waterOf2);
        if (wa && wl.length) add("💧", `Water goal reached: ${wl.filter(k => waterOf2(k) >= wa).length} of ${wl.length} logged days`);
        const lifts = days.flatMap(k => (fitness.workouts[k] || []).map(w => ({ w, k })));
        if (lifts.length) {
            const sets = sum(days, setsOf), heavy = lifts.reduce((x, y) => (Number(y.w.kg) || 0) > (Number(x.w.kg) || 0) ? y : x);
            add("🏋️", `Workouts: ${days.filter(setsOf).length} days · ${sets} sets` + (Number(heavy.w.kg) ? ` · heaviest ${heavy.w.kg} kg (${heavy.w.name})` : ""));
        }
        const wts = days.filter(k => Number(fitness.weights[k]));
        if (wts.length) {
            const first = Number(fitness.weights[wts[0]]), last = Number(fitness.weights[wts[wts.length - 1]]), ch = Math.round((last - first) * 10) / 10;
            add("⚖️", `Weight: ${last} kg` + (wts.length > 1 ? ` (${ch > 0 ? "+" : ch < 0 ? "−" : ""}${Math.abs(ch)} kg in this period)` : ""));
        }
        if (!items.length) add("✨", "Nothing logged in this period yet. Add some entries and your highlights will show here.");
        return items;
    }

    // Huwag patakbuhin bilang HTML ang tinype ng user
    const safe = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

    function hiHtml() {
        return `<div class="dash-head"><div><h3>Highlights</h3><p class="dash-sub">${RANGE_LABEL[rep.range]}</p></div></div>${rangeTabs()}
            <div class="hi-list">${highlightItems().map(i => `<div>${i.icon} ${safe(i.text)}</div>`).join("")}</div>`;
    }

    function exportHtml() {
        return `<div class="dash-head"><div><h3>Export</h3><p class="dash-sub">${RANGE_LABEL[rep.range]} · uses the period selected above</p></div></div>
            <div class="rep-actions">
                <button type="button" data-act="copy">📋 Copy summary</button>
                ${navigator.share ? `<button type="button" data-act="share">📤 Share summary</button>` : ""}
                <button type="button" data-act="csv">⬇️ Download transactions (CSV)</button>
            </div>
            <p class="dash-sub" style="margin-top:10px">Money details are left out while any money area is hidden.</p>`;
    }

    function summaryText() {
        const days = periodDays(rep.range, 0), a = metrics(days), hide = moneyOff();
        const lines = [`LOCKED IN. report · ${RANGE_LABEL[rep.range]} (${longDate(days[0])} – ${longDate(days[days.length - 1])})`, ""];
        if (a.taskDays) lines.push(`Tasks done (avg): ${fmt(a.tasks)}%`);
        if (!hide) lines.push(`Spent: ${peso(a.spent)}`, `Income: ${peso(a.income)}`, `${a.net >= 0 ? "Saved" : "Overspent"}: ${peso(Math.abs(a.net))}`);
        if (a.kcal) lines.push(`Avg calories: ${fmt(a.kcal)} kcal`);
        if (a.water) lines.push(`Avg water: ${fmt(a.water)} ml`);
        lines.push(`Workout days: ${a.workout}`, "", "Highlights:");
        highlightItems().filter(i => !(hide && i.money)).forEach(i => lines.push(`${i.icon} ${i.text}`));
        return lines.join("\n");
    }

    function csvText() {
        const days = new Set(periodDays(rep.range, 0));
        // Ang text na nagsisimula sa = + - @ ay ginagawang formula ng Excel
        const esc = v => {
            let text = String(v === undefined || v === null ? "" : v);
            if (typeof v === "string" && /^[=+\-@]/.test(text)) text = "'" + text;
            return `"${text.replace(/"/g, '""')}"`;
        };
        const walletName = id => (wallets.find(w => w.id === id) || {}).name || "";
        const rows = transactions.filter(t => days.has(t.date)).sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : 0);
        return "\uFEFF" + [["Date", "Type", "Category", "Wallet", "Amount", "Note"].map(esc).join(",")]
            .concat(rows.map(t => [t.date, t.type, String(t.category || "").trim(), walletName(t.wallet), t.amount, t.note].map(esc).join(","))).join("\r\n");
    }

    function copyText(text) {
        const fallback = () => {
            const ta = document.createElement("textarea");
            ta.value = text; ta.style.cssText = "position:fixed;opacity:0";
            document.body.appendChild(ta); ta.select();
            let ok = false;
            try { ok = document.execCommand("copy"); } catch (e) { /* ignore */ }
            ta.remove();
            showToast(ok ? "Summary copied ✓" : "Couldn't copy");
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => showToast("Summary copied ✓"), fallback);
        else fallback();
    }

    function doAction(act) {
        if (act === "csv") {
            if (moneyOff()) return showToast("Unhide your money first (👁 button)");
            const days = periodDays(rep.range, 0);
            if (!transactions.some(t => days.includes(t.date))) return showToast("No transactions in this period");
            const url = URL.createObjectURL(new Blob([csvText()], { type: "text/csv;charset=utf-8" }));
            const a = document.createElement("a");
            a.href = url; a.download = `locked-in-${now}-${rep.range.toLowerCase()}.csv`;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
            showToast("CSV downloaded ✓");
        } else if (act === "copy") copyText(summaryText());
        else if (act === "share") {
            if (navigator.share) navigator.share({ title: "LOCKED IN. report", text: summaryText() }).catch(() => {});
            else copyText(summaryText());
        }
    }

    const CUSTOM = { sum: sumHtml, cats: catsHtml, hi: hiHtml, export: exportHtml };

    function reportsPage(panel) {
        const host = panel.querySelector('[data-el="host"]');
        if (!host) return;
        if (!host.dataset.ready) {
            host.dataset.ready = "1";
            REPORT_CARDS.forEach(spec => {
                const card = document.createElement("section");
                card.className = "dash-card";
                card.dataset.kind = spec.kind;
                if (spec.id) { card.dataset.id = spec.id; card.dataset.key = "r_" + spec.id; card.dataset.title = spec.title; }
                host.appendChild(card);
            });
            host.addEventListener("click", event => {
                const card = event.target.closest(".dash-card");
                if (!card) return;
                if (card.dataset.kind === "chart") return pick(card, card.dataset.id, event);
                const tab = event.target.closest("button[data-rrange]"), act = event.target.closest("button[data-act]");
                if (tab) { rep.range = tab.dataset.rrange; reportsPage(panel); }
                else if (act) doAction(act.dataset.act);
            });
        }
        if (!panel.classList.contains("active")) return; // draw only when the page is open
        host.querySelectorAll(".dash-card").forEach(card => {
            if (card.dataset.kind === "chart") return draw(card, card.dataset.id);
            const html = CUSTOM[card.dataset.kind]();
            if (card.dataset.html !== html) { card.dataset.html = html; card.innerHTML = html; }
        });
    }

    window.dashRender = () => render();

    const css = document.createElement("style");
    css.textContent = `
    .dash-card{background:var(--card);border-radius:20px;padding:16px;margin:12px 0}
    .dash-card h3{margin:0 0 12px;font-size:1.05rem}
    .dash-card small{display:block;color:var(--muted);font-size:.75rem}
    .dash-card strong{display:block;font-size:1.35rem}
    .dash-head{display:flex;justify-content:space-between;align-items:center}
    .dash-tabs{display:flex;gap:4px;background:rgba(128,128,140,.15);border-radius:12px;padding:3px;margin:10px 0}
    .dash-tabs button{flex:1;border:0;background:none;color:var(--muted);padding:7px;border-radius:9px;font:inherit;font-size:.8rem}
    .dash-tabs button.on{background:rgba(128,128,140,.35);color:var(--white)}
    .dash-read{margin:6px 0}
    .dash-axis{display:flex;justify-content:space-between}
    .dash-tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .dash-tiles div{border:1px solid rgba(128,128,140,.25);border-radius:14px;padding:10px}
    .dash-tiles div:first-child{background:var(--red);color:#06121c;border:0}
    .dash-tiles div:first-child small{color:#06121c}
    .dash-ring{flex:none;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;
        background:radial-gradient(closest-side,var(--card) 80%,transparent 81%),conic-gradient(var(--red) calc(var(--p)*1%),rgba(128,128,140,.25) 0)}
    .dash-ring b{font-size:.85rem}
    .dash-bar{height:10px;border-radius:9px;background:rgba(128,128,140,.25);margin:14px 0;overflow:hidden}
    .dash-bar i{display:block;height:100%;border-radius:9px;background:var(--red)}
    .dash-card svg{width:100%;height:150px;touch-action:pan-y}
    .dash-card .grid{stroke:rgba(128,128,140,.2);fill:none}
    .dash-card polyline,.dash-card path{fill:none;stroke-width:2;vector-effect:non-scaling-stroke}
    .dash-card .now{stroke:var(--red)}
    .dash-card .old{stroke:rgba(128,128,140,.5)}
    .dash-card .bar{fill:var(--red)}
    .dash-card .ghost{fill:rgba(128,128,140,.3)}
    .dash-card .up{fill:var(--red);stroke:var(--red)}
    .dash-card .down{fill:#ff8a3d;stroke:#ff8a3d}
    .dash-card .cross{stroke:var(--muted);stroke-width:1;stroke-dasharray:3}
    .dash-card polygon{fill:var(--red-glow)}
    .dash-sub{color:var(--muted);font-size:.78rem;margin:-6px 0 2px}
    .dash-head h3{margin-bottom:10px}
    .dl{display:block;font-style:normal;font-size:.7rem;margin-top:3px;color:var(--muted)}
    .dl.good{color:#45c98b}.dl.bad{color:#ff6b5e}
    .dash-tiles div:first-child .dl{color:#06121c;opacity:.8}
    html[data-theme=light] .dash-tiles div:first-child,html[data-theme=light] .dash-tiles div:first-child small,html[data-theme=light] .dash-tiles div:first-child .dl{color:#fff}
    .hi-list{display:flex;flex-direction:column;gap:8px}
    .hi-list div{background:rgba(128,128,140,.12);border-radius:12px;padding:10px 12px;font-size:.88rem;line-height:1.45}
    .rep-actions{display:flex;flex-direction:column;gap:8px}
    .rep-actions button{border:0;border-radius:12px;padding:13px;font:inherit;font-weight:600;background:rgba(128,128,140,.2);color:var(--white)}
    .rep-actions button:first-child{background:var(--red);color:#06121c}
    html[data-theme=light] .rep-actions button:first-child{color:#fff}
    .dash-card .donut-wrap{margin-top:10px}
`;
    document.head.appendChild(css);

    // opening a page (also by back button or code) redraws it
    if (typeof window.showSection === "function") {
        const openPage = window.showSection;
        window.showSection = function () {
            const result = openPage.apply(this, arguments);
            setTimeout(render, 0);
            return result;
        };
    }

    let timer;
    const later = () => { clearTimeout(timer); timer = setTimeout(render, 80); };
    ["click", "change", "submit"].forEach(type => document.addEventListener(type, later, true));
    render();
});
