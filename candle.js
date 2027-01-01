// Balance chart (Binance-style): candles or line, 1D / 1W / 1M / 1Y, pinch / wheel zoom,
// drag to pan, crosshair, MA / EMA / BOLL / VOL / RSI, and % change per period.
window.addEventListener("load", () => {
    const panel = document.querySelector('#panels [data-panel="balance"]');
    if (!panel) return;

    const card = makeEl("section", "dash-card tv");
    card.innerHTML = `
        <div class="tv-top">
            <div><small>Total balance</small><strong class="tv-price">—</strong><span class="tv-delta"></span></div>
            <div class="tv-stats"></div>
        </div>
        <div class="tv-tabs tv-frames"></div>
        <div class="tv-info"></div>
        <div class="tv-wrap"><canvas></canvas><button type="button" class="tv-latest" hidden>Latest ›|</button></div>
        <div class="tv-tabs tv-inds"></div>
        <div class="tv-perf"></div>`;
    panel.prepend(card);
    const q = s => card.querySelector(s);
    const canvas = q("canvas"), info = q(".tv-info"), framesEl = q(".tv-frames"), indsEl = q(".tv-inds");
    const perfEl = q(".tv-perf"), priceEl = q(".tv-price"), deltaEl = q(".tv-delta"), statsEl = q(".tv-stats");
    const latestBtn = q(".tv-latest");

    const UP = "#2ebd85", DOWN = "#f6465d", C1 = "#f0b90b", C2 = "#e0529c", C3 = "#8d6bd6";
    const FRAMES = ["1D", "1W", "1M", "1Y"];
    const DEFAULT_COUNT = { "1D": 40, "1W": 30, "1M": 24, "1Y": 10 };
    const KEY = "lockedInChartPrefs";

    let prefs = { frame: "1D", type: "Candle", ma: true, ema: false, boll: false, vol: true, rsi: false };
    try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch (e) { /* ignore */ }
    if (!FRAMES.includes(prefs.frame)) prefs.frame = "1D";
    const savePrefs = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* ignore */ } };

    let all = [], daily = [], start = 0;
    let count = DEFAULT_COUNT[prefs.frame], back = 0;       // back = hidden candles on the right (can be negative = empty space)
    let cross = null;                                       // { x, y } in CSS px
    let geo = null;                                         // last drawn geometry (for hit tests)

    // ---------- data ----------
    const pad2 = n => String(n).padStart(2, "0");
    const dkey = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    const bucket = (date, frame) => {
        if (frame === "1Y") return date.slice(0, 4);
        if (frame === "1M") return date.slice(0, 7);
        if (frame === "1D") return date;
        const d = new Date(date + "T12:00");
        d.setDate(d.getDate() - d.getDay());
        return dkey(d);
    };
    const nextKey = (key, frame) => {
        if (frame === "1Y") return String(Number(key) + 1);
        if (frame === "1M") { const [y, m] = key.split("-").map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${pad2(m + 1)}`; }
        const d = new Date(key + "T12:00");
        d.setDate(d.getDate() + (frame === "1W" ? 7 : 1));
        return dkey(d);
    };

    function changes() {
        const goal = id => String(id).startsWith("goal:");
        const out = [];
        [...transactions].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).forEach(t => {
            let change = t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0;
            if (t.type === "transfer") change = (goal(t.wallet) ? t.amount : 0) - (goal(t.toWallet) ? t.amount : 0);
            change = Number(change) || 0;
            if (change && /^\d{4}-\d{2}-\d{2}$/.test(t.date)) out.push({ date: t.date, change });
        });
        return out;
    }

    function candles(frame, list, opening) {
        if (!list.length) return [];
        let balance = opening;
        const map = new Map();
        list.forEach(({ date, change }) => {
            const key = bucket(date, frame);
            const c = map.get(key) || { key, o: balance, h: balance, l: balance, v: 0 };
            balance += change;
            c.c = balance;
            c.h = Math.max(c.h, balance);
            c.l = Math.min(c.l, balance);
            c.v += Math.abs(change);
            map.set(key, c);
        });
        // fill empty periods with flat candles so time looks continuous, up to today
        const out = [];
        const endKey = bucket(getLocalDate(), frame);
        let key = [...map.keys()][0], prev = opening, guard = 0;
        while (key <= endKey && guard++ < 4000) {
            const c = map.get(key) || { key, o: prev, h: prev, l: prev, c: prev, v: 0 };
            out.push(c);
            prev = c.c;
            key = nextKey(key, frame);
        }
        return out;
    }

    const sma = (arr, n) => arr.map((_, i) => i + 1 < n ? NaN : arr.slice(i + 1 - n, i + 1).reduce((a, b) => a + b, 0) / n);
    const ema = (arr, n) => { const k = 2 / (n + 1); let p = arr[0]; return arr.map((v, i) => (p = i ? v * k + p * (1 - k) : v)); };
    function rsi(arr, n) {
        const out = arr.map(() => NaN);
        if (arr.length <= n) return out;
        let gain = 0, loss = 0;
        for (let i = 1; i <= n; i++) { const d = arr[i] - arr[i - 1]; if (d >= 0) gain += d; else loss -= d; }
        gain /= n; loss /= n;
        out[n] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
        for (let i = n + 1; i < arr.length; i++) {
            const d = arr[i] - arr[i - 1];
            gain = (gain * (n - 1) + Math.max(d, 0)) / n;
            loss = (loss * (n - 1) + Math.max(-d, 0)) / n;
            out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
        }
        return out;
    }

    function build() {
        start = wallets.reduce((a, w) => a + (Number(w.opening) || 0), 0);
        const list = changes();
        daily = candles("1D", list, start);
        all = prefs.frame === "1D" ? daily : candles(prefs.frame, list, start);
        const closes = all.map(c => c.c);
        const ma7 = sma(closes, 7), ma25 = sma(closes, 25), e7 = ema(closes, 7), e25 = ema(closes, 25);
        const mid = sma(closes, 20);
        const r6 = rsi(closes, 6), r14 = rsi(closes, 14), r24 = rsi(closes, 24);
        all.forEach((c, i) => {
            c.ma7 = ma7[i]; c.ma25 = ma25[i]; c.e7 = e7[i]; c.e25 = e25[i];
            c.mid = mid[i];
            if (i >= 19) {
                const w = closes.slice(i - 19, i + 1);
                const sd = Math.sqrt(w.reduce((a, b) => a + (b - mid[i]) ** 2, 0) / 20);
                c.up = mid[i] + 2 * sd; c.dn = mid[i] - 2 * sd;
            } else { c.up = NaN; c.dn = NaN; }
            c.r6 = r6[i]; c.r14 = r14[i]; c.r24 = r24[i];
        });
        paintHead();
    }

    // ---------- formatting ----------
    const f0 = n => Math.round(n).toLocaleString("en-US");
    const fp = (n, dec) => (dec ? n.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : f0(n));
    const peso = n => (n < 0 ? "−₱" : "₱") + f0(Math.abs(n));
    const pct = (a, b) => b > 0 ? (a - b) / b * 100 : NaN;
    const signed = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(2) + "%";
    const niceStep = (range, ticks) => {
        const raw = range / ticks, p = 10 ** Math.floor(Math.log10(raw || 1)), m = raw / p;
        return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
    };
    const labelFor = key => {
        if (prefs.frame === "1Y") return key;
        const [y, m, d] = key.split("-").map(Number);
        const mon = new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short" });
        return prefs.frame === "1M" ? `${mon} ${String(y).slice(2)}` : `${mon} ${d}`;
    };

    // ---------- header / period change ----------
    const isHidden = () => (localStorage.getItem("lockedInHiddenAreas") || "").includes("balance");

    function paintHead() {
        if (isHidden() || !all.length) {
            priceEl.textContent = isHidden() ? "₱•••••" : "—";
            priceEl.style.color = "";
            deltaEl.textContent = "";
            statsEl.innerHTML = "";
            perfEl.innerHTML = "";
            return;
        }
        const last = daily[daily.length - 1], prev = daily.length > 1 ? daily[daily.length - 2].c : start;
        priceEl.textContent = peso(last.c);
        const dir = last.c >= prev;
        priceEl.style.color = dir ? UP : DOWN;
        const p = pct(last.c, prev);
        deltaEl.innerHTML = `<span style="color:${dir ? UP : DOWN}">${dir ? "▲" : "▼"} ${peso(Math.abs(last.c - prev))}${isNaN(p) ? "" : " (" + signed(p) + ")"}</span> <em>today</em>`;

        const rows = [["Today", 1], ["7 Days", 7], ["30 Days", 30], ["90 Days", 90], ["180 Days", 180], ["1 Year", 365]];
        perfEl.innerHTML = rows.map(([label, n]) => {
            const idx = daily.length - 1 - n;
            const base = idx >= 0 ? daily[idx].c : start;
            const d = last.c - base, pc = pct(last.c, base);
            const text = isNaN(pc) ? (d === 0 ? "0" : (d > 0 ? "+" : "−") + "₱" + f0(Math.abs(d))) : signed(pc);
            return `<div><small>${label}</small><b style="color:${d > 0 ? UP : d < 0 ? DOWN : "inherit"}">${text}</b></div>`;
        }).join("");
    }

    // ---------- drawing ----------
    function clampView(W) {
        const len = all.length;
        const maxCount = Math.max(60, len + 10);
        count = Math.max(6, Math.min(count, maxCount));
        const right = len - back;
        const lo = Math.min(len, count * 0.3), hi = len + count * 0.35;
        back = len - Math.max(lo, Math.min(right, hi));
    }

    function draw() {
        if (!panel.classList.contains("active")) return;
        const W = canvas.clientWidth, H = canvas.clientHeight;
        if (!W || !H) return;
        const ratio = window.devicePixelRatio || 1;
        if (canvas.width !== Math.round(W * ratio) || canvas.height !== Math.round(H * ratio)) {
            canvas.width = Math.round(W * ratio);
            canvas.height = Math.round(H * ratio);
        }
        const g = canvas.getContext("2d");
        g.setTransform(ratio, 0, 0, ratio, 0, 0);
        g.clearRect(0, 0, W, H);

        const cs = getComputedStyle(card);
        const muted = cs.getPropertyValue("--muted").trim() || "#8a8f9c";
        const fg = cs.getPropertyValue("--white").trim() || "#fff";
        const tag = cs.getPropertyValue("--card-light").trim() || "#222";
        const grid = "rgba(128,128,140,.16)";
        const font = "11px 'DM Sans', system-ui, sans-serif";
        g.font = font;

        if (isHidden() || !all.length) {
            geo = null;
            g.fillStyle = muted;
            g.textAlign = "center";
            g.fillText(isHidden() ? "Unhide your balance to see the chart (eye button)." : "No transactions yet. Add one and your chart appears here.", W / 2, H / 2);
            g.textAlign = "left";
            info.innerHTML = "";
            latestBtn.hidden = true;
            return;
        }

        clampView(W);
        const axisW = 58, plotW = W - axisW, xAxisH = 20;
        const usable = H - xAxisH;
        const volH = prefs.vol ? Math.round(usable * 0.16) : 0;
        const rsiH = prefs.rsi ? Math.round(usable * 0.22) : 0;
        const gap = (volH ? 6 : 0) + (rsiH ? 6 : 0);
        const mainTop = 8, mainBottom = usable - volH - rsiH - gap;
        const volTop = mainBottom + 6, volBottom = volTop + volH;
        const rsiTop = (volH ? volBottom : mainBottom) + 6, rsiBottom = rsiTop + rsiH;

        const len = all.length;
        const barW = plotW / count;
        const left = (len - back) - count;
        const cx = i => (i + .5 - left) * barW;
        const first = Math.max(0, Math.floor(left)), lastI = Math.min(len - 1, Math.ceil(left + count) - 1);
        if (lastI < first) return;
        const vis = all.slice(first, lastI + 1);

        // price range
        let max = -Infinity, min = Infinity;
        vis.forEach(c => {
            const hi = prefs.type === "Line" ? c.c : c.h, lo = prefs.type === "Line" ? c.c : c.l;
            if (hi > max) max = hi;
            if (lo < min) min = lo;
            if (prefs.boll && !isNaN(c.up)) { max = Math.max(max, c.up); min = Math.min(min, c.dn); }
        });
        if (max === min) { max += 1; min -= 1; }
        const padV = (max - min) * .1;
        const top = max + padV, bot = min - padV;
        const y = v => mainTop + (top - v) / (top - bot) * (mainBottom - mainTop);
        const unY = py => top - (py - mainTop) / (mainBottom - mainTop) * (top - bot);
        const dec = (top - bot) < 10 ? 2 : 0;

        // grid + right axis
        const step = niceStep(top - bot, 5);
        g.textBaseline = "middle";
        for (let v = Math.ceil(bot / step) * step; v < top; v += step) {
            g.fillStyle = grid;
            g.fillRect(0, Math.round(y(v)), plotW, 1);
            g.fillStyle = muted;
            g.fillText(fp(v, dec), plotW + 6, y(v));
        }
        // x labels
        g.textBaseline = "alphabetic";
        const every = Math.max(1, Math.ceil(84 / barW));
        g.textAlign = "center";
        for (let i = first; i <= lastI; i++) {
            if ((i - first) % every !== 0 && i !== first) continue;
            const x = cx(i);
            if (x < 20 || x > plotW - 20) continue;
            g.fillStyle = grid;
            g.fillRect(Math.round(x), mainTop, 1, usable - mainTop);
            g.fillStyle = muted;
            g.fillText(labelFor(all[i].key), x, H - 5);
        }
        g.textAlign = "left";

        g.save();
        g.beginPath();
        g.rect(0, 0, plotW, H);
        g.clip();

        // bollinger band
        if (prefs.boll) {
            g.beginPath();
            let started = false;
            for (let i = first; i <= lastI; i++) { const c = all[i]; if (isNaN(c.up)) continue; g[started ? "lineTo" : "moveTo"](cx(i), y(c.up)); started = true; }
            for (let i = lastI; i >= first; i--) { const c = all[i]; if (isNaN(c.dn)) continue; g.lineTo(cx(i), y(c.dn)); }
            g.fillStyle = "rgba(141,107,214,.10)";
            g.fill();
        }

        // candles or line
        if (prefs.type === "Line") {
            const grad = g.createLinearGradient(0, mainTop, 0, mainBottom);
            grad.addColorStop(0, "rgba(77,163,255,.32)");
            grad.addColorStop(1, "rgba(77,163,255,0)");
            g.beginPath();
            vis.forEach((c, k) => g[k ? "lineTo" : "moveTo"](cx(first + k), y(c.c)));
            g.strokeStyle = "#4da3ff";
            g.lineWidth = 1.8;
            g.lineJoin = "round";
            g.stroke();
            g.lineTo(cx(lastI), mainBottom);
            g.lineTo(cx(first), mainBottom);
            g.fillStyle = grad;
            g.fill();
            g.lineWidth = 1;
        } else {
            const bw = Math.max(1, barW * .7);
            vis.forEach((c, k) => {
                const x = cx(first + k), col = c.c >= c.o ? UP : DOWN;
                g.fillStyle = col;
                g.fillRect(Math.round(x) - .5, y(c.h), 1, Math.max(1, y(c.l) - y(c.h)));
                const yo = y(c.o), yc = y(c.c);
                g.fillRect(Math.round(x - bw / 2), Math.min(yo, yc), Math.max(1, Math.round(bw)), Math.max(1.5, Math.abs(yo - yc)));
            });
        }

        const line = (key, color, a = first, b = lastI) => {
            g.beginPath();
            let on = false;
            for (let i = a; i <= b; i++) { const v = all[i][key]; if (isNaN(v)) { on = false; continue; } g[on ? "lineTo" : "moveTo"](cx(i), y(v)); on = true; }
            g.strokeStyle = color;
            g.lineWidth = 1.2;
            g.stroke();
        };
        if (prefs.ma) { line("ma7", C1); line("ma25", C2); }
        if (prefs.ema) { line("e7", C1); line("e25", C2); }
        if (prefs.boll) { line("mid", C1); line("up", C2); line("dn", C3); }

        // volume
        if (volH) {
            const mv = Math.max(...vis.map(c => c.v), 1);
            g.globalAlpha = .55;
            vis.forEach((c, k) => {
                const h = c.v / mv * (volH - 4), bw = Math.max(1, barW * .7);
                g.fillStyle = c.c >= c.o ? UP : DOWN;
                g.fillRect(Math.round(cx(first + k) - bw / 2), volBottom - h, Math.max(1, Math.round(bw)), h);
            });
            g.globalAlpha = 1;
        }
        // RSI
        if (rsiH) {
            const ry = v => rsiTop + (100 - v) / 100 * (rsiBottom - rsiTop);
            g.strokeStyle = "rgba(128,128,140,.35)";
            g.setLineDash([4, 4]);
            [30, 70].forEach(v => { g.beginPath(); g.moveTo(0, ry(v)); g.lineTo(plotW, ry(v)); g.stroke(); });
            g.setLineDash([]);
            [["r6", C1], ["r14", C2], ["r24", C3]].forEach(([key, color]) => {
                g.beginPath();
                let on = false;
                for (let i = first; i <= lastI; i++) { const v = all[i][key]; if (isNaN(v)) { on = false; continue; } g[on ? "lineTo" : "moveTo"](cx(i), ry(v)); on = true; }
                g.strokeStyle = color;
                g.lineWidth = 1.1;
                g.stroke();
            });
        }

        // high / low markers
        if (prefs.type === "Candle") {
            let hi = first, lo = first;
            vis.forEach((c, k) => { if (c.h > all[hi].h) hi = first + k; if (c.l < all[lo].l) lo = first + k; });
            g.font = "10px 'DM Sans', system-ui, sans-serif";
            g.fillStyle = muted;
            g.strokeStyle = muted;
            [[hi, all[hi].h], [lo, all[lo].l]].forEach(([i, v]) => {
                const x = cx(i), yy = y(v), right = x < plotW - 90;
                g.beginPath();
                g.moveTo(x, yy);
                g.lineTo(x + (right ? 10 : -10), yy);
                g.stroke();
                g.textBaseline = "middle";
                g.textAlign = right ? "left" : "right";
                g.fillText(fp(v, dec), x + (right ? 13 : -13), yy);
            });
            g.textAlign = "left";
            g.font = font;
        }
        g.restore();

        // last price line + tag
        const lastC = all[len - 1];
        const ly = y(lastC.c);
        const lastCol = lastC.c >= lastC.o ? UP : DOWN;
        if (ly > mainTop && ly < mainBottom) {
            g.strokeStyle = lastCol;
            g.setLineDash([3, 3]);
            g.beginPath();
            g.moveTo(0, ly);
            g.lineTo(plotW, ly);
            g.stroke();
            g.setLineDash([]);
            const t = fp(lastC.c, dec);
            g.fillStyle = lastCol;
            g.fillRect(plotW + 1, ly - 9, axisW - 1, 18);
            g.fillStyle = "#fff";
            g.textBaseline = "middle";
            g.fillText(t, plotW + 6, ly);
        }

        // crosshair
        let sel = all[Math.min(lastI, len - 1)];
        let selIdx = Math.min(lastI, len - 1);
        if (cross && cross.x >= 0 && cross.x <= plotW) {
            const i = Math.max(first, Math.min(lastI, Math.floor(cross.x / barW + left)));
            selIdx = i;
            sel = all[i];
            const x = Math.round(cx(i));
            g.strokeStyle = muted;
            g.setLineDash([4, 4]);
            g.beginPath();
            g.moveTo(x + .5, mainTop);
            g.lineTo(x + .5, usable);
            if (cross.y >= mainTop && cross.y <= mainBottom) {
                g.moveTo(0, cross.y);
                g.lineTo(plotW, cross.y);
            }
            g.stroke();
            g.setLineDash([]);
            g.textBaseline = "middle";
            if (cross.y >= mainTop && cross.y <= mainBottom) {
                g.fillStyle = tag;
                g.fillRect(plotW + 1, cross.y - 9, axisW - 1, 18);
                g.fillStyle = fg;
                g.fillText(fp(unY(cross.y), dec), plotW + 6, cross.y);
            }
            const label = labelFor(sel.key);
            const tw = g.measureText(label).width + 14;
            const bx = Math.max(0, Math.min(plotW - tw, x - tw / 2));
            g.fillStyle = tag;
            g.fillRect(bx, usable + 1, tw, 18);
            g.fillStyle = fg;
            g.textAlign = "center";
            g.fillText(label, bx + tw / 2, usable + 10);
            g.textAlign = "left";
        }

        geo = { plotW, barW, left, first, lastI, mainTop, mainBottom };
        paintInfo(sel, selIdx, vis);
        latestBtn.hidden = back <= 1;
    }

    function paintInfo(c, i, vis) {
        const prev = i > 0 ? all[i - 1].c : start;
        const ch = c.c - prev, p = pct(c.c, prev), col = ch >= 0 ? UP : DOWN;
        const num = (n, color) => `<b style="color:${color || "inherit"}">${f0(n)}</b>`;
        const amp = c.l > 0 ? ((c.h - c.l) / c.l * 100).toFixed(2) + "%" : "—";
        let html = `<div><span class="k">${labelFor(c.key)}</span> O ${num(c.o)} H ${num(c.h)} L ${num(c.l)} C ${num(c.c, col)} ` +
            `<b style="color:${col}">${isNaN(p) ? (ch >= 0 ? "+" : "−") + "₱" + f0(Math.abs(ch)) : signed(p)}</b> Range ${amp}</div>`;
        const ind = [];
        const v = (label, val, color) => isNaN(val) ? "" : `<span style="color:${color}">${label} ${f0(val)}</span>`;
        if (prefs.ma) ind.push(v("MA(7)", c.ma7, C1), v("MA(25)", c.ma25, C2));
        if (prefs.ema) ind.push(v("EMA(7)", c.e7, C1), v("EMA(25)", c.e25, C2));
        if (prefs.boll) ind.push(v("BOLL", c.mid, C1), v("UP", c.up, C2), v("LB", c.dn, C3));
        if (prefs.rsi) ind.push(v("RSI(6)", c.r6, C1), v("RSI(14)", c.r14, C2), v("RSI(24)", c.r24, C3));
        if (prefs.vol) ind.push(`<span>Moved ₱${f0(c.v)}</span>`);
        if (ind.length) html += `<div class="ind">${ind.join(" ")}</div>`;
        info.innerHTML = html;

        const hi = Math.max(...vis.map(x => x.h)), lo = Math.min(...vis.map(x => x.l)), moved = vis.reduce((a, x) => a + x.v, 0);
        statsEl.innerHTML = `<div><small>High</small><b>${f0(hi)}</b></div><div><small>Low</small><b>${f0(lo)}</b></div><div><small>Moved</small><b>${f0(moved)}</b></div>`;
    }

    // ---------- controls ----------
    function paintTabs() {
        const add = (host, label, on, action, cls) => {
            const b = makeEl("button", (on ? "on " : "") + (cls || ""), label);
            b.type = "button";
            b.addEventListener("click", () => { action(); savePrefs(); paintTabs(); draw(); });
            host.appendChild(b);
        };
        framesEl.innerHTML = "";
        FRAMES.forEach(f => add(framesEl, f, f === prefs.frame, () => {
            prefs.frame = f; count = DEFAULT_COUNT[f]; back = 0; cross = null; build();
        }));
        add(framesEl, prefs.type === "Candle" ? "Candle" : "Line", false, () => { prefs.type = prefs.type === "Candle" ? "Line" : "Candle"; }, "wide");
        add(framesEl, "−", false, () => zoomBy(1.35), "sq");
        add(framesEl, "+", false, () => zoomBy(1 / 1.35), "sq");
        add(framesEl, card.classList.contains("full") ? "✕" : "⤢", false, toggleFull, "sq");
        indsEl.innerHTML = "";
        [["MA", "ma"], ["EMA", "ema"], ["BOLL", "boll"], ["VOL", "vol"], ["RSI", "rsi"]].forEach(([label, key]) =>
            add(indsEl, label, prefs[key], () => { prefs[key] = !prefs[key]; }));
    }

    function zoomBy(factor, anchorX) {
        if (!geo) { count *= factor; return; }
        const a = anchorX === undefined ? geo.plotW : anchorX;      // default: keep the newest candles in place
        const idx = geo.left + a / geo.barW;
        count = Math.max(6, Math.min(count * factor, Math.max(60, all.length + 10)));
        const newLeft = idx - a / (geo.plotW / count);
        back = all.length - (newLeft + count);
    }

    // Full screen: the body lock always follows the card, so scroll can never stay stuck.
    function syncLock() {
        document.body.classList.toggle("tv-locked", card.classList.contains("full"));
    }
    function setFull(on, fromBack) {
        if (card.classList.contains("full") === on) return;
        card.classList.toggle("full", on);
        syncLock();
        if (on) { try { history.pushState({ tvFull: 1 }, ""); } catch (e) { /* ignore */ } }
        else if (!fromBack && history.state && history.state.tvFull) { try { history.back(); } catch (e) { /* ignore */ } }
        cross = null;
        paintTabs();
        setTimeout(draw, 30);
    }
    function toggleFull() { setFull(!card.classList.contains("full")); }
    document.addEventListener("keydown", e => { if (e.key === "Escape") setFull(false); });
    window.addEventListener("popstate", () => setFull(false, true));      // phone back button
    window.addEventListener("pagehide", () => document.body.classList.remove("tv-locked"));
    new MutationObserver(() => { if (!panel.classList.contains("active")) setFull(false); syncLock(); })
        .observe(panel, { attributes: true, attributeFilter: ["class"] });
    // safety net: never leave the page locked if the chart is not full screen
    setInterval(() => { if (!card.classList.contains("full") && document.body.classList.contains("tv-locked")) syncLock(); }, 1000);
    latestBtn.addEventListener("click", () => { back = 0; draw(); });

    // ---------- gestures ----------
    const pts = new Map();
    let moved = 0, pinch = 0, vel = 0, lastT = 0, raf = 0, downAt = 0;
    const px = e => e.clientX - canvas.getBoundingClientRect().left;
    const py = e => e.clientY - canvas.getBoundingClientRect().top;

    canvas.addEventListener("pointerdown", e => {
        cancelAnimationFrame(raf);
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 1) { moved = 0; vel = 0; downAt = Date.now(); }
        pinch = 0;
    });
    canvas.addEventListener("pointermove", e => {
        if (!pts.has(e.pointerId)) {
            if (e.pointerType === "mouse") { cross = { x: px(e), y: py(e) }; draw(); }
            return;
        }
        const p = pts.get(e.pointerId), dx = e.clientX - p.x;
        p.x = e.clientX; p.y = e.clientY;
        moved += Math.abs(dx) + Math.abs(e.movementY || 0) * 0;
        if (pts.size >= 2) {
            const [a, b] = [...pts.values()];
            const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
            if (pinch && geo) zoomBy(pinch / dist, (a.x + b.x) / 2 - canvas.getBoundingClientRect().left);
            pinch = dist;
            moved += 10;
            cross = null;
        } else if (geo) {
            if (Math.abs(dx) > 0) {
                back += dx / geo.barW;
                const now = performance.now();
                vel = dx / geo.barW / Math.max(1, now - lastT) * 16;
                lastT = now;
                cross = e.pointerType === "mouse" ? { x: px(e), y: py(e) } : null;
            }
        }
        draw();
    });
    const release = e => {
        const was = pts.size;
        pts.delete(e.pointerId);
        pinch = 0;
        if (e.type === "pointerup" && was === 1 && moved < 6) {
            const x = px(e), y = py(e);
            if (e.pointerType === "mouse") cross = { x, y };
            else cross = cross && Math.abs(cross.x - x) < 14 && Math.abs(cross.y - y) < 14 ? null : { x, y };
            draw();
        } else if (was === 1 && Math.abs(vel) > .05 && geo) {
            const glide = () => {
                vel *= .93;
                back += vel;
                draw();
                if (Math.abs(vel) > .02) raf = requestAnimationFrame(glide);
            };
            raf = requestAnimationFrame(glide);
        }
    };
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && !pts.size) { cross = null; draw(); } });
    canvas.addEventListener("dblclick", () => { count = DEFAULT_COUNT[prefs.frame]; back = 0; cross = null; draw(); });
    canvas.addEventListener("wheel", e => {
        if (!geo) return;
        e.preventDefault();
        if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) back -= (e.deltaX || e.deltaY) / geo.barW;
        else zoomBy(e.deltaY > 0 ? 1.12 : 1 / 1.12, px(e));
        draw();
    }, { passive: false });

    // ---------- style ----------
    const css = document.createElement("style");
    css.textContent = `
    .tv-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:10px}
    .tv-top small{display:block;color:var(--muted);font-size:.7rem}
    .tv-price{display:block;font-family:'Space Grotesk',sans-serif;font-size:1.9rem;line-height:1.15}
    .tv-delta{font-size:.78rem}.tv-delta em{color:var(--muted);font-style:normal}
    .tv-stats{display:grid;grid-template-columns:auto auto;gap:2px 14px;font-size:.72rem;text-align:right}
    .tv-stats div{display:flex;gap:10px;justify-content:space-between}.tv-stats small{display:inline}
    .tv-tabs{display:flex;gap:4px;margin:6px 0}
    .tv-tabs button{flex:1;border:0;border-radius:8px;padding:8px 0;background:rgba(128,128,140,.13);color:var(--muted);font:inherit;font-size:.74rem;cursor:pointer}
    .tv-tabs button.wide{flex:1.6}.tv-tabs button.sq{flex:.7}
    .tv-tabs button.on{background:rgba(128,128,140,.38);color:var(--white)}
    .tv-info{font-size:.68rem;color:var(--muted);min-height:2.6em;line-height:1.5}
    .tv-info b{font-weight:600}.tv-info .k{color:var(--white);font-weight:600}.tv-info .ind{display:flex;flex-wrap:wrap;gap:4px 10px}
    .tv-wrap{position:relative}
    .tv canvas{display:block;width:100%;height:340px;touch-action:pan-y;cursor:crosshair;user-select:none}
    .tv-latest{position:absolute;right:62px;bottom:28px;border:0;border-radius:999px;padding:6px 11px;background:rgba(128,128,140,.5);color:var(--white);font:inherit;font-size:.7rem;cursor:pointer}
    .tv-perf{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-top:10px;text-align:left}
    .tv-perf small{display:block;color:var(--muted);font-size:.62rem}.tv-perf b{font-size:.74rem}
    .tv.full{position:fixed;inset:0;z-index:70;margin:0;border-radius:0;display:flex;flex-direction:column;padding:calc(14px + env(safe-area-inset-top,0px)) 14px 14px;background:var(--bg)}
    .tv.full .tv-wrap{flex:1;min-height:0}.tv.full canvas{height:100%;touch-action:none}
    body.tv-locked{overflow:hidden}
    @media (max-width:420px){.tv-perf{grid-template-columns:repeat(3,1fr);gap:8px 4px}}`;
    document.head.appendChild(css);

    const refresh = () => setTimeout(() => { build(); draw(); }, 100);
    document.addEventListener("click", e => { if (!card.contains(e.target)) refresh(); }, true);
    if (window.ResizeObserver) new ResizeObserver(() => draw()).observe(canvas);
    window.addEventListener("resize", draw);
    new MutationObserver(() => { build(); draw(); }).observe(panel, { attributes: true, attributeFilter: ["class"] });
    paintTabs();
    refresh();
});
