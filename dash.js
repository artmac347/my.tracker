// Ring, progress bar at 7-day chart sa itaas ng bawat page
window.addEventListener("load", () => {
    const keys = [...Array(7)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - 6 + i);
        return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-");
    });
    const now = keys[6];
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
                    ["Heaviest (kg)", Math.max(0, ...days.flatMap(k => (fitness.workouts[k] || []).map(w => Number(w.weight) || 0)))],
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
        const s = state[id] || (state[id] = { range: "Week", type: d.type || "Line", pick: null });
        const show = d.show;
        const list = buckets(s.range, 0), data = values(d, list), old = values(d, buckets(s.range, 1));
        const i = s.pick === null ? (s.range === "Year" ? new Date().getMonth() : data.length - 1) : s.pick;
        const tabs = (items, key) => `<div class="dash-tabs">${items.map(v =>
            `<button type="button" data-${key}="${v}" class="${s[key] === v ? "on" : ""}">${v}</button>`).join("")}</div>`;
        const pct = d.goal && d.goal[1] ? Math.min(100, Math.round(d.goal[0] / d.goal[1] * 100)) : null;
        const days = list.flatMap(b => b.days);
        const html = `<div class="dash-head"><h3>${d.title}</h3>${pct === null ? "" : `<div class="dash-ring" style="--p:${pct}"><b>${pct}%</b></div>`}</div>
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

    function render() {
        document.querySelectorAll("#panels [data-panel]").forEach(panel => {
            const id = panel.dataset.panel;
            if (!DATA[id]) return;
            let card = panel.querySelector(":scope > .dash-card");
            if (!card) {
                card = document.createElement("section");
                card.className = "dash-card";
                panel.prepend(card);
                const pick = event => {
                    const s = state[id], button = event.target.closest("button[data-range],button[data-type]");
                    const svg = event.target.closest("svg");
                    if (button) {
                        if (button.dataset.range) { s.range = button.dataset.range; s.pick = null; }
                        else s.type = button.dataset.type;
                    } else if (svg) {
                        const box = svg.getBoundingClientRect(), n = buckets(s.range, 0).length;
                        s.pick = Math.max(0, Math.min(n - 1, Math.floor((event.clientX - box.left) / (box.width || 1) * n)));
                    } else return;
                    draw(card, id);
                };
                card.addEventListener("click", pick);
            }
            draw(card, id);
        });
    }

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
    .dash-card polygon{fill:var(--red-glow)}`;
    document.head.appendChild(css);

    let timer;
    const later = () => { clearTimeout(timer); timer = setTimeout(render, 80); };
    ["click", "change", "submit"].forEach(type => document.addEventListener(type, later, true));
    render();
});
