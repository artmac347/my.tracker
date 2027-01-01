 // ========================================
// LOCKED IN. V13
// Daily Task + Mga Trabaho + Vitamins + Utang + Calories, Workout, Timbang
// + Money Manager + Attendance + All Records + Settings
// ========================================


// ========================================
// BASIC HELPERS
// ========================================

const panelsHost = document.getElementById("panels");
const menuBtn = document.getElementById("menuBtn");
const sectionTitle = document.getElementById("sectionTitle");

function getLocalDate(date = new Date()) {

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function parseDate(dateKey) {

    const [year, month, day] = dateKey.split("-").map(Number);

    return new Date(year, month - 1, day);
}

const today = getLocalDate();

function readJSON(key, fallback) {

    try {

        const value = JSON.parse(localStorage.getItem(key));

        return value === null || value === undefined
            ? fallback
            : value;

    } catch (error) {

        return fallback;

    }

}

// ---------- Itago / ipakita ang pera (parang GCash na mata) ----------
const HIDDEN_MONEY = "₱•••••";

var moneyHidden = false;

try {

    moneyHidden = localStorage.getItem("lockedInHideMoney") === "1";

} catch (error) {

    moneyHidden = false;

}

function peso(amount) {

    if (moneyHidden) return HIDDEN_MONEY;

    return "₱" + Number(amount || 0).toLocaleString(
        "en-PH",
        { maximumFractionDigits: 2 }
    );

}

function shortDate(date) {

    return date.toLocaleDateString(
        "en-US",
        { month: "short", day: "numeric" }
    );

}

function makeEl(tag, className, text) {

    const el = document.createElement(tag);

    if (className) el.className = className;

    if (text !== undefined) el.textContent = text;

    return el;

}


// ========================================
// SETTINGS DATA
// ========================================

const STORAGE_KEYS = [
    "lockedInHabits",
    "lockedInHistory",
    "lockedInDate",
    "lockedInVitamins",
    "lockedInVitaminsHistory",
    "lockedInVitaminsDate",
    "lockedInWork",
    "lockedInJobs",
    "lockedInJobLogs",
    "lockedInWallets",
    "lockedInTransactions",
    "lockedInBudgets",
    "lockedInAttendance",
    "lockedInDebts",
    "lockedInGoals",
    "lockedInFitness",
    "lockedInNav",
    "lockedInSettings"
];

// Mga key na plain na petsa ang laman (hindi JSON)
const DATE_KEYS = ["lockedInDate", "lockedInVitaminsDate"];

let settings = {
    name: "",
    weekMode: "rolling", // "rolling" o "fixed"
    workWallet: "",      // "" = unang wallet, "off" = huwag i-record
    workGas: true,       // i-record ang gas ng construction bilang gastos
    ...readJSON("lockedInSettings", {})
};

function saveSettings() {

    localStorage.setItem(
        "lockedInSettings",
        JSON.stringify(settings)
    );

}

// 7 araw para sa weekly stats ng habits/vitamins
function getWeekDates(anchor) {

    const dates = [];

    const y = anchor.getFullYear();
    const m = anchor.getMonth();
    const d = anchor.getDate();

    const startOffset = settings.weekMode === "fixed"
        ? -anchor.getDay()
        : -6;

    for (let i = 0; i < 7; i++) {

        dates.push(new Date(y, m, d + startOffset + i));

    }

    return dates;

}

// laging Sun–Sat (para sa sahod kada linggo)
function getSunSatDates(anchor) {

    const dates = [];

    const y = anchor.getFullYear();
    const m = anchor.getMonth();
    const d = anchor.getDate();

    for (let i = 0; i < 7; i++) {

        dates.push(new Date(y, m, d - anchor.getDay() + i));

    }

    return dates;

}


// ========================================
// TOAST
// ========================================

const toast = makeEl("div", "li-toast");

document.body.appendChild(toast);

let toastTimer;

function showToast(message) {

    toast.textContent = message;

    toast.style.display = "block";

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.style.display = "none";
    }, 2600);

}


// ========================================
// SHARED: BAR CHART
// items: [{ dateKey, date, name, pct }]
// ========================================

function renderBars(container, items, activeKey, onPick) {

    container.innerHTML = "";

    items.forEach(item => {

        const column = makeEl("div", "chart-column");

        if (item.dateKey === activeKey) {
            column.classList.add("active");
        }

        const track = makeEl("div", "chart-track");

        const fill = makeEl("div", "chart-fill");

        fill.style.height = item.pct + "%";

        track.appendChild(fill);

        column.appendChild(track);

        column.appendChild(makeEl("small", "", item.name));

        if (item.dateKey <= today) {

            column.style.cursor = "pointer";

            column.addEventListener("click", () => {
                onPick(item.dateKey, item.date);
            });

        } else {

            column.style.opacity = "0.45";

        }

        container.appendChild(column);

    });

}


// ========================================
// CHECKLIST TRACKER (Habits at Vitamins)
// ========================================

function checklistTemplate(c) {

    return `
        <section class="date-section">
            <div>
                <p class="eyebrow">TODAY</p>
                <h2 data-el="currentDate">Loading...</h2>
            </div>

            <div class="streak">
                <span>🔥</span>
                <div>
                    <strong data-el="streakCount">0</strong>
                    <small>DAY STREAK</small>
                </div>
            </div>
        </section>

        <section class="progress-card">
            <div class="progress-heading">
                <div>
                    <p class="eyebrow">DAILY PROGRESS</p>
                    <h2>${c.tagline}</h2>
                </div>
                <span class="progress-percent" data-el="progressPercent">0%</span>
            </div>

            <div class="progress-track">
                <div class="progress-fill" data-el="progressBar"></div>
            </div>

            <p class="progress-caption" data-el="progressText">
                0 of 0 ${c.noun} completed
            </p>
        </section>

        <section class="habits-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">${c.eyebrow}</p>
                    <h2>${c.title}</h2>
                </div>
                <span class="item-count" data-el="itemCount">0 ${c.nounUpper}</span>
            </div>

            <form class="habit-form" data-el="form">
                <input type="text" data-el="input"
                    placeholder="${c.placeholder}"
                    maxlength="50" required>
                <button type="submit">+</button>
            </form>

            <div class="habit-list" data-el="list"></div>
        </section>

        <section class="calendar-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">YOUR HISTORY</p>
                    <h2>Monthly Overview</h2>
                </div>
            </div>

            <div class="calendar-card">
                <div class="calendar-header">
                    <button type="button" data-el="prevMonth">‹</button>
                    <h3 data-el="monthLabel">Month Year</h3>
                    <button type="button" data-el="nextMonth">›</button>
                </div>

                <div class="calendar-grid" data-el="calendarGrid"></div>

                <div class="calendar-legend">
                    <span><i class="legend-complete"></i> Complete</span>
                    <span><i class="legend-partial"></i> Partial</span>
                    <span><i class="legend-empty"></i> No record</span>
                </div>

                <div class="selected-day" data-el="selectedDay">
                    Select a date to view its history.
                </div>
            </div>
        </section>

        <section class="stats-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">YOUR PERFORMANCE</p>
                    <h2>Weekly Statistics</h2>
                </div>
            </div>

            <div class="stats-card">
                <div class="stats-top">
                    <div>
                        <small data-el="weeklyRange">LAST 7 DAYS</small>
                        <h3 data-el="weeklyPercent">0%</h3>
                        <p>Average completion</p>
                    </div>
                    <div class="stats-icon">↗</div>
                </div>

                <div class="weekly-chart" data-el="weeklyChart"></div>

                <div class="stats-bottom">
                    <span>Completed ${c.noun}</span>
                    <strong data-el="weeklyCompleted">0</strong>
                </div>
            </div>
        </section>
    `;

}

// Kunin ang oras sa pangalan, hal. "Eat 11:30am" o "Gym 8 pm"
function timeOfName(name) {
    const m = String(name).match(/(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s?m/i);
    if (!m) return 24 * 60;
    const hour = Number(m[1]) % 12 + (m[3].toLowerCase() === "p" ? 12 : 0);
    return hour * 60 + Number(m[2] || 0);
}

function createChecklist(cfg) {

    const root = makeEl("div", "panel");

    root.dataset.panel = cfg.id;

    root.innerHTML = checklistTemplate(cfg);

    panelsHost.appendChild(root);

    const el = name => root.querySelector(`[data-el="${name}"]`);

    let items = readJSON(cfg.itemsKey, []);

    if (!Array.isArray(items)) items = [];

    let history = readJSON(cfg.historyKey, {});

    if (
        typeof history !== "object" ||
        history === null ||
        Array.isArray(history)
    ) {
        history = {};
    }

    const lastDate = localStorage.getItem(cfg.dateKey);

    let selectedDate = today;
    let calendarDate = new Date();

    // ---------- New day reset ----------

    if (lastDate !== today) {

        items = items.map(item => ({
            ...item,
            completed: false
        }));

        localStorage.setItem(cfg.itemsKey, JSON.stringify(items));

        localStorage.setItem(cfg.dateKey, today);

    }

    el("currentDate").textContent = new Date().toLocaleDateString(
        "en-US",
        { weekday: "long", month: "long", day: "numeric" }
    );

    // ---------- Save ----------

    function saveToday() {

        const total = items.length;

        const completed = items.filter(
            item => item.completed
        ).length;

        history[today] = {
            total,
            completed,
            habits: items.map(item => ({
                name: item.name,
                completed: item.completed
            }))
        };

        localStorage.setItem(cfg.historyKey, JSON.stringify(history));

        localStorage.setItem(cfg.itemsKey, JSON.stringify(items));

        localStorage.setItem(cfg.dateKey, today);

    }

    function saveData() {

        saveToday();

        renderAll();

        if (cfg.onChange) cfg.onChange();

    }

    // ---------- Items ----------

    function renderItems() {

        const list = el("list");

        list.innerHTML = "";

        // Ayos ayon sa oras: pinakaumaga muna; walang oras sa dulo
        items.sort((a, b) => timeOfName(a.name) - timeOfName(b.name));

        if (items.length === 0) {

            list.innerHTML = `
                <div class="empty-state">
                    <span>✦</span>
                    <p>${cfg.emptyTitle}</p>
                    <small>${cfg.emptySub}</small>
                </div>
            `;

            return;
        }

        items.forEach((item, index) => {

            const row = makeEl("div", "habit-item");

            if (item.completed) row.classList.add("completed");

            const checkbox = makeEl("input", "habit-check");

            checkbox.type = "checkbox";
            checkbox.checked = item.completed;

            checkbox.addEventListener("change", () => {

                items[index].completed = checkbox.checked;

                saveData();

            });

            const name = makeEl("span", "habit-name", item.name);

            const del = makeEl("button", "delete-btn", "×");

            del.type = "button";
            del.setAttribute("aria-label", "Delete");

            del.addEventListener("click", () => {

                if (!confirm(`Are you sure you want to delete "${item.name}"?`)) return;

                items.splice(index, 1);

                saveData();

            });

            row.appendChild(checkbox);
            const edit = makeEl("button", "delete-btn rename-btn", "✎");

            edit.type = "button";
            edit.setAttribute("aria-label", "Rename");

            edit.addEventListener("click", () => {
                openSheet({
                    title: "Rename",
                    fields: [{ key: "name", label: "Name and time", value: item.name, maxLength: 60 }],
                    onSubmit(values) {
                        const next = values.name.trim();
                        if (!next) {
                            showToast("Enter a name");
                            return false;
                        }
                        item.name = next;
                        saveData();
                    }
                });
            });

            row.appendChild(name);
            row.appendChild(edit);
            row.appendChild(del);

            list.appendChild(row);

        });

    }

    el("form").addEventListener("submit", event => {

        event.preventDefault();

        const input = el("input");

        const name = input.value.trim();

        if (!name) return;

        items.push({ name, completed: false });

        input.value = "";

        saveData();

    });

    // ---------- Progress (today) ----------

    function updateProgress() {

        const total = items.length;

        const completed = items.filter(
            item => item.completed
        ).length;

        const percentage = total === 0
            ? 0
            : Math.round((completed / total) * 100);

        el("progressPercent").textContent = percentage + "%";

        el("progressBar").style.width = percentage + "%";

        el("progressText").textContent =
            `${completed} of ${total} ${cfg.noun} completed`;

        el("itemCount").textContent = `${total} ${cfg.nounUpper}`;

    }

    // ---------- Streak ----------

    function isComplete(record) {

        return Boolean(
            record &&
            record.total > 0 &&
            record.completed === record.total
        );

    }

    function updateStreak() {

        let streak = 0;

        const date = parseDate(selectedDate);

        const selectedRecord = history[selectedDate];

        if (selectedDate === today) {

            if (!isComplete(selectedRecord)) {
                date.setDate(date.getDate() - 1);
            }

        } else if (!isComplete(selectedRecord)) {

            el("streakCount").textContent = 0;

            return;

        }

        while (isComplete(history[getLocalDate(date)])) {

            streak++;

            date.setDate(date.getDate() - 1);

        }

        el("streakCount").textContent = streak;

    }

    // ---------- Selected day ----------

    function showSelectedDay(dateKey) {

        const box = el("selectedDay");

        box.replaceChildren();

        const record = history[dateKey];

        const readable = parseDate(dateKey).toLocaleDateString(
            "en-US",
            { month: "long", day: "numeric", year: "numeric" }
        );

        box.appendChild(makeEl("strong", "", readable));

        if (!record) {

            box.appendChild(makeEl("p", "", "No recorded " + cfg.noun + "."));

            return;
        }

        box.appendChild(makeEl(
            "p",
            "",
            `${record.completed} of ${record.total} completed`
        ));

        (record.habits || []).forEach(item => {

            box.appendChild(makeEl(
                "p",
                "",
                `${item.completed ? "✓" : "○"} ${item.name}`
            ));

        });

    }

    // ---------- Weekly stats ----------

    function renderWeekly() {

        const dates = getWeekDates(parseDate(selectedDate));

        let totalCompleted = 0;
        let totalItems = 0;

        const bars = dates.map(date => {

            const dateKey = getLocalDate(date);

            const record = history[dateKey];

            const completed = record ? record.completed : 0;

            const total = record ? record.total : 0;

            totalCompleted += completed;
            totalItems += total;

            return {
                dateKey,
                date,
                name: date.toLocaleDateString("en-US", { weekday: "short" }),
                pct: total > 0 ? Math.round((completed / total) * 100) : 0
            };

        });

        renderBars(el("weeklyChart"), bars, selectedDate, (key, date) => {

            calendarDate = new Date(date.getFullYear(), date.getMonth(), 1);

            selectDate(key);

        });

        const average = totalItems > 0
            ? Math.round((totalCompleted / totalItems) * 100)
            : 0;

        el("weeklyPercent").textContent = average + "%";

        el("weeklyCompleted").textContent = totalCompleted;

        el("weeklyRange").textContent =
            (shortDate(dates[0]) + " – " + shortDate(dates[6])).toUpperCase();

    }

    // ---------- Calendar ----------

    function renderCalendar() {

        const grid = el("calendarGrid");

        grid.innerHTML = "";

        const year = calendarDate.getFullYear();
        const month = calendarDate.getMonth();

        el("monthLabel").textContent = calendarDate.toLocaleDateString(
            "en-US",
            { month: "long", year: "numeric" }
        );

        ["S", "M", "T", "W", "T", "F", "S"].forEach(letter => {

            grid.appendChild(makeEl("div", "calendar-day weekday", letter));

        });

        const firstDay = new Date(year, month, 1).getDay();

        const totalDays = new Date(year, month + 1, 0).getDate();

        for (let i = 0; i < firstDay; i++) {

            grid.appendChild(makeEl("div", "calendar-day empty"));

        }

        for (let day = 1; day <= totalDays; day++) {

            const dateKey = getLocalDate(new Date(year, month, day));

            const cell = makeEl("button", "calendar-day", String(day));

            cell.type = "button";

            const record = history[dateKey];

            if (dateKey === today) cell.classList.add("today");

            if (dateKey === selectedDate) cell.classList.add("selected");

            if (record && record.total > 0) {

                cell.classList.add(
                    record.completed === record.total ? "complete" : "partial"
                );

            }

            if (dateKey > today) {

                cell.disabled = true;

            } else {

                cell.addEventListener("click", () => selectDate(dateKey));

            }

            grid.appendChild(cell);

        }

    }

    function selectDate(dateKey) {

        selectedDate = dateKey;

        renderCalendar();

        showSelectedDay(selectedDate);

        updateStreak();

        renderWeekly();

    }

    el("prevMonth").addEventListener("click", () => {

        calendarDate.setDate(1);

        calendarDate.setMonth(calendarDate.getMonth() - 1);

        renderCalendar();

    });

    el("nextMonth").addEventListener("click", () => {

        calendarDate.setDate(1);

        calendarDate.setMonth(calendarDate.getMonth() + 1);

        renderCalendar();

    });

    // ---------- Render all ----------

    function renderAll() {

        renderItems();

        updateProgress();

        updateStreak();

        renderCalendar();

        showSelectedDay(selectedDate);

        renderWeekly();

    }

    saveToday();

    renderAll();

    return {
        getHistory: () => history,
        render: renderAll,
        resetHistory() {

            history = {};

            saveToday();

            selectedDate = today;

            calendarDate = new Date();

            renderAll();

        }
    };

}

const habitsTracker = createChecklist({
    id: "habits",
    itemsKey: "lockedInHabits",
    historyKey: "lockedInHistory",
    dateKey: "lockedInDate",
    noun: "habits",
    nounUpper: "HABITS",
    tagline: "Stay consistent.",
    eyebrow: "YOUR ROUTINE",
    title: "Daily Habits",
    placeholder: "Add a new habit...",
    emptyTitle: "No habits yet.",
    emptySub: "Start building your routine today.",
    onChange: () => renderRecords()
});


// ========================================
// CONSTRUCTION WORK LOG
// ========================================

function workTemplate() {

    return `
        <section class="work-stats">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">YOUR WORK</p>
                    <h2 data-el="jobTitle">Construction Work</h2>
                </div>
            </div>

            <div class="job-bar" data-el="jobBar"></div>

            <div class="stats-card">
                <div class="stats-top">
                    <div>
                        <small data-el="weekRange">THIS WEEK</small>
                        <h3 data-el="weekDays">0 days</h3>
                        <p data-el="weekPay">₱0 pay</p>
                        <p class="work-detail" data-el="weekDetail"></p>
                    </div>
                    <div class="stats-icon" data-el="jobIcon">🛠</div>
                </div>

                <div class="weekly-chart" data-el="chart"></div>

                <div class="stats-bottom">
                    <span data-el="monthLabelStat">This month</span>
                    <strong data-el="monthSummary">0 days · ₱0</strong>
                </div>

                <p class="work-detail work-detail-month" data-el="monthDetail"></p>

                <div class="pending-box" data-el="pending"></div>
            </div>
        </section>

        <section class="work-stats">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">BUWANANG BUOD</p>
                    <h2>Income per month</h2>
                </div>
            </div>

            <div data-el="months"></div>
        </section>

        <section class="calendar-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">WORK LOG</p>
                    <h2>Pick a day</h2>
                </div>
            </div>

            <div class="calendar-card">
                <div class="calendar-header">
                    <button type="button" data-el="prevMonth">‹</button>
                    <h3 data-el="monthLabel">Month Year</h3>
                    <button type="button" data-el="nextMonth">›</button>
                </div>

                <div class="calendar-grid" data-el="calendarGrid"></div>

                <div class="calendar-legend">
                    <span><i class="legend-complete"></i> Worked</span>
                    <span><i class="legend-off"></i> Off</span>
                    <span><i class="legend-empty"></i> No record</span>
                    <span><i class="legend-unpaid"></i> Unpaid</span>
                </div>

                <div class="entry">
                    <p class="entry-date" data-el="entryDate"></p>

                    <div class="toggle-row">
                        <button type="button" class="toggle-btn" data-el="btnWorked">🛠 Nagtrabaho</button>
                        <button type="button" class="toggle-btn off-btn" data-el="btnOff">Off</button>
                    </div>

                    <div data-el="fields">
                        <input class="field" type="text" data-el="site"
                            placeholder="Site / job (e.g. Tile work)"
                            maxlength="60">

                        <input class="field" type="number" data-el="pay"
                            inputmode="decimal" min="0" step="any"
                            placeholder="Pay (₱)">

                        <input class="field" type="number" data-el="gas"
                            inputmode="decimal" min="0" step="any"
                            placeholder="Gas today (₱)">

                        <div class="toggle-row paid-row">
                            <button type="button" class="toggle-btn" data-el="btnPaid">✅ Received</button>
                            <button type="button" class="toggle-btn off-btn" data-el="btnUnpaid">⏳ Not yet</button>
                        </div>
                    </div>

                    <div class="entry-actions">
                        <button type="button" class="primary-btn" data-el="save">Save</button>
                        <button type="button" class="ghost-btn" data-el="clear">Clear</button>
                    </div>
                </div>
            </div>
        </section>

        <section class="calendar-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">THIS MONTH</p>
                    <h2>Work Records</h2>
                </div>
            </div>

            <div class="work-list" data-el="recent"></div>
        </section>
    `;

}

const workPanel = makeEl("div", "panel");

workPanel.dataset.panel = "work";

workPanel.innerHTML = workTemplate();

panelsHost.appendChild(workPanel);

const wEl = name => workPanel.querySelector(`[data-el="${name}"]`);

// ---------- Mga Trabaho ----------
// jobsData = { list:[{ id, name, icon, defaultPay }], active }
// Ang log ng "construction" ay nasa lockedInWork (para hindi masira ang
// lumang data). Ang ibang trabaho ay nasa lockedInJobLogs.

const MAIN_JOB = "construction";

function cleanLog(value) {

    return value && typeof value === "object" && !Array.isArray(value)
        ? value
        : {};

}

var jobsData = readJSON("lockedInJobs", null);

if (!jobsData || typeof jobsData !== "object" || !Array.isArray(jobsData.list)) {
    jobsData = { list: [], active: MAIN_JOB };
}

jobsData.list = jobsData.list
    .filter(j => j && typeof j.id === "string" && j.id !== MAIN_JOB)
    .map(j => ({
        id: j.id,
        name: String(j.name || "Work").slice(0, 30),
        icon: String(j.icon || "💼").slice(0, 4),
        defaultPay: Number(j.defaultPay) > 0 ? Number(j.defaultPay) : 0
    }));

{
    const saved = readJSON("lockedInJobs", null);

    const main = saved && Array.isArray(saved.list)
        ? saved.list.find(j => j && j.id === MAIN_JOB)
        : null;

    jobsData.list.unshift({
        id: MAIN_JOB,
        name: main && main.name ? String(main.name).slice(0, 30) : "Construction Work",
        icon: main && main.icon ? String(main.icon).slice(0, 4) : "🛠",
        defaultPay: main && Number(main.defaultPay) > 0 ? Number(main.defaultPay) : 0
    });
}

if (!jobsData.list.some(j => j.id === jobsData.active)) {
    jobsData.active = MAIN_JOB;
}

var activeJobId = jobsData.active;

const storedJobLogs = cleanLog(readJSON("lockedInJobLogs", {}));

const jobLogCache = {};

function getJobLog(id) {

    if (!jobLogCache[id]) {

        jobLogCache[id] = id === MAIN_JOB
            ? cleanLog(readJSON("lockedInWork", {}))
            : cleanLog(storedJobLogs[id]);

    }

    return jobLogCache[id];

}

function jobById(id) {

    return jobsData.list.find(j => j.id === id) || jobsData.list[0];

}

function saveJobs() {

    jobsData.active = activeJobId;

    localStorage.setItem("lockedInJobs", JSON.stringify(jobsData));

}

function writeJobLog(id) {

    if (id === MAIN_JOB) {

        localStorage.setItem("lockedInWork", JSON.stringify(getJobLog(MAIN_JOB)));

        return;
    }

    const out = {};

    jobsData.list.forEach(j => {

        if (j.id !== MAIN_JOB) out[j.id] = getJobLog(j.id);

    });

    localStorage.setItem("lockedInJobLogs", JSON.stringify(out));

}

let workLog = getJobLog(activeJobId);

// Pinagsamang log ng lahat ng trabaho (para sa All Records at sidebar)
function mergedWorkLog() {

    const out = {};

    jobsData.list.forEach(job => {

        const log = getJobLog(job.id);

        Object.keys(log).forEach(key => {

            const r = log[key];

            if (!r || typeof r !== "object") return;

            const m = out[key] || (out[key] = {
                worked: false, site: "", pay: 0, gas: 0, paid: true
            });

            if (!r.worked) return;

            m.worked = true;

            m.pay += Number(r.pay) || 0;

            m.gas += Number(r.gas) || 0;

            if (r.paid !== true) m.paid = false;

            const label = r.site || job.name;

            m.site = m.site ? m.site + ", " + label : label;

        });

    });

    return out;

}

let workSelected = today;
let workCalendar = new Date();
let draftWorked = true;
let draftPaid = false;

function saveWork() {

    writeJobLog(activeJobId);

}

function workSum(dateKeys, log) {

    const source = log || workLog;

    let days = 0;
    let pay = 0;
    let gas = 0;
    let paid = 0;
    let unpaid = 0;

    dateKeys.forEach(key => {

        const record = source[key];

        if (record && record.worked) {

            days++;

            const amount = Number(record.pay) || 0;

            pay += amount;

            gas += Number(record.gas) || 0;

            if (record.paid === true) paid += amount;
            else unpaid += amount;

        }

    });

    return { days, pay, gas, paid, unpaid };

}

function workDetailText(sum) {

    if (sum.days === 0) return "";

    let text = `Natanggap ${peso(sum.paid)} · Hinihintay ${peso(sum.unpaid)}`;

    if (sum.gas > 0) {
        text += `\nGas ${peso(sum.gas)} · Net ${peso(sum.pay - sum.gas)}`;
    }

    return text;

}

function monthKeys(anchor) {

    const prefix = getLocalDate(anchor).slice(0, 7);

    return Object.keys(workLog).filter(key => key.startsWith(prefix));

}

function refreshToggle() {

    wEl("btnWorked").classList.toggle("on", draftWorked);

    wEl("btnOff").classList.toggle("on", !draftWorked);

    wEl("fields").style.display = draftWorked ? "" : "none";

    wEl("btnPaid").classList.toggle("on", draftPaid);

    wEl("btnUnpaid").classList.toggle("on", !draftPaid);

}

function loadDraft() {

    const record = workLog[workSelected];

    draftWorked = record ? Boolean(record.worked) : true;

    draftPaid = record ? record.paid === true : false;

    wEl("gas").value = record && record.gas ? record.gas : "";

    wEl("site").value = record && record.site ? record.site : "";

    const jobDefault = jobById(activeJobId).defaultPay;

    wEl("pay").value = record
        ? (record.pay ? record.pay : "")
        : (jobDefault > 0 ? jobDefault : "");

    wEl("entryDate").textContent = parseDate(workSelected).toLocaleDateString(
        "en-US",
        { weekday: "long", month: "long", day: "numeric" }
    ) + (record ? "  ✓ saved" : "");

    wEl("clear").disabled = !record;

    refreshToggle();

}

function renderWorkStats() {

    const anchor = parseDate(workSelected);

    const dates = getSunSatDates(anchor);

    const keys = dates.map(date => getLocalDate(date));

    const week = workSum(keys);

    let maxPay = 0;

    keys.forEach(key => {

        const record = workLog[key];

        if (record && record.worked) {
            maxPay = Math.max(maxPay, Number(record.pay) || 0);
        }

    });

    const bars = dates.map((date, index) => {

        const record = workLog[keys[index]];

        let pct = 0;

        if (record && record.worked) {

            pct = maxPay > 0
                ? Math.max(15, Math.round(((Number(record.pay) || 0) / maxPay) * 100))
                : 100;

        }

        return {
            dateKey: keys[index],
            date,
            name: date.toLocaleDateString("en-US", { weekday: "short" }),
            pct
        };

    });

    renderBars(wEl("chart"), bars, workSelected, (key, date) => {

        workCalendar = new Date(date.getFullYear(), date.getMonth(), 1);

        selectWorkDate(key);

    });

    wEl("weekRange").textContent =
        ("WEEK · " + shortDate(dates[0]) + " – " + shortDate(dates[6])).toUpperCase();

    wEl("weekDays").textContent =
        `${week.days} ${week.days === 1 ? "day" : "days"} worked`;

    wEl("weekPay").textContent = peso(week.pay) + " pay";

    wEl("weekDetail").textContent = workDetailText(week);

    const month = workSum(monthKeys(anchor));

    wEl("monthLabelStat").textContent = anchor.toLocaleDateString(
        "en-US",
        { month: "long", year: "numeric" }
    );

    wEl("monthSummary").textContent =
        `${month.days} ${month.days === 1 ? "day" : "days"} · ${peso(month.pay)}`;

    wEl("monthDetail").textContent = workDetailText(month);

    renderWorkPending();

}

// Kabuuang sahod na hinihintay pa (lahat ng buwan)
function pendingWork() {

    let days = 0;
    let amount = 0;

    Object.keys(workLog).forEach(key => {

        const record = workLog[key];

        if (
            record &&
            record.worked &&
            record.paid !== true &&
            Number(record.pay) > 0
        ) {
            days++;
            amount += Number(record.pay) || 0;
        }

    });

    return { days, amount };

}

function renderWorkPending() {

    const box = wEl("pending");

    const pending = pendingWork();

    box.classList.toggle("clear", pending.days === 0);

    if (Object.keys(workLog).length === 0) {

        box.style.display = "none";

        return;
    }

    box.style.display = "";

    let text = pending.days === 0
        ? "✅ No pending pay"
        : `⏳ Still pending: ${peso(pending.amount)} (${pending.days} days)`;

    const deduct = typeof deductFromPayTotal === "function"
        ? deductFromPayTotal()
        : 0;

    if (deduct > 0) {

        text += `\n− Advance/debt to deduct: ${peso(deduct)}`;

        if (pending.days > 0) {
            text += `\n→ You’ll receive ≈ ${peso(Math.max(0, pending.amount - deduct))}`;
        }

    }

    box.textContent = text;

}

function renderWorkCalendar() {

    const grid = wEl("calendarGrid");

    grid.innerHTML = "";

    const year = workCalendar.getFullYear();
    const month = workCalendar.getMonth();

    wEl("monthLabel").textContent = workCalendar.toLocaleDateString(
        "en-US",
        { month: "long", year: "numeric" }
    );

    ["S", "M", "T", "W", "T", "F", "S"].forEach(letter => {

        grid.appendChild(makeEl("div", "calendar-day weekday", letter));

    });

    const firstDay = new Date(year, month, 1).getDay();

    const totalDays = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {

        grid.appendChild(makeEl("div", "calendar-day empty"));

    }

    for (let day = 1; day <= totalDays; day++) {

        const dateKey = getLocalDate(new Date(year, month, day));

        const cell = makeEl("button", "calendar-day", String(day));

        cell.type = "button";

        const record = workLog[dateKey];

        if (dateKey === today) cell.classList.add("today");

        if (dateKey === workSelected) cell.classList.add("selected");

        if (record) {

            cell.classList.add(record.worked ? "complete" : "off");

            if (record.worked && record.paid !== true && Number(record.pay) > 0) {
                cell.classList.add("unpaid");
            }

        }

        if (dateKey > today) {

            cell.disabled = true;

        } else {

            cell.addEventListener("click", () => selectWorkDate(dateKey));

        }

        grid.appendChild(cell);

    }

}

function renderWorkRecent() {

    const list = wEl("recent");

    list.innerHTML = "";

    const keys = monthKeys(parseDate(workSelected)).sort().reverse();

    if (keys.length === 0) {

        list.appendChild(makeEl(
            "div",
            "work-empty",
            "No records this month yet."
        ));

        return;
    }

    keys.forEach(key => {

        const record = workLog[key];

        const row = makeEl("button", "work-row");

        row.type = "button";

        const main = makeEl("div", "row-main");

        main.appendChild(makeEl(
            "span",
            "row-date",
            parseDate(key).toLocaleDateString(
                "en-US",
                { month: "short", day: "numeric", weekday: "short" }
            )
        ));

        if (record.site) {

            main.appendChild(makeEl("span", "row-site", record.site));

        }

        row.appendChild(main);

        if (record.worked && Number(record.gas) > 0) {

            main.appendChild(makeEl(
                "span",
                "row-site",
                "Gas " + peso(record.gas)
            ));

        }

        const payText = record.worked
            ? peso(record.pay) + (record.paid === true ? " ✅" : " ⏳")
            : "Off";

        row.appendChild(makeEl(
            "span",
            record.worked ? "row-pay" : "row-pay is-off",
            payText
        ));

        row.addEventListener("click", () => {

            workCalendar = parseDate(key);

            workCalendar.setDate(1);

            selectWorkDate(key);

        });

        list.appendChild(row);

    });

}

// Buod ng bawat buwan (batay sa petsa ng trabaho, hindi sa petsa ng bayad)
function renderWorkMonths() {

    const host = wEl("months");

    host.innerHTML = "";

    const byMonth = {};

    Object.keys(workLog).forEach(key => {

        const record = workLog[key];

        if (!record || !record.worked) return;

        const month = key.slice(0, 7);

        (byMonth[month] = byMonth[month] || []).push(key);

    });

    const months = Object.keys(byMonth).sort().reverse();

    if (months.length === 0) {

        host.appendChild(makeEl(
            "p",
            "rec-note",
            "No work days logged yet."
        ));

        return;
    }

    months.forEach(month => {

        const sum = workSum(byMonth[month]);

        const date = parseDate(month + "-01");

        const card = makeEl("button", "stats-card month-card");

        card.type = "button";

        const top = makeEl("div", "debt-top");

        const left = makeEl("div");

        left.appendChild(makeEl(
            "div",
            "debt-person",
            date.toLocaleDateString("en-US", { month: "long", year: "numeric" })
        ));

        left.appendChild(makeEl(
            "div",
            "debt-sub",
            `${sum.days} ${sum.days === 1 ? "days" : "days"} nagtrabaho`
        ));

        top.appendChild(left);

        top.appendChild(makeEl("div", "debt-left lent", peso(sum.pay)));

        card.appendChild(top);

        card.appendChild(makeEl(
            "div",
            "work-detail",
            workDetailText(sum)
        ));

        card.addEventListener("click", () => {

            workCalendar = new Date(date.getFullYear(), date.getMonth(), 1);

            renderWorkCalendar();

            wEl("monthLabel").scrollIntoView({ behavior: "smooth", block: "center" });

        });

        host.appendChild(card);

    });

}

// ---------- Pagpili / pag-aayos ng trabaho ----------

function renderJobHeader() {

    const job = jobById(activeJobId);

    wEl("jobTitle").textContent = job.name;

    wEl("jobIcon").textContent = job.icon;

    const bar = wEl("jobBar");

    bar.innerHTML = "";

    jobsData.list.forEach(j => {

        const chip = makeEl(
            "button",
            "job-chip" + (j.id === activeJobId ? " active" : ""),
            j.icon + " " + j.name
        );

        chip.type = "button";

        chip.addEventListener("click", () => {

            if (j.id !== activeJobId) switchJob(j.id);

        });

        bar.appendChild(chip);

    });

    const edit = makeEl("button", "job-chip ghost", "✏️");

    edit.type = "button";

    edit.setAttribute("aria-label", "Edit job");

    edit.addEventListener("click", () => openJobSheet(job));

    bar.appendChild(edit);

    const add = makeEl("button", "job-chip ghost", "＋ Job");

    add.type = "button";

    add.addEventListener("click", () => openJobSheet(null));

    bar.appendChild(add);

}

function switchJob(id) {

    activeJobId = id;

    workLog = getJobLog(id);

    saveJobs();

    workSelected = today;

    workCalendar = new Date();

    loadDraft();

    renderWorkAll();

    renderMoney();

    renderRecords();

    refreshSidebar();

}

const JOB_ICONS = [
    ["💼", "💼 Work"],
    ["🏪", "🏪 Tindahan"],
    ["🛠", "🛠 Construction"],
    ["🍔", "🍔 Kainan"],
    ["🚚", "🚚 Delivery"],
    ["🏭", "🏭 Pabrika"],
    ["🧹", "🧹 Serbisyo"],
    ["💻", "💻 Opisina"]
];

function openJobSheet(existing) {

    const job = existing || null;

    openSheet({
        title: job ? "Edit Job" : "New Job",
        submitLabel: "Save",
        fields: [
            {
                key: "name",
                label: "Job name",
                type: "text",
                value: job ? job.name : "",
                placeholder: "Hal. Malaking Tindahan",
                maxLength: 30
            },
            {
                key: "icon",
                label: "Icon",
                type: "select",
                options: JOB_ICONS.map(([value, label]) => ({ value, label })),
                value: job ? job.icon : "🏪"
            },
            {
                key: "defaultPay",
                label: "Usual daily pay (₱, optional)",
                type: "number",
                value: job && job.defaultPay ? job.defaultPay : "",
                placeholder: "0"
            }
        ],
        note: "Your usual pay fills in automatically when " +
            "you add a new day. You can still change it per day.",
        onSubmit(values) {

            const name = values.name.trim();

            if (!name) {

                showToast("Enter a name");

                return false;
            }

            const defaultPay = Number(values.defaultPay) > 0
                ? round2(values.defaultPay)
                : 0;

            const icon = JOB_ICONS.some(([v]) => v === values.icon)
                ? values.icon
                : "💼";

            if (job) {

                job.name = name;
                job.icon = icon;
                job.defaultPay = defaultPay;

                saveJobs();

                loadDraft();

                renderWorkAll();

                renderRecords();

                refreshSidebar();

                showToast("Job saved ✓");

                return;
            }

            const created = {
                id: "j" + Date.now().toString(36),
                name,
                icon,
                defaultPay
            };

            jobsData.list.push(created);

            saveJobs();

            switchJob(created.id);

            showToast("Job added ✓");

        },
        onDelete: job && job.id !== MAIN_JOB
            ? () => {

                if (!confirm(
                    `Delete \"${job.name}\" with all its days and pay? ` +
                    "Linked transactions will also be deleted. " +
                    "This can't be undone."
                )) {
                    return false;
                }

                transactions = transactions.filter(t =>
                    !((t.source === "work" || t.source === "workgas") &&
                        t.jobId === job.id)
                );

                saveTransactions();

                delete jobLogCache[job.id];

                jobsData.list = jobsData.list.filter(j => j.id !== job.id);

                writeJobLog(MAIN_JOB);

                writeJobLog(job.id);

                activeJobId = MAIN_JOB;

                workLog = getJobLog(MAIN_JOB);

                saveJobs();

                workSelected = today;

                workCalendar = new Date();

                loadDraft();

                renderWorkAll();

                renderMoney();

                renderRecords();

                refreshSidebar();

                showToast("Job deleted");

            }
            : null
    });

}

function renderWorkAll() {

    renderJobHeader();

    renderWorkStats();

    renderWorkMonths();

    renderWorkCalendar();

    renderWorkRecent();

}

function selectWorkDate(dateKey) {

    workSelected = dateKey;

    loadDraft();

    renderWorkAll();

}

wEl("btnWorked").addEventListener("click", () => {

    draftWorked = true;

    refreshToggle();

});

wEl("btnOff").addEventListener("click", () => {

    draftWorked = false;

    refreshToggle();

});

wEl("btnPaid").addEventListener("click", () => {

    draftPaid = true;

    refreshToggle();

});

wEl("btnUnpaid").addEventListener("click", () => {

    draftPaid = false;

    refreshToggle();

});

wEl("save").addEventListener("click", () => {

    let pay = Number(wEl("pay").value);

    if (!Number.isFinite(pay) || pay < 0) pay = 0;

    pay = Math.round(pay * 100) / 100;

    let gas = Number(wEl("gas").value);

    if (!Number.isFinite(gas) || gas < 0) gas = 0;

    gas = Math.round(gas * 100) / 100;

    workLog[workSelected] = {
        worked: draftWorked,
        site: draftWorked ? wEl("site").value.trim() : "",
        pay: draftWorked ? pay : 0,
        gas: draftWorked ? gas : 0,
        paid: draftWorked ? draftPaid : false
    };

    saveWork();

    loadDraft();

    renderWorkAll();

    const paidTo = syncWorkTransaction(workSelected);

    renderMoney();

    renderRecords();

    showToast(
        paidTo
            ? "Saved ✓ · added to " + paidTo
            : (draftWorked && draftPaid ? "Saved ✓" : "Saved ✓ · pay pending")
    );

});

wEl("clear").addEventListener("click", () => {

    if (!workLog[workSelected]) return;

    if (!confirm("Delete this day's record?")) return;

    delete workLog[workSelected];

    saveWork();

    loadDraft();

    renderWorkAll();

    syncWorkTransaction(workSelected);

    renderMoney();

    renderRecords();

    showToast("Record cleared");

});

wEl("prevMonth").addEventListener("click", () => {

    workCalendar.setDate(1);

    workCalendar.setMonth(workCalendar.getMonth() - 1);

    renderWorkCalendar();

});

wEl("nextMonth").addEventListener("click", () => {

    workCalendar.setDate(1);

    workCalendar.setMonth(workCalendar.getMonth() + 1);

    renderWorkCalendar();

});

loadDraft();

renderWorkAll();


// ========================================
// DAILY VITAMINS
// ========================================

const vitaminsTracker = createChecklist({
    id: "vitamins",
    itemsKey: "lockedInVitamins",
    historyKey: "lockedInVitaminsHistory",
    dateKey: "lockedInVitaminsDate",
    noun: "vitamins",
    nounUpper: "VITAMINS",
    tagline: "Never skip.",
    eyebrow: "YOUR SUPPLEMENTS",
    title: "Daily Vitamins",
    placeholder: "Add a vitamin...",
    emptyTitle: "No vitamins yet.",
    emptySub: "Add the vitamins you take every day.",
    onChange: () => renderRecords()
});


// ========================================
// MONEY MANAGER (Transactions + Balance)
// ========================================

const EXPENSE_CATEGORIES = [
    "Food", "Fare", " gasoline", "Load", "Bills",
    "Health", "Items", "Leisure", "Debt", "piso Wi-Fi", "house hold", "personal care",
    "Family Support", "Water Bill", "Electricity", "Internet", "Rent", "Groceries", "Snacks & Drinks", "School", "Clothes", "Gadgets", "Motorcycle", "Repairs", "Gifts Given", "Church & Donations", "Celebration", "Pets", "Subscriptions", "Savings & Insurance", "Lent Money", "Other"
];

const INCOME_CATEGORIES = [
    "Salary", "Allowance", "Business", "Gift", "Debt",
    "From Family", "Side Job", "Online Earnings", "Bonus", "13th Month", "Commission", "Sold Items", "Refund", "Paid Back to Me", "Winnings", "Assistance", "Interest", "Other"
];

const CATEGORY_ICONS = {
    "Family Support": "👨‍👩‍👧",
    "Water Bill": "🚰",
    "Electricity": "⚡",
    "Internet": "🌐",
    "Rent": "🔑",
    "Groceries": "🥬",
    "Snacks & Drinks": "🥤",
    "School": "🎓",
    "Clothes": "👕",
    "Gadgets": "💻",
    "Motorcycle": "🏍️",
    "Repairs": "🔧",
    "Gifts Given": "🎀",
    "Church & Donations": "🙏",
    "Celebration": "🎉",
    "Pets": "🐾",
    "Subscriptions": "📺",
    "Savings & Insurance": "🏦",
    "Lent Money": "💸",
    "From Family": "❤️",
    "Side Job": "🧰",
    "Online Earnings": "📲",
    "Bonus": "⭐",
    "13th Month": "🎄",
    "Commission": "📈",
    "Sold Items": "🏷️",
    "Refund": "↩️",
    "Paid Back to Me": "🔁",
    "Winnings": "🏆",
    "Assistance": "🤲",
    "Interest": "🪙",
    "Food": "🍚",
    "Fare": "🚌",
    "gasoline": "⛽",
    " gasoline": "⛽", 
    "Load": "📱",
    "Bills": "💡",
    "Health": "💊",
    "Items": "🛒",
    "Leisure": "🎮",
    "piso Wi-Fi": "📡",
    "house hold": "🏠", 
    "personal care": "🧴", 
    "Other": "✦",
    "Salary": "🛠",
    "Allowance": "💵",
    "Business": "🏪",
    "Gift": "🎁",
    "Debt": "🤝", 
};

function genId() {

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8);

}

function round2(value) {

    return Math.round((Number(value) || 0) * 100) / 100;

}

function money(value) {

    if (moneyHidden) return HIDDEN_MONEY;

    const v = round2(value);

    return (v < 0 ? "−" : "") + "₱" +
        Math.abs(v).toLocaleString("en-PH", { maximumFractionDigits: 2 });

}

function moneySigned(value) {

    if (moneyHidden) return HIDDEN_MONEY;

    const v = round2(value);

    return (v > 0 ? "+" : "") + money(v);

}

function isDateKey(value) {

    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

}


// ---------- Data ----------

function saveWallets() {

    localStorage.setItem("lockedInWallets", JSON.stringify(wallets));

}

function saveTransactions() {

    localStorage.setItem(
        "lockedInTransactions",
        JSON.stringify(transactions)
    );

}

function saveBudgets() {

    localStorage.setItem("lockedInBudgets", JSON.stringify(budgets));

}

let wallets = readJSON("lockedInWallets", []);

if (!Array.isArray(wallets)) wallets = [];

wallets = wallets
    .filter(w => w && typeof w.id === "string" && typeof w.name === "string")
    .map(w => ({
        id: w.id,
        name: w.name,
        opening: Number(w.opening) || 0
    }));

if (wallets.length === 0) {

    wallets = [{ id: genId(), name: "Cash", opening: 0 }];

    saveWallets();

}

let transactions = readJSON("lockedInTransactions", []);

if (!Array.isArray(transactions)) transactions = [];

transactions = transactions
    .filter(t =>
        t &&
        typeof t.id === "string" &&
        isDateKey(t.date) &&
        Number(t.amount) > 0 &&
        ["income", "expense", "transfer"].includes(t.type)
    )
    .map(t => ({ ...t, amount: Number(t.amount) }));

// v8: ang mga lumang record na may income na sa Transactions ay
// ituturing na natanggap na; ang iba ay "not yet".
(function migrateWorkPaid() {

    jobsData.list.forEach(job => {

        const log = getJobLog(job.id);

        let changed = false;

        Object.keys(log).forEach(key => {

            const record = log[key];

            if (!record || typeof record !== "object") return;

            if (typeof record.paid !== "boolean") {

                record.paid = Boolean(
                    record.worked &&
                    transactions.some(t =>
                        t.source === "work" &&
                        t.workDate === key &&
                        workTxJob(t) === job.id
                    )
                );

                changed = true;

            }

        });

        if (changed) writeJobLog(job.id);

    });

})();

let budgets = readJSON("lockedInBudgets", {});

if (!budgets || typeof budgets !== "object" || Array.isArray(budgets)) {
    budgets = {};
}



// Isalin ang mga lumang category para hindi mawala sa bilang
const OLD_CATEGORIES = {'Pagkain': 'Food', 'Pamasahe': 'Fare', 'Kalusugan': 'Health', 'Gamit': 'Items', 'Libangan': 'Leisure', 'Utang': 'Debt', 'Iba pa': 'Other', 'Sahod': 'Salary', 'Negosyo': 'Business', 'Regalo': 'Gift'};
transactions.forEach(t => { if (OLD_CATEGORIES[t.category]) t.category = OLD_CATEGORIES[t.category]; });
Object.keys(OLD_CATEGORIES).forEach(k => {
    if (k in budgets) { budgets[OLD_CATEGORIES[k]] = budgets[k]; delete budgets[k]; }
});

// ---------- Calculations ----------

function walletById(id) {

    return wallets.find(w => w.id === id);

}

function walletName(id) {

    const w = walletById(id);

    if (w) return w.name;

    try {
        const g = goals.find(x => "goal:" + x.id === id);
        if (g) return "🎯 " + g.name;
    } catch (e) { /* hindi pa na-load ang goals */ }

    return "—";

}

// skipId (optional): huwag isama ang transaction na ito sa bilang
// (para sa pag-edit ng existing record).
function walletBalance(id, skipId) {

    const w = walletById(id);

    if (!w) return 0;

    let balance = Number(w.opening) || 0;

    transactions.forEach(t => {

        if (skipId && t.id === skipId) return;

        if (t.type === "income" && t.wallet === id) {

            balance += t.amount;

        } else if (t.type === "expense" && t.wallet === id) {

            balance -= t.amount;

        } else if (t.type === "transfer") {

            if (t.wallet === id) balance -= t.amount;

            if (t.toWallet === id) balance += t.amount;

        }

    });

    return round2(balance);

}

// Sapat ba ang laman ng wallet para sa lalabas na halaga?
// Kapag kulang, magpapakita ng "Insufficient balance" at ibabalik ang false.
function hasEnoughBalance(walletId, amount, skipId) {

    const available = walletBalance(walletId, skipId);

    if (amount <= available + 0.0001) return true;

    showToast(
        `Insufficient balance · ${walletName(walletId)} only has ${money(available)}`
    );

    return false;

}

function totalBalance() {

    return round2(
        wallets.reduce((sum, w) => sum + walletBalance(w.id), 0)
    );

}

function monthKeyOf(date) {

    return getLocalDate(date).slice(0, 7);

}

function txOfMonth(key) {

    return transactions.filter(t => t.date.startsWith(key));

}

function sumTx(list) {

    let income = 0;
    let expense = 0;

    list.forEach(t => {

        if (t.type === "income") income += t.amount;

        else if (t.type === "expense") expense += t.amount;

    });

    return { income: round2(income), expense: round2(expense) };

}

function daySums(dateKey) {

    return sumTx(transactions.filter(t => t.date === dateKey));

}

function spentIn(category, key) {

    return round2(
        transactions
            .filter(t =>
                t.type === "expense" &&
                t.category === category &&
                t.date.startsWith(key)
            )
            .reduce((sum, t) => sum + t.amount, 0)
    );

}

function walletFlow(id, key) {

    let inflow = 0;
    let outflow = 0;

    transactions.forEach(t => {

        if (!t.date.startsWith(key)) return;

        if (t.type === "income" && t.wallet === id) inflow += t.amount;

        else if (t.type === "expense" && t.wallet === id) outflow += t.amount;

        else if (t.type === "transfer") {

            if (t.toWallet === id) inflow += t.amount;

            if (t.wallet === id) outflow += t.amount;

        }

    });

    return { inflow: round2(inflow), outflow: round2(outflow) };

}

function budgetWarning(category, key) {

    const limit = Number(budgets[category]);

    if (!(limit > 0)) return "";

    const spent = spentIn(category, key);

    if (spent > limit) {

        return `⚠ Over budget for ${category}: ` +
            `${money(spent)} / ${money(limit)}`;

    }

    if (spent >= limit * 0.8) {

        return `⚠ Close to the budget for ${category}: ` +
            `${money(spent)} / ${money(limit)}`;

    }

    return "";

}


// ---------- Auto-record ng sahod mula sa Construction Work ----------

function autoWorkWalletId() {

    if (settings.workWallet === "off") return null;

    if (walletById(settings.workWallet)) return settings.workWallet;

    return wallets[0] ? wallets[0].id : null;

}

// Gas ng araw na iyon → gastos (kategoryang gasoline). Hindi na kailangang
// hintayin ang sahod, kasi lumalabas na ang pera sa mismong araw.
function workTxJob(t) {

    return t.jobId || MAIN_JOB;

}

function syncWorkGas(dateKey, jobId) {

    jobId = jobId || activeJobId;

    const job = jobById(jobId);

    const record = getJobLog(jobId)[dateKey];

    const idx = transactions.findIndex(
        t => t.source === "workgas" &&
            t.workDate === dateKey &&
            workTxJob(t) === jobId
    );

    const gas = record ? round2(record.gas) : 0;

    if (
        !record ||
        !record.worked ||
        !(gas > 0) ||
        settings.workGas === false
    ) {

        if (idx >= 0) {

            transactions.splice(idx, 1);

            saveTransactions();

        }

        return;
    }

    const walletId = autoWorkWalletId();

    if (!walletId) return;

    const note = record.site
        ? "Gas · " + record.site
        : (jobId === MAIN_JOB ? "Gas to work" : "Gas · " + job.name);

    if (idx >= 0) {

        transactions[idx] = {
            ...transactions[idx],
            amount: gas,
            date: dateKey,
            note
        };

    } else {

        transactions.push({
            id: genId(),
            type: "expense",
            amount: gas,
            category: " gasoline",
            wallet: walletId,
            date: dateKey,
            note,
            source: "workgas",
            workDate: dateKey,
            ...(jobId === MAIN_JOB ? {} : { jobId })
        });

    }

    saveTransactions();

}

// Ibinabalik ang pangalan ng wallet kung may na-record/na-update na income.
function syncWorkTransaction(dateKey, jobId) {

    jobId = jobId || activeJobId;

    const job = jobById(jobId);

    syncWorkGas(dateKey, jobId);

    const record = getJobLog(jobId)[dateKey];

    const idx = transactions.findIndex(
        t => t.source === "work" &&
            t.workDate === dateKey &&
            workTxJob(t) === jobId
    );

    const pay = record ? round2(record.pay) : 0;

    // Kapag Off / walang sahod / binura ang record, alisin ang income.
    if (!record || !record.worked || !(pay > 0) || record.paid !== true) {

        if (idx >= 0) {

            transactions.splice(idx, 1);

            saveTransactions();

        }

        return null;

    }

    const walletId = autoWorkWalletId();

    // Naka-off ang auto-record: huwag galawin.
    if (!walletId) return null;

    if (idx >= 0) {

        // Panatilihin ang wallet/category na binago mo mano-mano.
        transactions[idx] = {
            ...transactions[idx],
            amount: pay,
            date: dateKey,
            note: record.site || job.name
        };

    } else {

        transactions.push({
            id: genId(),
            type: "income",
            amount: pay,
            category: "Salary",
            wallet: walletId,
            date: dateKey,
            note: record.site || job.name,
            source: "work",
            workDate: dateKey,
            ...(jobId === MAIN_JOB ? {} : { jobId })
        });

    }

    saveTransactions();

    return walletName(transactions[idx >= 0 ? idx : transactions.length - 1].wallet);

}


// ---------- Bottom sheet (para sa wallet, transfer, budget) ----------

let activeSheet = null;

function closeSheet() {

    if (activeSheet) {

        activeSheet.remove();

        activeSheet = null;

    }

}

function openSheet(cfg) {

    closeSheet();

    const sheetBackdrop = makeEl("div", "li-backdrop open");

    const box = makeEl("div", "li-panel");

    sheetBackdrop.appendChild(box);

    const head = makeEl("div", "li-head");

    head.appendChild(makeEl("h2", "", cfg.title));

    const closeBtn = makeEl("button", "li-close", "✕");

    closeBtn.type = "button";

    closeBtn.addEventListener("click", closeSheet);

    head.appendChild(closeBtn);

    box.appendChild(head);

    const form = makeEl("form", "sheet-form");

    form.noValidate = true;

    const inputs = {};

    cfg.fields.forEach(f => {

        const wrap = makeEl("div", "sheet-field");

        wrap.appendChild(makeEl("label", "sheet-label", f.label));

        let input;

        if (f.type === "select") {

            input = makeEl("select", "field");

            f.options.forEach(o => {

                const option = makeEl("option", "", o.label);

                option.value = o.value;

                input.appendChild(option);

            });

            if (f.value !== undefined && f.value !== null) {
                input.value = f.value;
            }

        } else {

            input = makeEl("input", "field");

            input.type = f.type || "text";

            if (f.type === "number") {

                input.inputMode = "decimal";

                input.step = "any";

            }

            if (f.max) input.max = f.max;

            if (f.maxLength) input.maxLength = f.maxLength;

            input.placeholder = f.placeholder || "";

            input.value = f.value === undefined || f.value === null
                ? ""
                : f.value;

        }

        inputs[f.key] = input;

        wrap.appendChild(input);

        form.appendChild(wrap);

    });

    const actions = makeEl("div", "entry-actions");

    const submit = makeEl("button", "primary-btn", cfg.submitLabel || "Save");

    submit.type = "submit";

    actions.appendChild(submit);

    if (cfg.onDelete) {

        const del = makeEl("button", "ghost-btn danger-btn", "Delete");

        del.type = "button";

        del.addEventListener("click", () => {

            if (cfg.onDelete() !== false) closeSheet();

        });

        actions.appendChild(del);

    }

    form.appendChild(actions);

    if (cfg.note) form.appendChild(makeEl("p", "li-note", cfg.note));

    form.addEventListener("submit", event => {

        event.preventDefault();

        const values = {};

        Object.keys(inputs).forEach(key => {
            values[key] = inputs[key].value;
        });

        if (cfg.onSubmit(values) !== false) closeSheet();

    });

    box.appendChild(form);

    sheetBackdrop.addEventListener("click", event => {

        if (event.target === sheetBackdrop) closeSheet();

    });

    document.body.appendChild(sheetBackdrop);

    activeSheet = sheetBackdrop;

}

document.addEventListener("keydown", event => {

    if (event.key === "Escape") closeSheet();

});


// ---------- Panels ----------

function txTemplate() {

    return `
        <section class="work-stats money-stats">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">MONEY MANAGER</p>
                    <h2>Transactions</h2>
                </div>
            </div>

            <div class="stats-card">
                <div class="calendar-header">
                    <button type="button" data-el="prevMonth">‹</button>
                    <h3 data-el="monthLabel">Month Year</h3>
                    <button type="button" data-el="nextMonth">›</button>
                </div>

                <div class="stats-top">
                    <div>
                        <small>NET THIS MONTH</small>
                        <h3 data-el="net">₱0</h3>
                        <p data-el="netSub">Income ₱0 · Expenses ₱0</p>
                    </div>
                    <div class="stats-icon">₱</div>
                </div>

                <p class="cat-title">WHERE THE MONEY GOES</p>

                <div class="cat-list" data-el="breakdown"></div>
            </div>
        </section>

        <section class="calendar-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">TALA</p>
                    <h2 data-el="entryTitle">Add Transaction</h2>
                </div>
            </div>

            <div class="calendar-card">
                <div class="entry flush">
                    <div class="toggle-row">
                        <button type="button" class="toggle-btn exp-btn" data-el="btnExpense">− Expense</button>
                        <button type="button" class="toggle-btn inc-btn" data-el="btnIncome">+ Income</button>
                    </div>

                    <input class="field" type="number" data-el="amount"
                        inputmode="decimal" min="0" step="any"
                        placeholder="Amount (₱)">

                    <select class="field" data-el="category"></select>

                    <select class="field" data-el="wallet"></select>

                    <input class="field" type="date" data-el="date">

                    <input class="field" type="text" data-el="note"
                        maxlength="60" placeholder="Note (optional)">

                    <div class="entry-actions">
                        <button type="button" class="primary-btn" data-el="save">Save</button>
                        <button type="button" class="ghost-btn" data-el="cancel">Clear</button>
                    </div>

                    <button type="button" class="ghost-btn danger-btn wide-btn"
                        data-el="remove" style="display:none">Delete record</button>
                </div>
            </div>
        </section>

        <section class="stats-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">BUWANANG LIMIT</p>
                    <h2>Budget</h2>
                </div>
                <button type="button" class="chip-btn" data-el="addBudget">＋ Budget</button>
            </div>

            <div class="stats-card">
                <div class="budget-list" data-el="budgets"></div>
            </div>
        </section>

        <section class="calendar-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">THIS MONTH</p>
                    <h2>History</h2>
                </div>
                <span class="item-count" data-el="count">0 RECORDS</span>
            </div>

            <div class="chip-row" data-el="filters"></div>

            <div class="work-list" data-el="list"></div>
        </section>
    `;

}

function balanceTemplate() {

    return `
        <section class="work-stats money-stats">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">MONEY MANAGER</p>
                    <h2>Balance</h2>
                </div>
            </div>

            <div class="stats-card">
                <div class="stats-top">
                    <div>
                        <small>TOTAL BALANCE</small>
                        <h3 data-el="total">₱0</h3>
                        <p data-el="totalSub"></p>
                    </div>
                    <div class="stats-icon">₱</div>
                </div>

                <div class="weekly-chart" data-el="flow"></div>

                <div class="flow-legend">
                    <span><i class="lg-in"></i> Income</span>
                    <span><i class="lg-out"></i> Expenses</span>
                </div>

                <div class="stats-bottom">
                    <span>Last 7 days</span>
                    <strong data-el="flowSum">₱0</strong>
                </div>
            </div>
        </section>

        <section class="calendar-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">WALLETS</p>
                    <h2>Wallets</h2>
                </div>
            </div>

            <div class="action-row">
                <button type="button" class="primary-btn" data-el="addWallet">＋ Wallet</button>
                <button type="button" class="ghost-btn" data-el="transfer">⇄ Transfer</button>
            </div>

            <div class="work-list" data-el="wallets"></div>
        </section>
    `;

}

const txPanel = makeEl("div", "panel");

txPanel.dataset.panel = "transactions";

txPanel.innerHTML = txTemplate();

panelsHost.appendChild(txPanel);

const tEl = name => txPanel.querySelector(`[data-el="${name}"]`);

const balPanel = makeEl("div", "panel");

balPanel.dataset.panel = "balance";

balPanel.innerHTML = balanceTemplate();

panelsHost.appendChild(balPanel);

const bEl = name => balPanel.querySelector(`[data-el="${name}"]`);

let moneyMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let txFilter = "all";
let draftType = "expense";
let editingTx = null;


// ---------- Dual bar chart (kita vs gastos) ----------
// days: [{ key, name, inc, exp }]

function renderDualBars(container, days, activeKey, onPick) {

    container.innerHTML = "";

    const max = Math.max(0, ...days.map(d => Math.max(d.inc, d.exp)));

    days.forEach(day => {

        const column = makeEl("div", "chart-column");

        if (day.key === activeKey) column.classList.add("active");

        const dual = makeEl("div", "dual");

        [["inc", day.inc], ["exp", day.exp]].forEach(([kind, value]) => {

            const track = makeEl("div", "chart-track");

            const fill = makeEl("div", "chart-fill " + kind);

            fill.style.height = value > 0 && max > 0
                ? Math.max(8, Math.round((value / max) * 100)) + "%"
                : "0%";

            track.appendChild(fill);

            dual.appendChild(track);

        });

        column.appendChild(dual);

        column.appendChild(makeEl("small", "", day.name));

        if (onPick && day.key <= today) {

            column.style.cursor = "pointer";

            column.addEventListener("click", () => onPick(day.key));

        } else if (day.key > today) {

            column.style.opacity = "0.45";

        }

        container.appendChild(column);

    });

}

function lastDays(count) {

    const now = new Date();

    const days = [];

    for (let i = count - 1; i >= 0; i--) {

        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);

        const key = getLocalDate(d);

        const s = daySums(key);

        days.push({
            key,
            name: d.toLocaleDateString("en-US", { weekday: "short" }),
            inc: s.income,
            exp: s.expense
        });

    }

    return days;

}


// ---------- Transactions: summary ----------

function renderTxSummary() {

    const key = monthKeyOf(moneyMonth);

    tEl("monthLabel").textContent = moneyMonth.toLocaleDateString(
        "en-US",
        { month: "long", year: "numeric" }
    );

    const list = txOfMonth(key);

    const s = sumTx(list);

    const net = round2(s.income - s.expense);

    const netEl = tEl("net");

    netEl.textContent = moneySigned(net);

    netEl.className = net > 0 ? "pos" : net < 0 ? "neg" : "";

    tEl("netSub").textContent =
        `Income ${money(s.income)} · Expenses ${money(s.expense)}`;

    const box = tEl("breakdown");

    box.innerHTML = "";

    const byCategory = {};

    list.forEach(t => {

        if (t.type === "expense") {
            byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
        }

    });

    const rows = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

    if (rows.length === 0) {

        box.appendChild(makeEl(
            "p",
            "cat-empty",
            "No expenses this month yet."
        ));

        return;
    }

    rows.forEach(([category, amount]) => {

        const pct = s.expense > 0
            ? Math.round((amount / s.expense) * 100)
            : 0;

        const row = makeEl("div", "cat-row");

        const head = makeEl("div", "cat-head");

        head.appendChild(makeEl(
            "span",
            "cat-name",
            `${CATEGORY_ICONS[category] || "✦"} ${category}`
        ));

        head.appendChild(makeEl(
            "span",
            "cat-amt",
            `${money(amount)} · ${pct}%`
        ));

        const track = makeEl("div", "cat-track");

        const fill = makeEl("div", "cat-fill");

        fill.style.width = pct + "%";

        track.appendChild(fill);

        row.appendChild(head);

        row.appendChild(track);

        box.appendChild(row);

    });

}


// ---------- Transactions: form ----------

function fillSelect(select, options) {

    const previous = select.value;

    select.innerHTML = "";

    options.forEach(o => {

        const option = makeEl("option", "", o.label);

        option.value = o.value;

        select.appendChild(option);

    });

    if (options.some(o => o.value === previous)) select.value = previous;

}

function populateTxForm() {

    const categories = draftType === "income"
        ? INCOME_CATEGORIES
        : EXPENSE_CATEGORIES;

    fillSelect(
        tEl("category"),
        categories.map(c => ({
            value: c,
            label: `${CATEGORY_ICONS[c] || "✦"} ${c}`
        }))
    );

    fillSelect(
        tEl("wallet"),
        wallets.map(w => ({ value: w.id, label: "👛 " + w.name }))
    );

}

function setDraftType(type) {

    draftType = type;

    tEl("btnExpense").classList.toggle("on", type === "expense");

    tEl("btnIncome").classList.toggle("on", type === "income");

    populateTxForm();

}

function resetTxForm() {

    editingTx = null;

    tEl("amount").value = "";

    tEl("note").value = "";

    tEl("date").max = today;

    tEl("date").value = today;

    tEl("entryTitle").textContent = "Add Transaction";

    tEl("save").textContent = "Save";

    tEl("cancel").textContent = "Clear";

    tEl("remove").style.display = "none";

    setDraftType(draftType);

}

function loadTxIntoForm(t) {

    editingTx = t.id;

    setDraftType(t.type);

    tEl("amount").value = t.amount;

    tEl("category").value = t.category;

    tEl("wallet").value = t.wallet;

    tEl("date").max = today;

    tEl("date").value = t.date;

    tEl("note").value = t.note || "";

    tEl("entryTitle").textContent = "Edit Transaction";

    tEl("save").textContent = "Update";

    tEl("cancel").textContent = "Cancel";

    tEl("remove").style.display = "";

    tEl("amount").scrollIntoView({ behavior: "smooth", block: "center" });

}

function saveTx() {

    const amount = round2(Number(tEl("amount").value));

    if (!Number.isFinite(amount) || amount <= 0) {

        showToast("Enter an amount");

        return;
    }

    const date = tEl("date").value;

    if (!isDateKey(date)) {

        showToast("Choose a date");

        return;
    }

    if (date > today) {

        showToast("Future dates aren't allowed");

        return;
    }

    const walletId = tEl("wallet").value;

    if (!walletById(walletId)) {

        showToast("Choose a wallet");

        return;
    }

    if (draftType === "expense" && !hasEnoughBalance(walletId, amount, editingTx)) {

        return;
    }

    const record = {
        id: editingTx || genId(),
        type: draftType,
        amount,
        category: tEl("category").value,
        wallet: walletId,
        date,
        note: tEl("note").value.trim()
    };

    const idx = editingTx
        ? transactions.findIndex(t => t.id === editingTx)
        : -1;

    if (idx >= 0) {

        const old = transactions[idx];

        // Manatiling naka-link sa Construction Work kung galing doon.
        if (old.source) {
            record.source = old.source;
            record.workDate = old.workDate;
        }

        transactions[idx] = record;

    } else {

        transactions.push(record);

    }

    saveTransactions();

    const warning = record.type === "expense"
        ? budgetWarning(record.category, date.slice(0, 7))
        : "";

    const saved = parseDate(date);

    moneyMonth = new Date(saved.getFullYear(), saved.getMonth(), 1);

    resetTxForm();

    renderMoney();

    renderRecords();

    showToast(warning || "Saved ✓");

}

function removeEditingTx() {

    if (!editingTx) return;

    if (!confirm("Delete this record?")) return;

    transactions = transactions.filter(t => t.id !== editingTx);

    saveTransactions();

    resetTxForm();

    renderMoney();

    renderRecords();

    showToast("Record deleted");

}


// ---------- Transactions: budgets ----------

function renderBudgets() {

    const box = tEl("budgets");

    box.innerHTML = "";

    const key = monthKeyOf(moneyMonth);

    const items = Object.keys(budgets)
        .filter(category => Number(budgets[category]) > 0)
        .map(category => {

            const limit = Number(budgets[category]);

            const spent = spentIn(category, key);

            return { category, limit, spent, ratio: spent / limit };

        })
        .sort((a, b) => b.ratio - a.ratio);

    if (items.length === 0) {

        box.appendChild(makeEl(
            "p",
            "cat-empty",
            "No budget yet. Tap ＋ Budget to set a " +
            "monthly limit for a category."
        ));

        return;
    }

    items.forEach(item => {

        const state = item.ratio > 1
            ? "over"
            : item.ratio >= 0.8
                ? "warn"
                : "ok";

        const row = makeEl("button", "budget-row " + state);

        row.type = "button";

        const head = makeEl("div", "cat-head");

        head.appendChild(makeEl(
            "span",
            "cat-name",
            `${CATEGORY_ICONS[item.category] || "✦"} ${item.category}`
        ));

        head.appendChild(makeEl(
            "span",
            "cat-amt",
            `${money(item.spent)} / ${money(item.limit)}`
        ));

        const track = makeEl("div", "cat-track");

        const fill = makeEl("div", "cat-fill");

        fill.style.width = Math.min(100, Math.round(item.ratio * 100)) + "%";

        track.appendChild(fill);

        row.appendChild(head);

        row.appendChild(track);

        row.appendChild(makeEl(
            "p",
            "budget-foot",
            item.ratio > 1
                ? `Over by ${money(item.spent - item.limit)}`
                : `Remaining ${money(item.limit - item.spent)}`
        ));

        row.addEventListener("click", () => openBudgetSheet(item.category));

        box.appendChild(row);

    });

}

function openBudgetSheet(category) {

    const selected = category || EXPENSE_CATEGORIES[0];

    openSheet({
        title: "Budget",
        submitLabel: "Save",
        fields: [
            {
                key: "category",
                label: "Category",
                type: "select",
                options: EXPENSE_CATEGORIES.map(c => ({
                    value: c,
                    label: `${CATEGORY_ICONS[c] || "✦"} ${c}`
                })),
                value: selected
            },
            {
                key: "limit",
                label: "Monthly limit (₱)",
                type: "number",
                value: budgets[selected] || "",
                placeholder: "Hal. 3000"
            }
        ],
        note: "Blank or 0 removes this category’s budget.",
        onSubmit(values) {

            const limit = round2(Number(values.limit));

            if (limit > 0) {

                budgets[values.category] = limit;

            } else {

                delete budgets[values.category];

            }

            saveBudgets();

            renderBudgets();

            showToast("Budget saved ✓");

        },
        onDelete: category && budgets[category] > 0
            ? () => {

                delete budgets[category];

                saveBudgets();

                renderBudgets();

                showToast("Budget removed");

            }
            : null
    });

}


// ---------- Transactions: history list ----------

function buildTxRow(t) {

    const row = makeEl("button", "work-row tx-row");

    row.type = "button";

    row.appendChild(makeEl(
        "span",
        "tx-icon",
        t.type === "transfer" ? "⇄" : (CATEGORY_ICONS[t.category] || "✦")
    ));

    const main = makeEl("div", "row-main");

    main.appendChild(makeEl(
        "span",
        "row-date",
        t.type === "transfer" ? "Transfer" : t.category
    ));

    let sub = t.type === "transfer"
        ? `${walletName(t.wallet)} → ${walletName(t.toWallet)}`
        : walletName(t.wallet);

    if (t.note) sub += " · " + t.note;

    main.appendChild(makeEl("span", "row-site", sub));

    row.appendChild(main);

    const sign = t.type === "income" ? "+" : t.type === "expense" ? "−" : "";

    row.appendChild(makeEl(
        "span",
        "row-pay" +
            (t.type === "expense" ? " is-exp" : t.type === "transfer" ? " is-off" : ""),
        sign + money(t.amount)
    ));

    row.addEventListener("click", () => {

        if (t.type === "transfer") openTransferSheet(t);

        else loadTxIntoForm(t);

    });

    return row;

}

function renderTxList() {

    const key = monthKeyOf(moneyMonth);

    const list = tEl("list");

    list.innerHTML = "";

    const rows = transactions
        .map((t, i) => ({ t, i }))
        .filter(({ t }) =>
            t.date.startsWith(key) &&
            (txFilter === "all" || t.type === txFilter)
        )
        .sort((a, b) =>
            a.t.date < b.t.date ? 1 : a.t.date > b.t.date ? -1 : b.i - a.i
        );

    tEl("count").textContent =
        `${rows.length} ${rows.length === 1 ? "RECORD" : "RECORDS"}`;

    if (rows.length === 0) {

        list.appendChild(makeEl(
            "div",
            "work-empty",
            "No transactions this month yet."
        ));

        return;
    }

    let lastDate = "";

    rows.forEach(({ t }) => {

        if (t.date !== lastDate) {

            lastDate = t.date;

            list.appendChild(makeEl(
                "p",
                "tx-day",
                parseDate(t.date).toLocaleDateString(
                    "en-US",
                    { weekday: "short", month: "short", day: "numeric" }
                )
            ));

        }

        list.appendChild(buildTxRow(t));

    });

}

function buildFilters() {

    const box = tEl("filters");

    [
        ["all", "All"],
        ["income", "Income"],
        ["expense", "Expenses"],
        ["transfer", "Transfer"]
    ].forEach(([value, label]) => {

        const chip = makeEl("button", "chip", label);

        chip.type = "button";

        chip.dataset.filter = value;

        if (value === txFilter) chip.classList.add("active");

        chip.addEventListener("click", () => {

            txFilter = value;

            box.querySelectorAll(".chip").forEach(c => {
                c.classList.toggle("active", c.dataset.filter === value);
            });

            renderTxList();

        });

        box.appendChild(chip);

    });

}


// ---------- Balance ----------

function renderBalance() {

    const total = totalBalance();

    const totalEl = bEl("total");

    totalEl.textContent = money(total);

    totalEl.className = total < 0 ? "neg" : "";

    const s = sumTx(txOfMonth(monthKeyOf(new Date())));

    bEl("totalSub").textContent =
        `This month: Income ${money(s.income)} · Expenses ${money(s.expense)}`;

    const days = lastDays(7);

    renderDualBars(bEl("flow"), days, null, null);

    const weekIn = round2(days.reduce((sum, d) => sum + d.inc, 0));

    const weekOut = round2(days.reduce((sum, d) => sum + d.exp, 0));

    bEl("flowSum").textContent = `+${money(weekIn)} · −${money(weekOut)}`;

    const box = bEl("wallets");

    box.innerHTML = "";

    const key = monthKeyOf(new Date());

    wallets.forEach(w => {

        const balance = walletBalance(w.id);

        const flow = walletFlow(w.id, key);

        const row = makeEl("div", "bank-card");
        row.dataset.wallet = w.id;

        row.tabIndex = 0;
        row.style.background = readMap("lockedInWalletColors")[w.id] || cardColor(w.name);
        box.classList.add("card-grid");

        const top = makeEl("span", "bc-top");
        const title = makeEl("span", "bc-title");
        title.append(makeEl("span", "bc-name", w.name), makeEl("small", "", "PHP"));
        const more = makeEl("button", "bc-more", "⋯");
        more.type = "button";
        more.setAttribute("aria-label", "Card options");
        more.addEventListener("click", event => {
            event.stopPropagation();
            openCardMenu(w);
        });
        top.append(logoBadge(w), title, more);

        const mid = makeEl("span", "bc-mid");
        mid.append(
            makeEl("small", "", "BALANCE"),
            makeEl("strong", "", money(balance))
        );

        row.append(top, mid, makeEl(
            "span",
            "bc-flow",
            `In ${money(flow.inflow)} · Out ${money(flow.outflow)}`
        ));

        row.addEventListener("click", () => openWalletSheet(w));

        box.appendChild(row);

    });

}

function openWalletSheet(existing) {

    const w = existing || null;

    openSheet({
        title: w ? "Edit Wallet" : "New Wallet",
        submitLabel: "Save",
        fields: [
            {
                key: "name",
                label: "Name",
                type: "text",
                value: w ? w.name : "",
                placeholder: "Hal. GCash, Bank, Ipon",
                maxLength: 24
            },
            {
                key: "opening",
                label: "Panimulang balance (₱)",
                type: "number",
                value: w ? w.opening : "",
                placeholder: "0"
            }
        ],
        note: "The opening balance is what the wallet held before you " +
            "started recording here.",
        onSubmit(values) {

            const name = values.name.trim();

            if (!name) {

                showToast("Enter a wallet name");

                return false;
            }

            const duplicate = wallets.some(x =>
                x.id !== (w && w.id) &&
                x.name.toLowerCase() === name.toLowerCase()
            );

            if (duplicate) {

                showToast("A wallet with that name exists");

                return false;
            }

            const opening = round2(Number(values.opening) || 0);

            if (w) {

                w.name = name;

                w.opening = opening;

            } else {

                wallets.push({ id: genId(), name, opening });

            }

            saveWallets();

            renderMoney();

            renderRecords();

            showToast("Wallet saved ✓");

        },
        onDelete: w
            ? () => {

                if (wallets.length <= 1) {

                    showToast("You need at least one wallet");

                    return false;
                }

                if (transactions.some(t => t.wallet === w.id || t.toWallet === w.id)) {

                    showToast("This wallet still has transactions");

                    return false;
                }

                if (!confirm(`Delete wallet "${w.name}"?`)) return false;

                wallets = wallets.filter(x => x.id !== w.id);

                if (settings.workWallet === w.id) {

                    settings.workWallet = "";

                    saveSettings();

                }

                saveWallets();

                renderMoney();

                showToast("Wallet deleted");

            }
            : null
    });

}

function openTransferSheet(existing) {

    if (wallets.length < 2) {

        showToast("You need two wallets to transfer");

        return;
    }

    const t = existing || null;

    const options = wallets.map(w => ({ value: w.id, label: w.name }))
        .concat(goals.map(g => ({ value: "goal:" + g.id, label: "🎯 " + g.name })));

    // Ang fee ng transfer na ito (kasama ang mga lumang fee record)
    const oldFee = t
        ? transactions.find(x => x.feeFor === t.id) ||
          transactions.find(x =>
              !x.feeFor &&
              x.type === "expense" &&
              x.category === "Transfer fee" &&
              x.wallet === t.wallet &&
              x.date === t.date &&
              x.note === `Fee: ${walletName(t.wallet)} → ${walletName(t.toWallet)}`
          )
        : null;

    openSheet({
        title: t ? "Edit Transfer" : "Transfer",
        submitLabel: "Save",
        fields: [
            {
                key: "from",
                label: "From",
                type: "select",
                options,
                value: t ? t.wallet : options[0].value
            },
            {
                key: "to",
                label: "To",
                type: "select",
                options,
                value: t ? t.toWallet : options[1].value
            },
            {
                key: "amount",
                label: "Amount (₱)",
                type: "number",
                value: t ? t.amount : "",
                placeholder: "0"
            },
            {
                key: "fee",
                label: "Fee (₱, optional)",
                type: "number",
                value: oldFee ? oldFee.amount : "",
                placeholder: "0"
            },
            {
                key: "date",
                label: "Date",
                type: "date",
                value: t ? t.date : today,
                max: today
            },
            {
                key: "note",
                label: "Note (optional)",
                type: "text",
                value: t ? (t.note || "") : "",
                maxLength: 60
            }
        ],
        onSubmit(values) {

            const amount = round2(Number(values.amount));

            if (!(amount > 0)) {

                showToast("Enter an amount");

                return false;
            }

            const fee = round2(Number(values.fee) || 0);

            if (fee < 0) {

                showToast("Invalid fee");

                return false;
            }

            if (values.from === values.to) {

                showToast("Choose two different wallets");

                return false;
            }

            if (!isDateKey(values.date) || values.date > today) {

                showToast("Invalid date");

                return false;
            }

            // Ibalik muna ang lumang fee bago i-check ang balance
            const refund = oldFee && oldFee.wallet === values.from
                ? oldFee.amount
                : 0;

            const needed = round2(amount + fee - refund);

            const fromGoal = goals.find(g => "goal:" + g.id === values.from);
            if (fromGoal) {
                const back = t && t.wallet === values.from ? t.amount : 0;
                if (fee > 0 || amount > round2(goalSaved(fromGoal) + back)) {
                    showToast(fee > 0 ? "No fee when transferring from a goal" : "That is more than you saved");
                    return false;
                }
            } else if (!hasEnoughBalance(values.from, needed, t ? t.id : null)) {

                return false;
            }

            const record = {
                id: t ? t.id : genId(),
                type: "transfer",
                amount,
                category: "Transfer",
                wallet: values.from,
                toWallet: values.to,
                date: values.date,
                note: values.note.trim()
            };

            const idx = t
                ? transactions.findIndex(x => x.id === t.id)
                : -1;

            if (idx >= 0) transactions[idx] = record;

            else transactions.push(record);

            if (oldFee) {
                transactions = transactions.filter(x => x.id !== oldFee.id);
            }

            if (fee > 0) {

                transactions.push({
                    id: oldFee ? oldFee.id : genId(),
                    type: "expense",
                    amount: fee,
                    category: "Transfer fee",
                    wallet: values.from,
                    date: values.date,
                    note: `Fee: ${walletName(values.from)} → ${walletName(values.to)}`,
                    feeFor: record.id
                });

            }

            saveTransactions();
            syncGoals();

            renderMoney();

            renderRecords();

            showToast("Transferred ✓");

        },
        onDelete: t
            ? () => {

                if (!confirm("Delete this transfer?")) return false;

                transactions = transactions.filter(x =>
                    x.id !== t.id && !(oldFee && x.id === oldFee.id)
                );

                saveTransactions();
            syncGoals();

                renderMoney();

                renderRecords();

                showToast("Transfer deleted");

            }
            : null
    });

}


// ---------- Render + events ----------

function renderMoney() {

    renderTxSummary();

    populateTxForm();

    renderBudgets();

    renderTxList();

    renderBalance();

}

tEl("btnExpense").addEventListener("click", () => setDraftType("expense"));

tEl("btnIncome").addEventListener("click", () => setDraftType("income"));

tEl("save").addEventListener("click", saveTx);

tEl("cancel").addEventListener("click", resetTxForm);

tEl("remove").addEventListener("click", removeEditingTx);

["amount", "note"].forEach(name => {

    tEl(name).addEventListener("keydown", event => {

        if (event.key === "Enter") {

            event.preventDefault();

            saveTx();

        }

    });

});

tEl("addBudget").addEventListener("click", () => openBudgetSheet());

tEl("prevMonth").addEventListener("click", () => {

    moneyMonth = new Date(moneyMonth.getFullYear(), moneyMonth.getMonth() - 1, 1);

    renderTxSummary();

    renderBudgets();

    renderTxList();

});

tEl("nextMonth").addEventListener("click", () => {

    moneyMonth = new Date(moneyMonth.getFullYear(), moneyMonth.getMonth() + 1, 1);

    renderTxSummary();

    renderBudgets();

    renderTxList();

});

bEl("addWallet").addEventListener("click", () => openWalletSheet());

bEl("transfer").addEventListener("click", () => openTransferSheet());

buildFilters();

resetTxForm();

renderMoney();



// ========================================
// ALL RECORDS
// ========================================

function recordsTemplate() {

    return `
        <section class="calendar-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">ALL IN ONE</p>
                    <h2>All Records</h2>
                </div>
            </div>

            <div class="calendar-card">
                <div class="calendar-header">
                    <button type="button" data-el="prevMonth">‹</button>
                    <h3 data-el="monthLabel">Month Year</h3>
                    <button type="button" data-el="nextMonth">›</button>
                </div>

                <div class="calendar-grid" data-el="calendarGrid"></div>

                <p class="rec-note">
                    Four dots per day, left → right:
                    Habits · Vitamins · Work · Money.<br>
                    Green = complete · Pula = partial · Dilaw = nagtrabaho ·
                    Abo = off · Asul = may money record.
                </p>

                <div class="selected-day" data-el="detail"></div>
            </div>
        </section>

        <section class="stats-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow" data-el="range">THIS WEEK</p>
                    <h2>Weekly Overview</h2>
                </div>
            </div>

            <div class="stats-card rec-card">
                <div class="rec-top">
                    <div>
                        <small>HABITS</small>
                        <h3 data-el="hVal">0%</h3>
                    </div>
                    <span class="rec-sub" data-el="hSub"></span>
                </div>
                <div class="weekly-chart mini" data-el="hChart"></div>
            </div>

            <div class="stats-card rec-card rec-vit">
                <div class="rec-top">
                    <div>
                        <small>VITAMINS</small>
                        <h3 data-el="vVal">0%</h3>
                    </div>
                    <span class="rec-sub" data-el="vSub"></span>
                </div>
                <div class="weekly-chart mini" data-el="vChart"></div>
            </div>

            <div class="stats-card rec-card rec-work">
                <div class="rec-top">
                    <div>
                        <small>CONSTRUCTION WORK</small>
                        <h3 data-el="kVal">0 days</h3>
                    </div>
                    <span class="rec-sub" data-el="kSub"></span>
                </div>
                <div class="weekly-chart mini" data-el="kChart"></div>
            </div>

            <div class="stats-card rec-card rec-money">
                <div class="rec-top">
                    <div>
                        <small>MONEY</small>
                        <h3 data-el="mVal">₱0</h3>
                    </div>
                    <span class="rec-sub" data-el="mSub"></span>
                </div>
                <div class="weekly-chart mini" data-el="mChart"></div>
            </div>
        </section>
    `;

}

const recordsPanel = makeEl("div", "panel");

recordsPanel.dataset.panel = "records";

recordsPanel.innerHTML = recordsTemplate();

panelsHost.appendChild(recordsPanel);

const rEl = name => recordsPanel.querySelector(`[data-el="${name}"]`);

let recordsDate = today;
let recordsCalendar = new Date();

function checklistDot(record) {

    if (!record || !record.total) return "dim";

    return record.completed === record.total ? "good" : "part";

}

function workDot(record) {

    if (!record) return "dim";

    return record.worked ? "work" : "off";

}

function renderRecordsCalendar() {

    const grid = rEl("calendarGrid");

    grid.innerHTML = "";

    const year = recordsCalendar.getFullYear();
    const month = recordsCalendar.getMonth();

    rEl("monthLabel").textContent = recordsCalendar.toLocaleDateString(
        "en-US",
        { month: "long", year: "numeric" }
    );

    ["S", "M", "T", "W", "T", "F", "S"].forEach(letter => {

        grid.appendChild(makeEl("div", "calendar-day weekday", letter));

    });

    const firstDay = new Date(year, month, 1).getDay();

    const totalDays = new Date(year, month + 1, 0).getDate();

    const habitsHistory = habitsTracker.getHistory();
    const vitaminsHistory = vitaminsTracker.getHistory();

    const moneyDates = new Set(transactions.map(t => t.date));

    const mergedLog = mergedWorkLog();

    for (let i = 0; i < firstDay; i++) {

        grid.appendChild(makeEl("div", "calendar-day empty"));

    }

    for (let day = 1; day <= totalDays; day++) {

        const dateKey = getLocalDate(new Date(year, month, day));

        const cell = makeEl("button", "calendar-day rec");

        cell.type = "button";

        cell.appendChild(makeEl("span", "", String(day)));

        const dots = makeEl("span", "dots");

        [
            checklistDot(habitsHistory[dateKey]),
            checklistDot(vitaminsHistory[dateKey]),
            workDot(mergedLog[dateKey]),
            moneyDates.has(dateKey) ? "money" : "dim"
        ].forEach(kind => {

            dots.appendChild(makeEl("i", "dot " + kind));

        });

        cell.appendChild(dots);

        if (dateKey === today) cell.classList.add("today");

        if (dateKey === recordsDate) cell.classList.add("selected");

        if (dateKey > today) {

            cell.disabled = true;

        } else {

            cell.addEventListener("click", () => selectRecordsDate(dateKey));

        }

        grid.appendChild(cell);

    }

}

function renderRecordsDetail() {

    const box = rEl("detail");

    box.replaceChildren();

    box.appendChild(makeEl(
        "strong",
        "",
        parseDate(recordsDate).toLocaleDateString(
            "en-US",
            { month: "long", day: "numeric", year: "numeric" }
        )
    ));

    const h = habitsTracker.getHistory()[recordsDate];
    const v = vitaminsTracker.getHistory()[recordsDate];
    const w = mergedWorkLog()[recordsDate];

    box.appendChild(makeEl(
        "p",
        "",
        "Habits: " + (h && h.total ? `${h.completed} of ${h.total} completed` : "No record")
    ));

    box.appendChild(makeEl(
        "p",
        "",
        "Vitamins: " + (v && v.total ? `${v.completed} of ${v.total} completed` : "No record")
    ));

    let workText = "No record";

    if (w) {

        workText = w.worked
            ? "Nagtrabaho" +
              (w.site ? " — " + w.site : "") +
              (w.pay ? " · " + peso(w.pay) : "")
            : "Off";

    }

    box.appendChild(makeEl("p", "", "Work: " + workText));

    const moneyCount = transactions.filter(t => t.date === recordsDate).length;

    const moneyDay = daySums(recordsDate);

    box.appendChild(makeEl(
        "p",
        "",
        "Money: " + (moneyCount
            ? `Income ${money(moneyDay.income)} · Expenses ${money(moneyDay.expense)} ` +
              `(${moneyCount} ${moneyCount === 1 ? "record" : "records"})`
            : "No record")
    ));

}

function checklistWeek(history, dates) {

    let completed = 0;
    let total = 0;

    const bars = dates.map(date => {

        const key = getLocalDate(date);

        const record = history[key];

        const c = record ? record.completed : 0;
        const t = record ? record.total : 0;

        completed += c;
        total += t;

        return {
            dateKey: key,
            date,
            name: date.toLocaleDateString("en-US", { weekday: "short" }),
            pct: t > 0 ? Math.round((c / t) * 100) : 0
        };

    });

    return {
        bars,
        completed,
        total,
        percent: total > 0 ? Math.round((completed / total) * 100) : 0
    };

}

function renderRecordsStats() {

    const dates = getWeekDates(parseDate(recordsDate));

    rEl("range").textContent =
        (shortDate(dates[0]) + " – " + shortDate(dates[6])).toUpperCase();

    const pick = (key, date) => {

        recordsCalendar = new Date(date.getFullYear(), date.getMonth(), 1);

        selectRecordsDate(key);

    };

    const h = checklistWeek(habitsTracker.getHistory(), dates);

    rEl("hVal").textContent = h.percent + "%";

    rEl("hSub").textContent = `${h.completed} of ${h.total} done`;

    renderBars(rEl("hChart"), h.bars, recordsDate, pick);

    const v = checklistWeek(vitaminsTracker.getHistory(), dates);

    rEl("vVal").textContent = v.percent + "%";

    rEl("vSub").textContent = `${v.completed} of ${v.total} taken`;

    renderBars(rEl("vChart"), v.bars, recordsDate, pick);

    const keys = dates.map(date => getLocalDate(date));

    const allWork = mergedWorkLog();

    const week = workSum(keys, allWork);

    let maxPay = 0;

    keys.forEach(key => {

        const record = allWork[key];

        if (record && record.worked) {
            maxPay = Math.max(maxPay, Number(record.pay) || 0);
        }

    });

    const workBars = dates.map((date, index) => {

        const record = allWork[keys[index]];

        let pct = 0;

        if (record && record.worked) {

            pct = maxPay > 0
                ? Math.max(15, Math.round(((Number(record.pay) || 0) / maxPay) * 100))
                : 100;

        }

        return {
            dateKey: keys[index],
            date,
            name: date.toLocaleDateString("en-US", { weekday: "short" }),
            pct
        };

    });

    rEl("kVal").textContent =
        `${week.days} ${week.days === 1 ? "day" : "days"}`;

    rEl("kSub").textContent = peso(week.pay);

    renderBars(rEl("kChart"), workBars, recordsDate, pick);

    const moneyDays = dates.map(date => {

        const key = getLocalDate(date);

        const sums = daySums(key);

        return {
            key,
            name: date.toLocaleDateString("en-US", { weekday: "short" }),
            inc: sums.income,
            exp: sums.expense
        };

    });

    const moneyIn = round2(moneyDays.reduce((sum, d) => sum + d.inc, 0));

    const moneyOut = round2(moneyDays.reduce((sum, d) => sum + d.exp, 0));

    rEl("mVal").textContent = moneySigned(moneyIn - moneyOut);

    rEl("mSub").textContent = `Income ${money(moneyIn)} · Expenses ${money(moneyOut)}`;

    renderDualBars(rEl("mChart"), moneyDays, recordsDate, key => {

        const picked = parseDate(key);

        pick(key, picked);

    });

}

function renderRecords() {

    renderRecordsCalendar();

    renderRecordsDetail();

    renderRecordsStats();

}

function selectRecordsDate(dateKey) {

    recordsDate = dateKey;

    renderRecords();

}

rEl("prevMonth").addEventListener("click", () => {

    recordsCalendar.setDate(1);

    recordsCalendar.setMonth(recordsCalendar.getMonth() - 1);

    renderRecordsCalendar();

});

rEl("nextMonth").addEventListener("click", () => {

    recordsCalendar.setDate(1);

    recordsCalendar.setMonth(recordsCalendar.getMonth() + 1);

    renderRecordsCalendar();

});

renderRecords();


// ========================================
// UTANG (ako ang may utang / may utang sa akin)
// debts = [{ id, dir:"owe"|"lent", person, amount, date, note,
//            deduct, payments:[{ id, date, amount }] }]
// Ang pera sa wallet ay naka-link sa Transactions (source: "debt").
// ========================================

var debts = readJSON("lockedInDebts", []);

if (!Array.isArray(debts)) debts = [];

debts = debts
    .filter(d =>
        d &&
        typeof d.id === "string" &&
        (d.dir === "owe" || d.dir === "lent") &&
        Number(d.amount) > 0 &&
        isDateKey(d.date)
    )
    .map(d => ({
        id: d.id,
        dir: d.dir,
        person: String(d.person || "").slice(0, 30),
        amount: round2(d.amount),
        date: d.date,
        note: String(d.note || "").slice(0, 60),
        deduct: d.dir === "owe" && d.deduct === true,
        payments: Array.isArray(d.payments)
            ? d.payments
                .filter(x => x && typeof x.id === "string" &&
                    Number(x.amount) > 0 && isDateKey(x.date))
                .map(x => ({ id: x.id, date: x.date, amount: round2(x.amount) }))
            : []
    }));

function saveDebts() {

    localStorage.setItem("lockedInDebts", JSON.stringify(debts));

}

function debtPaid(d) {

    return round2(d.payments.reduce((sum, x) => sum + x.amount, 0));

}

function debtLeft(d) {

    return Math.max(0, round2(d.amount - debtPaid(d)));

}

function debtTotals() {

    let owe = 0;
    let lent = 0;

    debts.forEach(d => {

        if (d.dir === "owe") owe += debtLeft(d);
        else lent += debtLeft(d);

    });

    return { owe: round2(owe), lent: round2(lent) };

}

// Kabuuang utang na ibabawas sa sahod (hindi pa nababayaran)
function deductFromPayTotal() {

    if (!Array.isArray(debts)) return 0;

    return round2(debts
        .filter(d => d.dir === "owe" && d.deduct)
        .reduce((sum, d) => sum + debtLeft(d), 0));

}

function debtWalletOptions() {

    const options = wallets.map(w => ({ value: w.id, label: w.name }));

    options.push({ value: "none", label: "Don't record in wallet" });

    return options;

}

// ---------- Link sa Transactions ----------

function debtTxFind(debtId, payId) {

    return transactions.findIndex(t =>
        t.source === "debt" &&
        t.debtId === debtId &&
        (payId ? t.payId === payId : !t.payId)
    );

}

function debtTxRemove(debtId, payId) {

    const idx = debtTxFind(debtId, payId);

    if (idx >= 0) {

        transactions.splice(idx, 1);

        saveTransactions();

    }

}

function debtTxUpsert(debt, payId, amount, date, walletId, note) {

    if (!walletById(walletId)) {

        debtTxRemove(debt.id, payId);

        return;
    }

    // Hiniram: pumasok ang pera. Pinautang: lumabas.
    // Bayad ko: lumabas. Bayad sa akin: pumasok.
    const incoming = payId
        ? debt.dir === "lent"
        : debt.dir === "owe";

    const idx = debtTxFind(debt.id, payId);

    const record = {
        type: incoming ? "income" : "expense",
        amount: round2(amount),
        category: "Debt",
        wallet: walletId,
        date,
        note,
        source: "debt",
        debtId: debt.id
    };

    if (payId) record.payId = payId;

    if (idx >= 0) {

        transactions[idx] = { ...transactions[idx], ...record };

    } else {

        transactions.push({ id: genId(), ...record });

    }

    saveTransactions();

}

function debtNote(debt, isPayment) {

    const who = debt.person || "—";

    if (debt.dir === "owe") {

        return isPayment ? `Payment to ${who}` : `Borrowed from ${who}` +
            (debt.note ? " · " + debt.note : "");

    }

    return isPayment ? `Payment from ${who}` : `Lent to ${who}` +
        (debt.note ? " · " + debt.note : "");

}

function refreshAfterDebt() {

    renderDebts();

    renderMoney();

    renderRecords();

    renderWorkPending();

}

// ---------- Panel ----------

function debtTemplate() {

    return `
        <section class="work-stats money-stats">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">MONEY</p>
                    <h2>Debt</h2>
                </div>
            </div>

            <div class="stats-card">
                <div class="stats-top">
                    <div>
                        <small>I STILL OWE</small>
                        <h3 data-el="owe">₱0</h3>
                        <p data-el="sub">Owed to me ₱0</p>
                    </div>
                    <div class="stats-icon">🤝</div>
                </div>

                <div class="pending-box" data-el="deductBox"></div>
            </div>
        </section>

        <section class="stats-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">LISTAHAN</p>
                    <h2>Debts</h2>
                </div>
                <button type="button" class="chip-btn" data-el="addDebt">＋ Debt</button>
            </div>

            <div data-el="list"></div>

            <p class="rec-note">
                Tap \"Pay\" when you pay (or get paid).
                Tap a payment to delete it. If the payment was deducted
                from your pay, choose "Don't record in wallet".
            </p>
        </section>
    `;

}

const debtPanel = makeEl("div", "panel");

debtPanel.dataset.panel = "debts";

debtPanel.innerHTML = debtTemplate();

panelsHost.appendChild(debtPanel);

const dEl = name => debtPanel.querySelector(`[data-el="${name}"]`);

function renderDebts() {

    const totals = debtTotals();

    dEl("owe").textContent = money(totals.owe);

    dEl("sub").textContent = `Owed to me ${money(totals.lent)}`;

    const deduct = deductFromPayTotal();

    const box = dEl("deductBox");

    if (deduct > 0) {

        box.style.display = "";

        box.textContent = `To deduct from pay: ${money(deduct)}`;

    } else {

        box.style.display = "none";

    }

    const list = dEl("list");

    list.innerHTML = "";

    if (debts.length === 0) {

        const empty = makeEl("div", "empty-state");

        empty.appendChild(makeEl("span", "", "🤝"));
        empty.appendChild(makeEl("p", "", "No debts yet"));
        empty.appendChild(makeEl(
            "small",
            "",
            "Tap ＋ Debt to add one."
        ));

        list.appendChild(empty);

        return;
    }

    const sorted = debts.slice().sort((a, b) => {

        const aDone = debtLeft(a) === 0 ? 1 : 0;
        const bDone = debtLeft(b) === 0 ? 1 : 0;

        if (aDone !== bDone) return aDone - bDone;

        return a.date < b.date ? 1 : -1;

    });

    sorted.forEach(d => {

        const left = debtLeft(d);

        const paid = debtPaid(d);

        const card = makeEl(
            "div",
            "stats-card debt-card " + d.dir + (left === 0 ? " done" : "")
        );

        const top = makeEl("div", "debt-top");

        const info = makeEl("div");

        const person = makeEl("div", "debt-person", d.person || "—");

        if (d.deduct && left > 0) {

            person.appendChild(makeEl("span", "debt-tag", "deducted from pay"));

        }

        info.appendChild(person);

        info.appendChild(makeEl(
            "div",
            "debt-sub",
            (d.dir === "owe" ? "I owe" : "Owed to me") +
                " · " + parseDate(d.date).toLocaleDateString(
                    "en-US",
                    { month: "short", day: "numeric" }
                ) +
                (d.note ? " · " + d.note : "")
        ));

        top.appendChild(info);

        top.appendChild(makeEl(
            "div",
            "debt-left " + d.dir,
            left === 0 ? "✅ Paid" : money(left)
        ));

        card.appendChild(top);

        const track = makeEl("div", "cat-track");

        const fill = makeEl("div", "cat-fill");

        fill.style.width = Math.min(100, Math.round((paid / d.amount) * 100)) + "%";

        track.appendChild(fill);

        card.appendChild(track);

        card.appendChild(makeEl(
            "div",
            "debt-sub",
            `Paid ${money(paid)} of ${money(d.amount)}`
        ));

        d.payments
            .slice()
            .sort((a, b) => a.date < b.date ? 1 : -1)
            .forEach(x => {

                const row = makeEl("div", "debt-pay");

                row.appendChild(makeEl(
                    "span",
                    "",
                    "Payment · " + parseDate(x.date).toLocaleDateString(
                        "en-US",
                        { month: "short", day: "numeric" }
                    )
                ));

                row.appendChild(makeEl("span", "", money(x.amount)));

                row.addEventListener("click", () => {

                    if (!confirm(`Delete payment of ${money(x.amount)}?`)) return;

                    d.payments = d.payments.filter(y => y.id !== x.id);

                    debtTxRemove(d.id, x.id);

                    saveDebts();

                    refreshAfterDebt();

                    showToast("Payment deleted");

                });

                card.appendChild(row);

            });

        const actions = makeEl("div", "debt-actions");

        if (left > 0) {

            const payBtn = makeEl(
                "button",
                "chip-btn",
                d.dir === "owe" ? "💸 Pay" : "💰 Natanggap"
            );

            payBtn.type = "button";

            payBtn.addEventListener("click", () => openDebtPaySheet(d));

            actions.appendChild(payBtn);

        }

        const editBtn = makeEl("button", "chip-btn", "✏️ Edit");

        editBtn.type = "button";

        editBtn.addEventListener("click", () => openDebtSheet(d));

        actions.appendChild(editBtn);

        card.appendChild(actions);

        list.appendChild(card);

    });

}

// ---------- Sheets ----------

function openDebtSheet(existing) {

    const d = existing || null;

    const principalIdx = d ? debtTxFind(d.id, null) : -1;

    const walletValue = d
        ? (principalIdx >= 0 ? transactions[principalIdx].wallet : "none")
        : (wallets[0] ? wallets[0].id : "none");

    openSheet({
        title: d ? "Edit Debt" : "New Debt",
        submitLabel: "Save",
        fields: [
            {
                key: "dir",
                label: "Uri",
                type: "select",
                options: [
                    { value: "owe", label: "I owe (I borrowed)" },
                    { value: "lent", label: "Owes me (I lent)" }
                ],
                value: d ? d.dir : "owe"
            },
            {
                key: "person",
                label: "Kanino / kanino galing",
                type: "text",
                value: d ? d.person : "",
                placeholder: "Hal. Foreman, kapitbahay",
                maxLength: 30
            },
            {
                key: "amount",
                label: "Amount (₱)",
                type: "number",
                value: d ? d.amount : "",
                placeholder: "0"
            },
            {
                key: "date",
                label: "Date",
                type: "date",
                value: d ? d.date : today
            },
            {
                key: "note",
                label: "What for (optional)",
                type: "text",
                value: d ? d.note : "",
                placeholder: "Hal. Pang-gas",
                maxLength: 60
            },
            {
                key: "wallet",
                label: "Wallet (where the money moved)",
                type: "select",
                options: debtWalletOptions(),
                value: walletValue
            },
            {
                key: "deduct",
                label: "Deduct from pay? (foreman advance)",
                type: "select",
                options: [
                    { value: "no", label: "No" },
                    { value: "yes", label: "Yes, deduct from pay" }
                ],
                value: d && d.deduct ? "yes" : "no"
            }
        ],
        note: "Borrowed: money goes into the wallet. Lent: money goes out. " +
            "If it’s already in Transactions, choose " +
            "\"Don't record in wallet\" to avoid doubles.",
        onSubmit(values) {

            const person = values.person.trim();

            const amount = round2(values.amount);

            if (!person) {

                showToast("Enter the person's name");

                return false;
            }

            if (!(amount > 0)) {

                showToast("Enter an amount");

                return false;
            }

            if (!isDateKey(values.date)) {

                showToast("Enter a date");

                return false;
            }

            if (d && amount < debtPaid(d)) {

                showToast("Lower than the amount already paid");

                return false;
            }

            if (
                values.dir === "lent" &&
                values.wallet !== "none" &&
                !hasEnoughBalance(
                    values.wallet,
                    amount,
                    principalIdx >= 0 ? transactions[principalIdx].id : null
                )
            ) {
                return false;
            }

            const debt = d || {
                id: genId(),
                payments: []
            };

            debt.dir = values.dir === "lent" ? "lent" : "owe";

            debt.person = person;

            debt.amount = amount;

            debt.date = values.date;

            debt.note = values.note.trim();

            debt.deduct = debt.dir === "owe" && values.deduct === "yes";

            if (!d) debts.push(debt);

            saveDebts();

            // Kapag nagpalit ng uri, linisin ang mga naka-link na payments tx
            // (iba na ang direksyon) at itala ulit.
            if (d) {

                debt.payments.forEach(x => {

                    const i = debtTxFind(debt.id, x.id);

                    if (i >= 0) {

                        const w = transactions[i].wallet;

                        debtTxUpsert(
                            debt, x.id, x.amount, x.date, w,
                            debtNote(debt, true)
                        );

                    }

                });

            }

            if (values.wallet === "none") {

                debtTxRemove(debt.id, null);

            } else {

                debtTxUpsert(
                    debt, null, amount, debt.date, values.wallet,
                    debtNote(debt, false)
                );

            }

            refreshAfterDebt();

            showToast("Debt saved ✓");

        },
        onDelete: d
            ? () => {

                if (!confirm(
                    `Delete the debt with ${d.person}? Linked ` +
                    "transactions will also be deleted."
                )) {
                    return false;
                }

                transactions = transactions.filter(
                    t => !(t.source === "debt" && t.debtId === d.id)
                );

                saveTransactions();

                debts = debts.filter(x => x.id !== d.id);

                saveDebts();

                refreshAfterDebt();

                showToast("Debt deleted");

            }
            : null
    });

}

function openDebtPaySheet(d) {

    const left = debtLeft(d);

    openSheet({
        title: d.dir === "owe"
            ? "Payment to " + d.person
            : "Natanggap kay " + d.person,
        submitLabel: "Save",
        fields: [
            {
                key: "amount",
                label: "Amount (₱)",
                type: "number",
                value: left,
                placeholder: "0"
            },
            {
                key: "date",
                label: "Date",
                type: "date",
                value: today
            },
            {
                key: "wallet",
                label: "Wallet",
                type: "select",
                options: debtWalletOptions(),
                value: d.deduct
                    ? "none"
                    : (wallets[0] ? wallets[0].id : "none")
            }
        ],
        note: `Remaining ${money(left)}. If it was deducted from your pay, ` +
            "choose \"Don't record in wallet\".",
        onSubmit(values) {

            const amount = round2(values.amount);

            if (!(amount > 0)) {

                showToast("Enter an amount");

                return false;
            }

            if (amount > left) {

                showToast("More than what’s left (" + money(left) + ")");

                return false;
            }

            if (!isDateKey(values.date)) {

                showToast("Enter a date");

                return false;
            }

            if (
                d.dir === "owe" &&
                values.wallet !== "none" &&
                !hasEnoughBalance(values.wallet, amount, null)
            ) {
                return false;
            }

            const pay = { id: genId(), date: values.date, amount };

            d.payments.push(pay);

            saveDebts();

            if (values.wallet !== "none") {

                debtTxUpsert(
                    d, pay.id, amount, pay.date, values.wallet,
                    debtNote(d, true)
                );

            }

            refreshAfterDebt();

            showToast("Payment saved ✓");

        }
    });

}

dEl("addDebt").addEventListener("click", () => openDebtSheet(null));

renderDebts();

renderWorkPending();


// ========================================
// KATAWAN: CALORIES, WORKOUT, TIMBANG
// fitness = { goal:{ calories, protein, weight },
//             meals:{ date:[{ id, name, qty, kcal, protein }] },
//             workouts:{ date:[{ id, name, sets, reps, kg }] },
//             weights:{ date: kg },
//             foods:[{ id, name, unit, kcal, protein }] }
// ========================================

var fitness = readJSON("lockedInFitness", null);

function fitObj(value) {

    return value && typeof value === "object" && !Array.isArray(value)
        ? value
        : {};

}

fitness = fitObj(fitness);

fitness.goal = fitObj(fitness.goal);

fitness.meals = fitObj(fitness.meals);

fitness.workouts = fitObj(fitness.workouts);

fitness.weights = fitObj(fitness.weights);

fitness.water = fitObj(fitness.water);

fitness.foods = Array.isArray(fitness.foods) ? fitness.foods : [];

function fitSave() {

    localStorage.setItem("lockedInFitness", JSON.stringify(fitness));

}

const fmtNum = n => Math.round(Number(n) || 0).toLocaleString("en-US");

const fmtKg = n => (Math.round((Number(n) || 0) * 10) / 10).toLocaleString("en-US");

function fmtDayLabel(key) {

    const label = parseDate(key).toLocaleDateString(
        "en-US",
        { weekday: "short", month: "short", day: "numeric" }
    );

    return key === today ? "Today · " + label : label;

}

function shiftDay(key, delta) {

    const d = parseDate(key);

    d.setDate(d.getDate() + delta);

    return getLocalDate(d);

}

// Tantiya lang ang mga ito (karaniwang laki ng Pinoy na kain)
const BASE_FOODS = [
    { id: "b-kanin", name: "Kanin", unit: "1 basong kanin", kcal: 205, protein: 4 },
    { id: "b-itlog", name: "Itlog", unit: "1 pc (prito)", kcal: 90, protein: 6 },
    { id: "b-manok", name: "Manok", unit: "1 piraso (prito/adobo)", kcal: 230, protein: 22 },
    { id: "b-isda", name: "Isda", unit: "1 piraso (prito)", kcal: 180, protein: 22 },
    { id: "b-baboy", name: "Baboy", unit: "1 hiwa (ulam)", kcal: 180, protein: 12 },
    { id: "b-hotdog", name: "Hotdog", unit: "1 pc", kcal: 150, protein: 5 },
    { id: "b-sardinas", name: "Sardinas", unit: "1 lata", kcal: 200, protein: 20 },
    { id: "b-corned", name: "Corned beef", unit: "1/2 lata", kcal: 170, protein: 11 },
    { id: "b-pandesal", name: "Pandesal", unit: "1 pc", kcal: 100, protein: 3 },
    { id: "b-noodles", name: "Instant noodles", unit: "1 pack", kcal: 360, protein: 8 },
    { id: "b-gulay", name: "Ginisang gulay", unit: "1 tasa", kcal: 90, protein: 4 },
    { id: "b-saging", name: "Saging", unit: "1 pc", kcal: 110, protein: 1 },
    { id: "b-gatas", name: "Gatas", unit: "1 baso", kcal: 150, protein: 8 },
    { id: "b-pb", name: "Peanut butter", unit: "1 kutsara", kcal: 95, protein: 4 },
    { id: "b-kape", name: "Kape 3-in-1", unit: "1 sachet", kcal: 75, protein: 1 }
];

const COMMON_EXERCISES = [
    "Push-up", "Pull-up", "Squat", "Bench press", "Dumbbell curl",
    "Shoulder press", "Dips", "Deadlift", "Sit-up", "Plank (sec)"
];

function mealsOf(key) {

    return Array.isArray(fitness.meals[key]) ? fitness.meals[key] : [];

}

function workoutsOf(key) {

    return Array.isArray(fitness.workouts[key]) ? fitness.workouts[key] : [];

}

function mealTotals(key) {

    let kcal = 0;
    let protein = 0;

    mealsOf(key).forEach(m => {

        kcal += Number(m.kcal) || 0;
        protein += Number(m.protein) || 0;

    });

    return { kcal, protein };

}

function workoutTotals(key) {

    let sets = 0;
    let reps = 0;
    let volume = 0;

    workoutsOf(key).forEach(w => {

        const s = Number(w.sets) || 0;
        const r = Number(w.reps) || 0;

        sets += s;
        reps += s * r;
        volume += s * r * (Number(w.kg) || 0);

    });

    return { count: workoutsOf(key).length, sets, reps, volume };

}

function latestWeightKey() {

    const keys = Object.keys(fitness.weights).sort();

    return keys.length ? keys[keys.length - 1] : null;

}

function workoutDaysThisWeek() {

    return getSunSatDates(new Date())
        .map(d => getLocalDate(d))
        .filter(k => workoutsOf(k).length > 0)
        .length;

}

function fitPanel(id, html) {

    const panel = makeEl("div", "panel");

    panel.dataset.panel = id;

    panel.innerHTML = html;

    panelsHost.appendChild(panel);

    return panel;

}

function dayNavHTML() {

    return `
        <div class="day-nav">
            <button type="button" class="day-btn" data-el="prev" aria-label="Previous day">‹</button>
            <strong data-el="dayLabel"></strong>
            <button type="button" class="day-btn" data-el="next" aria-label="Next day">›</button>
        </div>
    `;

}

// ---------- Target (calories, protein, timbang) ----------

function openFitGoalSheet() {

    openSheet({
        title: "Targets",
        submitLabel: "Save",
        fields: [
            {
                key: "calories",
                label: "Daily calorie target (kcal)",
                type: "number",
                value: fitness.goal.calories || "",
                placeholder: "Hal. 2800"
            },
            {
                key: "protein",
                label: "Daily protein target (g)",
                type: "number",
                value: fitness.goal.protein || "",
                placeholder: "Hal. 120"
            },
            {
                key: "water",
                label: "Daily water target (ml, 1 liter = 1000)",
                type: "number",
                value: fitness.goal.water || "",
                placeholder: "Hal. 2500"
            },
            {
                key: "weight",
                label: "Target weight (kg)",
                type: "number",
                value: fitness.goal.weight || "",
                placeholder: "Hal. 65"
            }
        ],
        note: "To build muscle you need to eat more than " +
            "you burn. Set a target you can keep up " +
            "every day. If unsure, ask a doctor or " +
            "nutritionist.",
        onSubmit(values) {

            const num = v => Number(v) > 0 ? Math.round(Number(v) * 10) / 10 : 0;

            fitness.goal.calories = num(values.calories);
            fitness.goal.protein = num(values.protein);
            fitness.goal.weight = num(values.weight);
            fitness.goal.water = Math.round(num(values.water));

            fitSave();

            renderFitness();

            showToast("Target saved ✓");

        }
    });

}

// ========== CALORIES ==========

const calPanel = fitPanel("calories", `
    <section class="work-stats money-stats">
        <div class="section-heading">
            <div>
                <p class="eyebrow">BODY</p>
                <h2>Calories</h2>
            </div>
            <button type="button" class="chip-btn" data-el="goal">🎯 Target</button>
        </div>

        <div class="stats-card">
            ${dayNavHTML()}

            <div class="stats-top">
                <div>
                    <small>KINAIN</small>
                    <h3 data-el="kcal">0 kcal</h3>
                    <p data-el="kcalSub"></p>
                </div>
                <div class="stats-icon">🍽</div>
            </div>

            <div class="cat-track"><div class="cat-fill" data-el="kcalFill"></div></div>

            <div class="debt-sub fit-protein" data-el="protein"></div>

            <div class="cat-track"><div class="cat-fill protein" data-el="proteinFill"></div></div>
        </div>
    </section>

    <section class="stats-section">
        <div class="section-heading">
            <div>
                <p class="eyebrow">WHAT YOU ATE</p>
                <h2>Listahan</h2>
            </div>
            <div style="display:flex;gap:8px">
                <button type="button" class="chip-btn" data-el="scanFood" style="background:var(--red);color:#fff;border-color:var(--red)">📷 Scan</button>
                <button type="button" class="chip-btn" data-el="addFood">＋ Food</button>
            </div>
        </div>

        <div class="stats-card" data-el="list"></div>

        <p class="eyebrow fit-eyebrow">QUICK ADD</p>

        <div class="job-bar" data-el="foods"></div>

        <p class="rec-note">
            Calories and protein in the list are only estimates.
            Tap a food to choose how many, and tap a
            logged entry to delete it.
        </p>
    </section>

    <section class="work-stats money-stats">
        <div class="section-heading">
            <div>
                <p class="eyebrow">7 DAYS</p>
                <h2>Calories chart</h2>
            </div>
        </div>

        <div class="stats-card">
            <div class="weekly-chart" data-el="chart"></div>
            <p class="work-detail" data-el="avg"></p>
        </div>
    </section>
`);

const cEl = name => calPanel.querySelector(`[data-el="${name}"]`);

let calDay = today;

function foodList() {

    return BASE_FOODS.concat(
        fitness.foods
            .filter(f => f && typeof f.id === "string" && Number(f.kcal) > 0)
            .map(f => ({
                id: f.id,
                name: String(f.name || "Food").slice(0, 30),
                unit: String(f.unit || "1 serving").slice(0, 30),
                kcal: Number(f.kcal),
                protein: Number(f.protein) || 0,
                custom: true
            }))
    );

}

function renderCalories() {

    cEl("dayLabel").textContent = fmtDayLabel(calDay);

    cEl("next").disabled = calDay >= today;

    const totals = mealTotals(calDay);

    const goal = Number(fitness.goal.calories) || 0;

    const goalProtein = Number(fitness.goal.protein) || 0;

    cEl("kcal").textContent = fmtNum(totals.kcal) + " kcal";

    if (goal > 0) {

        const diff = goal - totals.kcal;

        cEl("kcalSub").textContent = diff >= 0
            ? `Target ${fmtNum(goal)} · ${fmtNum(diff)} to go`
            : `Target ${fmtNum(goal)} · over by ${fmtNum(-diff)}`;

    } else {

        cEl("kcalSub").textContent = "Tap 🎯 Target to set a target";

    }

    cEl("kcalFill").style.width =
        (goal > 0 ? Math.min(100, Math.round((totals.kcal / goal) * 100)) : 0) + "%";

    cEl("protein").textContent = goalProtein > 0
        ? `Protein ${fmtNum(totals.protein)} / ${fmtNum(goalProtein)} g`
        : `Protein ${fmtNum(totals.protein)} g`;

    cEl("proteinFill").style.width =
        (goalProtein > 0
            ? Math.min(100, Math.round((totals.protein / goalProtein) * 100))
            : 0) + "%";

    // Listahan ng kinain sa araw
    const list = cEl("list");

    list.innerHTML = "";

    const meals = mealsOf(calDay);

    if (meals.length === 0) {

        list.appendChild(makeEl("p", "work-detail", "Nothing eaten logged for this day."));

    }

    meals.forEach(m => {

        const row = makeEl("div", "fit-row");

        const left = makeEl("div");

        left.appendChild(makeEl(
            "div",
            "fit-name",
            (Number(m.qty) && Number(m.qty) !== 1 ? m.qty + "× " : "") + m.name
        ));

        left.appendChild(makeEl(
            "div",
            "fit-sub",
            Number(m.protein) > 0 ? fmtNum(m.protein) + " g protein" : "no protein logged"
        ));

        row.appendChild(left);

        row.appendChild(makeEl("div", "fit-val", fmtNum(m.kcal) + " kcal"));

        row.addEventListener("click", () => {

            if (!confirm(`Delete \"${m.name}\"?`)) return;

            fitness.meals[calDay] = mealsOf(calDay).filter(x => x.id !== m.id);

            if (fitness.meals[calDay].length === 0) delete fitness.meals[calDay];

            fitSave();

            renderFitness();

            showToast("Deleted");

        });

        list.appendChild(row);

    });

    // Mabilis na idagdag
    const foods = cEl("foods");

    foods.innerHTML = "";

    foodList().forEach(food => {

        const chip = makeEl("button", "job-chip", `${food.name} · ${fmtNum(food.kcal)}`);

        chip.type = "button";

        chip.addEventListener("click", () => openFoodSheet(food));

        foods.appendChild(chip);

    });

    // 7 araw
    const dates = [];

    for (let i = 6; i >= 0; i--) {

        dates.push(parseDate(shiftDay(today, -i)));

    }

    const kcals = dates.map(d => mealTotals(getLocalDate(d)).kcal);

    const maxKcal = Math.max(goal, ...kcals, 1);

    renderBars(
        cEl("chart"),
        dates.map((d, i) => ({
            dateKey: getLocalDate(d),
            date: d,
            name: d.toLocaleDateString("en-US", { weekday: "short" }),
            pct: kcals[i] > 0 ? Math.max(8, Math.round((kcals[i] / maxKcal) * 100)) : 0
        })),
        calDay,
        key => {

            calDay = key;

            renderCalories();

        }
    );

    const logged = kcals.filter(k => k > 0);

    cEl("avg").textContent = logged.length
        ? `Average: ${fmtNum(logged.reduce((a, b) => a + b, 0) / logged.length)} kcal/day ` +
          `(${logged.length} days logged)`
        : "";

}

function openFoodSheet(food) {

    openSheet({
        title: `${food.name} (${food.unit})`,
        submitLabel: "Add",
        fields: [
            {
                key: "qty",
                label: "Ilan? (1 = " + food.unit + ")",
                type: "number",
                value: 1,
                placeholder: "1"
            }
        ],
        note: `${fmtNum(food.kcal)} kcal and ${fmtNum(food.protein)} g protein ` +
            "each (estimate only).",
        onSubmit(values) {

            const qty = Number(values.qty);

            if (!(qty > 0) || qty > 50) {

                showToast("Enter how many (1–50)");

                return false;
            }

            const list = (fitness.meals[calDay] = mealsOf(calDay));

            list.push({
                id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
                name: food.name,
                qty: Math.round(qty * 100) / 100,
                kcal: Math.round(food.kcal * qty),
                protein: Math.round(food.protein * qty * 10) / 10
            });

            fitSave();

            renderFitness();

            showToast("Naidagdag ✓");

        },
        onDelete: food.custom
            ? () => {

                if (!confirm(`Delete \"${food.name}\" from the list? Logged entries stay.`)) {
                    return false;
                }

                fitness.foods = fitness.foods.filter(f => f.id !== food.id);

                fitSave();

                renderFitness();

                showToast("Removed from list");

            }
            : null
    });

}

function openCustomFoodSheet() {

    openSheet({
        title: "Custom Food",
        submitLabel: "Add",
        fields: [
            {
                key: "name",
                label: "Food name",
                type: "text",
                placeholder: "Hal. Tinola",
                maxLength: 30
            },
            {
                key: "kcal",
                label: "Calories (kcal)",
                type: "number",
                placeholder: "0"
            },
            {
                key: "protein",
                label: "Protein (g, optional)",
                type: "number",
                placeholder: "0"
            },
            {
                key: "save",
                label: "Add to quick list?",
                type: "select",
                options: [
                    { value: "yes", label: "Yes, so I can reuse it" },
                    { value: "no", label: "No, just this once" }
                ],
                value: "yes"
            }
        ],
        note: "You can estimate: 1 cup of rice is about 205 kcal.",
        onSubmit(values) {

            const name = values.name.trim();

            const kcal = Math.round(Number(values.kcal));

            const protein = Number(values.protein) > 0
                ? Math.round(Number(values.protein) * 10) / 10
                : 0;

            if (!name) {

                showToast("Enter a name");

                return false;
            }

            if (!(kcal > 0) || kcal > 5000) {

                showToast("Enter calories");

                return false;
            }

            const list = (fitness.meals[calDay] = mealsOf(calDay));

            list.push({
                id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
                name,
                qty: 1,
                kcal,
                protein
            });

            if (values.save === "yes") {

                fitness.foods.push({
                    id: "f" + Date.now().toString(36),
                    name,
                    unit: "1 serving",
                    kcal,
                    protein
                });

            }

            fitSave();

            renderFitness();

            showToast("Naidagdag ✓");

        }
    });

}

cEl("prev").addEventListener("click", () => {

    calDay = shiftDay(calDay, -1);

    renderCalories();

});

cEl("next").addEventListener("click", () => {

    if (calDay >= today) return;

    calDay = shiftDay(calDay, 1);

    renderCalories();

});

cEl("goal").addEventListener("click", openFitGoalSheet);

cEl("addFood").addEventListener("click", openCustomFoodSheet);

// ========== AI FOOD SCAN (v2.0) ==========
// Ang Gemini key ay nasa phone mo LANG (localStorage). Hindi kasama sa backup, hindi sa GitHub.

const GEMINI_KEY_STORE = "lockedInGeminiKey";
const GEMINI_MODEL_STORE = "lockedInGeminiModel";
const GEMINI_MODEL_PICK = "lockedInGeminiModelAuto";
const GEMINI_DEFAULT_MODEL = "gemini-3.5-flash";
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/";

function lsGet(k) {
    try { return localStorage.getItem(k) || ""; } catch (e) { return ""; }
}

function lsSet(k, v) {
    try {
        if (v) localStorage.setItem(k, v); else localStorage.removeItem(k);
    } catch (e) { /* private mode */ }
}

const getGeminiKey = () => lsGet(GEMINI_KEY_STORE).trim();

function scanStyles() {

    if (document.getElementById("liScanStyle")) return;

    const st = document.createElement("style");

    st.id = "liScanStyle";

    st.textContent = `
.scan-btn{background:var(--red);color:#fff;border-color:var(--red)}
.scan-preview{width:100%;max-height:240px;object-fit:cover;border-radius:14px;border:1px solid var(--border);display:block;margin-bottom:12px}
.scan-status{display:flex;align-items:center;gap:10px;padding:12px;border:1px solid var(--border);border-radius:12px;background:var(--card-light);color:var(--muted);font-size:14px;margin-bottom:12px}
.scan-spin{width:18px;height:18px;border:3px solid var(--border);border-top-color:var(--red);border-radius:50%;animation:scanspin .8s linear infinite;flex:none}
@keyframes scanspin{to{transform:rotate(360deg)}}
.scan-break{margin:0 0 12px;padding:10px 12px;border-radius:12px;background:var(--card-light);border:1px solid var(--border);font-size:13px;color:var(--muted);line-height:1.5}
.scan-break b{color:var(--white)}
.scan-err{color:var(--red);font-size:14px;margin:0 0 12px;line-height:1.5}
.scan-row2{display:flex;gap:10px}.scan-row2>*{flex:1;min-width:0}
`;

    document.head.appendChild(st);

}

// --- pumili ng model automatically (nagbabago kasi ang pangalan ng models) ---
async function geminiListModels(key) {

    const res = await fetch(GEMINI_BASE + "models?pageSize=200", {
        headers: { "x-goog-api-key": key }
    });

    if (!res.ok) throw await geminiError(res);

    const data = await res.json();

    return (data.models || [])
        .filter(m => (m.supportedGenerationMethods || []).includes("generateContent"))
        .map(m => String(m.name || "").replace(/^models\//, ""));

}

function pickBestModel(names) {

    const cands = names
        .filter(n => /^gemini-[\d.]+-flash/.test(n))
        .filter(n => !/image|live|tts|audio|native|embed|robotics|computer|thinking|vision-exp/.test(n));

    if (!cands.length) return "";

    const score = n => {

        const v = parseFloat((n.match(/^gemini-([\d.]+)-flash/) || [])[1]) || 0;
        const lite = /lite/.test(n) ? 1 : 0;
        const unstable = /preview|exp/.test(n) ? 1 : 0;

        return v * 100 - lite * 30 - unstable * 5;

    };

    return cands.sort((a, b) => score(b) - score(a))[0];

}

async function geminiModel(key, forceRepick) {

    const manual = lsGet(GEMINI_MODEL_STORE).trim();

    if (manual) return manual;

    if (!forceRepick) {

        const cached = lsGet(GEMINI_MODEL_PICK);

        if (cached) return cached;

    }

    try {

        const best = pickBestModel(await geminiListModels(key));

        if (best) {

            lsSet(GEMINI_MODEL_PICK, best);

            return best;

        }

    } catch (e) {

        if (e && e.fatal) throw e;

    }

    return GEMINI_DEFAULT_MODEL;

}

async function geminiError(res) {

    let msg = "";

    try {
        const j = await res.json();
        msg = (j.error && j.error.message) || "";
    } catch (e) { /* ignore */ }

    const err = new Error(msg || ("Error " + res.status));

    err.status = res.status;

    if (res.status === 400 && /api key/i.test(msg)) err.fatal = "badkey";
    if (res.status === 401 || res.status === 403) err.fatal = "badkey";
    if (res.status === 429) err.fatal = "limit";

    return err;

}

function friendlyScanError(e) {

    if (e && e.fatal === "badkey") {
        return "Wrong or broken API key. Check Settings → AI Food Scan.";
    }

    if (e && e.fatal === "limit") {
        return "Gemini’s free limit is reached. Wait a while or try again tomorrow.";
    }

    if (e && [500, 502, 503, 504].includes(e.status)) {
        return "Google’s AI is very busy (not your app or key). Try again shortly.";
    }

    if (e && e.status === 404) {
        return "AI model not found. Try again or enter a model name in Settings → AI Food Scan.";
    }

    if (e && e.name === "TypeError") {
        return "No internet or can’t reach Google. Check your connection.";
    }

    if (e && e.code === "parse") {
        return "Couldn’t read the AI’s answer. Try again with a clearer picture.";
    }

    if (e && e.code === "blocked") {
        return "No food recognized in the picture. Try again.";
    }

    return "Scan failed: " + ((e && e.message) || "unknown error").slice(0, 160);

}

// --- liitan ang picture para mabilis at hindi maubos ang data ---
function shrinkPhoto(file, maxSide) {

    return new Promise((resolve, reject) => {

        const url = URL.createObjectURL(file);

        const img = new Image();

        img.onload = () => {

            const scale = Math.min(1, maxSide / Math.max(img.width, img.height));

            const canvas = document.createElement("canvas");

            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));

            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

            const dataUrl = canvas.toDataURL("image/jpeg", 0.8);

            URL.revokeObjectURL(url);

            resolve({ dataUrl, base64: dataUrl.split(",")[1] });

        };

        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Couldn't read this picture."));
        };

        img.src = url;

    });

}

const SCAN_PROMPT =
    "You are a nutrition estimator for a fitness app used in the Philippines. " +
    "Look at the photo of food and estimate the TOTAL calories (kcal) and protein (grams) " +
    "for everything visible on the plate/serving as shown. Recognize Filipino dishes " +
    "(adobo, sinigang, tinola, kanin/rice, longganisa, tapsilog, etc.). " +
    "Reply ONLY as JSON: {\"is_food\":true|false,\"name\":\"short name in Filipino or English, max 30 chars\"," +
    "\"kcal\":number,\"protein\":number,\"confidence\":\"low\"|\"medium\"|\"high\"," +
    "\"items\":[{\"name\":string,\"portion\":string,\"kcal\":number,\"protein\":number}]," +
    "\"note\":\"one short sentence in Taglish about assumptions\"}. " +
    "If the photo has no food, set is_food=false and zeros.";

async function geminiRequest(key, model, base64) {

    const res = await fetch(GEMINI_BASE + "models/" + encodeURIComponent(model) + ":generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
            contents: [{
                parts: [
                    { inline_data: { mime_type: "image/jpeg", data: base64 } },
                    { text: SCAN_PROMPT }
                ]
            }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
        })
    });

    if (!res.ok) throw await geminiError(res);

    return res.json();

}

function parseScanResult(data) {

    const cand = data && data.candidates && data.candidates[0];

    const text = cand && cand.content && cand.content.parts
        ? cand.content.parts.map(p => p.text || "").join("")
        : "";

    if (!text) {
        const e = new Error("blocked");
        e.code = "blocked";
        throw e;
    }

    let obj = null;

    try {
        obj = JSON.parse(text);
    } catch (e) {
        const m = text.match(/\{[\s\S]*\}/);
        try { obj = m ? JSON.parse(m[0]) : null; } catch (e2) { obj = null; }
    }

    if (!obj || typeof obj !== "object") {
        const e = new Error("parse");
        e.code = "parse";
        throw e;
    }

    return obj;

}

function rankModels(names) {

    const cands = names
        .filter(n => /^gemini-[\d.]+-flash/.test(n))
        .filter(n => !/image|live|tts|audio|native|embed|robotics|computer|thinking|vision-exp/.test(n));

    const score = n => {

        const v = parseFloat((n.match(/^gemini-([\d.]+)-flash/) || [])[1]) || 0;

        return v * 100 - (/lite/.test(n) ? 30 : 0) - (/preview|exp/.test(n) ? 5 : 0);

    };

    return cands.sort((a, b) => score(b) - score(a));

}

const wait = ms => new Promise(r => setTimeout(r, ms));

async function runFoodScan(base64) {

    const key = getGeminiKey();

    const manual = lsGet(GEMINI_MODEL_STORE).trim();

    const first = await geminiModel(key, false);

    const queue = [first];

    let lastErr = null;

    for (let i = 0; i < queue.length && i < 5; i++) {

        const model = queue[i];

        for (let attempt = 0; attempt < 2; attempt++) {

            try {

                const data = await geminiRequest(key, model, base64);

                if (model !== first && !manual) lsSet(GEMINI_MODEL_PICK, model);

                return parseScanResult(data);

            } catch (e) {

                lastErr = e;

                const busy = [500, 502, 503, 504].includes(e.status);

                if (e.fatal) throw e;

                if (busy && attempt === 0) {
                    await wait(1500);
                    continue;
                }

                break;

            }

        }

        // busy o 404 -> humanap ng ibang model
        if (i === 0 && !manual) {

            try {

                const ranked = rankModels(await geminiListModels(key));

                ranked.forEach(m => { if (!queue.includes(m)) queue.push(m); });

            } catch (e) {
                if (e && e.fatal) throw e;
            }

        }

        if (manual) break;

    }

    throw lastErr || new Error("scan failed");

}

// --- sheet para ilagay ang API key ---
function openGeminiKeySheet(afterSave) {

    openSheet({
        title: "AI Food Scan — Setup",
        submitLabel: "Save key",
        fields: [{
            key: "key",
            label: "Gemini API key",
            type: "text",
            placeholder: "AIza...",
            value: getGeminiKey()
        }],
        note: "FREE, no card. 1) Open aistudio.google.com 2) Sign in with Google 3) 'Get API key' → Create 4) Copy and paste it here. " +
            "It’s saved only on your phone, not in backups or GitHub. " +
            "Note: on the free tier, Google may use your pictures to improve its products.",
        onSubmit(values) {

            const k = String(values.key || "").trim();

            if (k.length < 20 || /\s/.test(k)) {

                showToast("That key looks wrong");

                return false;
            }

            lsSet(GEMINI_KEY_STORE, k);

            lsSet(GEMINI_MODEL_PICK, "");

            showToast("Key saved ✓");

            if (afterSave) setTimeout(afterSave, 50);

        }
    });

}

function openScanSheet() {

    if (!getGeminiKey()) {

        openGeminiKeySheet(openScanSheet);

        return;
    }

    scanStyles();

    closeSheet();

    const back = makeEl("div", "li-backdrop open");
    const box = makeEl("div", "li-panel");

    back.appendChild(box);

    const head = makeEl("div", "li-head");

    head.appendChild(makeEl("h2", "", "📷 Food Scan"));

    const x = makeEl("button", "li-close", "✕");

    x.type = "button";

    x.addEventListener("click", closeSheet);

    head.appendChild(x);

    box.appendChild(head);

    const body = makeEl("div", "sheet-form");

    box.appendChild(body);

    back.addEventListener("click", e => {
        if (e.target === back) closeSheet();
    });

    document.body.appendChild(back);

    activeSheet = back;

    const file = makeEl("input");

    file.type = "file";
    file.accept = "image/*";
    file.style.display = "none";

    body.appendChild(file);

    function showPicker(msg) {

        Array.from(body.children).forEach(c => { if (c !== file) c.remove(); });

        if (msg) body.appendChild(makeEl("p", "scan-err", msg));

        body.appendChild(makeEl(
            "p", "li-note",
            "Take or choose a food picture. AI will estimate calories and protein — " +
            "you can edit before saving."
        ));

        const pick = makeEl("button", "primary-btn", "📷 Take / Choose Picture");

        pick.type = "button";

        pick.addEventListener("click", () => file.click());

        body.appendChild(pick);

        const keyBtn = makeEl("button", "ghost-btn", "🔑 Change API key");

        keyBtn.type = "button";

        keyBtn.style.marginTop = "8px";

        keyBtn.addEventListener("click", () => openGeminiKeySheet(openScanSheet));

        body.appendChild(keyBtn);

    }

    file.addEventListener("change", async () => {

        const f = file.files && file.files[0];

        file.value = "";

        if (!f) return;

        Array.from(body.children).forEach(c => { if (c !== file) c.remove(); });

        let shot;

        try {
            shot = await shrinkPhoto(f, 1024);
        } catch (e) {
            showPicker(e.message);
            return;
        }

        const preview = makeEl("img", "scan-preview");

        preview.src = shot.dataUrl;

        preview.alt = "Food picture";

        body.appendChild(preview);

        const status = makeEl("div", "scan-status");

        status.appendChild(makeEl("span", "scan-spin"));

        status.appendChild(makeEl("span", "", "AI is checking the food…"));

        body.appendChild(status);

        let r;

        try {

            r = await runFoodScan(shot.base64);

        } catch (e) {

            if (activeSheet !== back) return;

            showPicker(friendlyScanError(e));

            return;
        }

        if (activeSheet !== back) return;

        if (r.is_food === false) {

            showPicker("No food found in the picture. Try again.");

            return;
        }

        status.remove();

        const items = Array.isArray(r.items) ? r.items : [];

        const num = v => Math.max(0, Math.round((Number(v) || 0) * 10) / 10);

        let totalK = num(r.kcal);
        let totalP = num(r.protein);

        if (!totalK && items.length) totalK = Math.round(items.reduce((s, i) => s + num(i.kcal), 0));
        if (!totalP && items.length) totalP = num(items.reduce((s, i) => s + num(i.protein), 0));

        if (items.length) {

            const br = makeEl("div", "scan-break");

            items.slice(0, 8).forEach(it => {

                const line = makeEl("div");

                const b = makeEl("b", "", String(it.name || "?").slice(0, 40));

                line.appendChild(b);

                line.appendChild(document.createTextNode(
                    (it.portion ? " (" + String(it.portion).slice(0, 30) + ")" : "") +
                    " — " + fmtNum(it.kcal) + " kcal, " + num(it.protein) + " g protein"
                ));

                br.appendChild(line);

            });

            body.appendChild(br);

        }

        const conf = { low: "mababa", medium: "katamtaman", high: "mataas" }[r.confidence] || "katamtaman";

        body.appendChild(makeEl(
            "p", "li-note",
            "This is only an estimate (confidence: " + conf + "). " + String(r.note || "").slice(0, 160) +
            " Fix the numbers if wrong."
        ));

        const mk = (label, val, type, max) => {

            const w = makeEl("div", "sheet-field");

            w.appendChild(makeEl("label", "sheet-label", label));

            const inp = makeEl("input", "field");

            inp.type = type;

            if (type === "number") { inp.inputMode = "decimal"; inp.step = "any"; }

            if (max) inp.maxLength = max;

            inp.value = val;

            w.appendChild(inp);

            return { w, inp };

        };

        const fName = mk("Name", String(r.name || "Food").slice(0, 30), "text", 30);
        const fQty = mk("Ilan / servings", 1, "number");
        const fK = mk("Calories (kcal)", Math.round(totalK), "number");
        const fP = mk("Protein (g)", totalP, "number");

        body.appendChild(fName.w);

        const row = makeEl("div", "scan-row2");

        row.appendChild(fK.w);
        row.appendChild(fP.w);

        body.appendChild(row);

        body.appendChild(fQty.w);

        body.appendChild(makeEl(
            "p", "li-note",
            "Calories and protein above are for the WHOLE picture. If it shows 1 serving, enter 1 as the quantity."
        ));

        const actions = makeEl("div", "entry-actions");

        const add = makeEl("button", "primary-btn", "Add to List");

        add.type = "button";

        add.addEventListener("click", () => {

            const name = fName.inp.value.trim().slice(0, 30);
            const kcal = Number(fK.inp.value);
            const protein = Number(fP.inp.value) || 0;
            const qty = Number(fQty.inp.value) || 1;

            if (!name || !(kcal >= 0) || fK.inp.value === "" || kcal > 10000 || protein < 0 || protein > 1000 || !(qty > 0) || qty > 50) {

                showToast("Check the name and numbers");

                return;
            }

            const list = (fitness.meals[calDay] = mealsOf(calDay));

            list.push({
                id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
                name,
                qty: Math.round(qty * 100) / 100,
                kcal: Math.round(kcal * qty),
                protein: Math.round(protein * qty * 10) / 10
            });

            fitSave();

            renderFitness();

            closeSheet();

            showToast("Naidagdag ✓");

        });

        const again = makeEl("button", "ghost-btn", "Ulitin");

        again.type = "button";

        again.addEventListener("click", () => showPicker());

        actions.appendChild(add);

        actions.appendChild(again);

        body.appendChild(actions);

    });

    showPicker();

}

cEl("scanFood").addEventListener("click", openScanSheet);

// ========== WORKOUT ==========

const wkPanel = fitPanel("workout", `
    <section class="work-stats">
        <div class="section-heading">
            <div>
                <p class="eyebrow">BODY</p>
                <h2>Workout</h2>
            </div>
            <button type="button" class="chip-btn" data-el="addEx">＋ Ehersisyo</button>
        </div>

        <div class="stats-card">
            ${dayNavHTML()}

            <div class="stats-top">
                <div>
                    <small>TODAY</small>
                    <h3 data-el="count">0 ehersisyo</h3>
                    <p data-el="sub"></p>
                </div>
                <div class="stats-icon">🏋️</div>
            </div>

            <div class="weekly-chart" data-el="chart"></div>

            <div class="stats-bottom">
                <span>This week</span>
                <strong data-el="week">0 / 7 days</strong>
            </div>
        </div>
    </section>

    <section class="stats-section">
        <div class="section-heading">
            <div>
                <p class="eyebrow">LOG</p>
                <h2>Exercises</h2>
            </div>
        </div>

        <div class="stats-card" data-el="list"></div>

        <p class="eyebrow fit-eyebrow">QUICK ADD</p>

        <div class="job-bar" data-el="common"></div>

        <p class="rec-note">
            Enter sets, reps and weight (kg). For bodyweight
            (e.g. push-ups), leave weight at 0. Tap an entry
            to edit. 🔥 PR means a new personal best.
        </p>
    </section>
`);

const kEl = name => wkPanel.querySelector(`[data-el="${name}"]`);

let wkDay = today;

function exerciseHistory(name, beforeKey) {

    const target = name.trim().toLowerCase();

    const found = [];

    Object.keys(fitness.workouts).forEach(key => {

        if (key >= beforeKey) return;

        workoutsOf(key).forEach(w => {

            if (String(w.name).trim().toLowerCase() === target) {
                found.push({ key, w });
            }

        });

    });

    return found.sort((a, b) => a.key < b.key ? -1 : 1);

}

function renderWorkout() {

    kEl("dayLabel").textContent = fmtDayLabel(wkDay);

    kEl("next").disabled = wkDay >= today;

    const totals = workoutTotals(wkDay);

    kEl("count").textContent =
        `${totals.count} ${totals.count === 1 ? "ehersisyo" : "ehersisyo"}`;

    kEl("sub").textContent = totals.count
        ? `${totals.sets} sets · ${totals.reps} reps` +
          (totals.volume > 0 ? ` · volume ${fmtNum(totals.volume)} kg` : "")
        : "Nothing logged yet";

    // Linggo ng napiling araw
    const dates = getSunSatDates(parseDate(wkDay));

    const setsPerDay = dates.map(d => workoutTotals(getLocalDate(d)).sets);

    const maxSets = Math.max(...setsPerDay, 1);

    renderBars(
        kEl("chart"),
        dates.map((d, i) => ({
            dateKey: getLocalDate(d),
            date: d,
            name: d.toLocaleDateString("en-US", { weekday: "short" }),
            pct: setsPerDay[i] > 0
                ? Math.max(15, Math.round((setsPerDay[i] / maxSets) * 100))
                : 0
        })),
        wkDay,
        key => {

            wkDay = key;

            renderWorkout();

        }
    );

    kEl("week").textContent =
        `${setsPerDay.filter(n => n > 0).length} / 7 days`;

    // Listahan
    const list = kEl("list");

    list.innerHTML = "";

    const items = workoutsOf(wkDay);

    if (items.length === 0) {

        list.appendChild(makeEl("p", "work-detail", "No exercise logged for this day."));

    }

    items.forEach(w => {

        const row = makeEl("div", "fit-row");

        const left = makeEl("div");

        const nameLine = makeEl("div", "fit-name", w.name);

        const history = exerciseHistory(w.name, wkDay);

        const kg = Number(w.kg) || 0;

        const reps = Number(w.reps) || 0;

        if (history.length) {

            const bestKg = Math.max(...history.map(h => Number(h.w.kg) || 0));

            const bestReps = Math.max(...history.map(h => Number(h.w.reps) || 0));

            if ((kg > 0 && kg > bestKg) || (kg === 0 && bestKg === 0 && reps > bestReps)) {

                nameLine.appendChild(makeEl("span", "debt-tag", "🔥 PR"));

            }

        }

        left.appendChild(nameLine);

        let sub = `${w.sets} × ${w.reps}` + (kg > 0 ? ` × ${fmtKg(kg)} kg` : " (bodyweight)");

        if (history.length) {

            const last = history[history.length - 1].w;

            sub += ` · huli: ${last.sets}×${last.reps}` +
                (Number(last.kg) > 0 ? `×${fmtKg(last.kg)}kg` : "");

        }

        left.appendChild(makeEl("div", "fit-sub", sub));

        row.appendChild(left);

        const vol = (Number(w.sets) || 0) * reps * kg;

        row.appendChild(makeEl("div", "fit-val", vol > 0 ? fmtNum(vol) + " kg" : ""));

        row.addEventListener("click", () => openExerciseSheet(w));

        list.appendChild(row);

    });

    // Mabilis na idagdag
    const common = kEl("common");

    common.innerHTML = "";

    const names = COMMON_EXERCISES.slice();

    Object.keys(fitness.workouts).forEach(key => {

        workoutsOf(key).forEach(w => {

            if (!names.some(n => n.toLowerCase() === String(w.name).toLowerCase())) {
                names.push(w.name);
            }

        });

    });

    names.forEach(name => {

        const chip = makeEl("button", "job-chip", name);

        chip.type = "button";

        chip.addEventListener("click", () => openExerciseSheet(null, name));

        common.appendChild(chip);

    });

}

function openExerciseSheet(existing, presetName) {

    const w = existing || null;

    const history = w || !presetName
        ? []
        : exerciseHistory(presetName, "9999-99-99");

    const last = history.length ? history[history.length - 1].w : null;

    openSheet({
        title: w ? "Edit Exercise" : "New Exercise",
        submitLabel: "Save",
        fields: [
            {
                key: "name",
                label: "Ehersisyo",
                type: "text",
                value: w ? w.name : (presetName || ""),
                placeholder: "Hal. Bench press",
                maxLength: 40
            },
            {
                key: "sets",
                label: "Sets",
                type: "number",
                value: w ? w.sets : (last ? last.sets : 3),
                placeholder: "3"
            },
            {
                key: "reps",
                label: "Reps bawat set",
                type: "number",
                value: w ? w.reps : (last ? last.reps : 10),
                placeholder: "10"
            },
            {
                key: "kg",
                label: "Weight (kg, 0 for bodyweight)",
                type: "number",
                value: w ? w.kg : (last ? last.kg : 0),
                placeholder: "0"
            }
        ],
        note: last
            ? `Huling beses: ${last.sets}×${last.reps}` +
              (Number(last.kg) > 0 ? `×${fmtKg(last.kg)}kg` : " bodyweight")
            : "To grow, try adding weight or reps little by little.",
        onSubmit(values) {

            const name = values.name.trim();

            const sets = Math.round(Number(values.sets));

            const reps = Math.round(Number(values.reps));

            let kg = Number(values.kg);

            if (!Number.isFinite(kg) || kg < 0) kg = 0;

            kg = Math.round(kg * 10) / 10;

            if (!name) {

                showToast("Enter an exercise");

                return false;
            }

            if (!(sets > 0) || sets > 50 || !(reps > 0) || reps > 1000) {

                showToast("Enter sets and reps");

                return false;
            }

            const list = (fitness.workouts[wkDay] = workoutsOf(wkDay));

            if (w) {

                w.name = name;
                w.sets = sets;
                w.reps = reps;
                w.kg = kg;

            } else {

                list.push({
                    id: "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
                    name,
                    sets,
                    reps,
                    kg
                });

            }

            fitSave();

            renderFitness();

            showToast("Saved ✓");

        },
        onDelete: w
            ? () => {

                if (!confirm(`Delete \"${w.name}\"?`)) return false;

                fitness.workouts[wkDay] = workoutsOf(wkDay).filter(x => x.id !== w.id);

                if (fitness.workouts[wkDay].length === 0) delete fitness.workouts[wkDay];

                fitSave();

                renderFitness();

                showToast("Deleted");

            }
            : null
    });

}

kEl("prev").addEventListener("click", () => {

    wkDay = shiftDay(wkDay, -1);

    renderWorkout();

});

kEl("next").addEventListener("click", () => {

    if (wkDay >= today) return;

    wkDay = shiftDay(wkDay, 1);

    renderWorkout();

});

kEl("addEx").addEventListener("click", () => openExerciseSheet(null));

// ========== TIMBANG ==========

const wtPanel = fitPanel("weight", `
    <section class="work-stats money-stats">
        <div class="section-heading">
            <div>
                <p class="eyebrow">BODY</p>
                <h2>Weight</h2>
            </div>
            <button type="button" class="chip-btn" data-el="addW">＋ Weight</button>
        </div>

        <div class="stats-card">
            <div class="stats-top">
                <div>
                    <small>LATEST WEIGHT</small>
                    <h3 data-el="now">— kg</h3>
                    <p data-el="sub"></p>
                </div>
                <div class="stats-icon">⚖️</div>
            </div>

            <div class="weekly-chart" data-el="chart"></div>

            <div class="stats-bottom">
                <span data-el="goalLabel">Target</span>
                <strong data-el="goalVal">—</strong>
            </div>

            <button type="button" class="chip-btn fit-goal-btn" data-el="goal">🎯 Edit target</button>
        </div>
    </section>

    <section class="stats-section">
        <div class="section-heading">
            <div>
                <p class="eyebrow">KASAYSAYAN</p>
                <h2>Weight log</h2>
            </div>
        </div>

        <div class="stats-card" data-el="list"></div>

        <p class="rec-note">
            Weigh yourself at the same time (e.g. morning, before eating)
            for a fair comparison. Tap an entry to delete it.
        </p>
    </section>
`);

const wtEl = name => wtPanel.querySelector(`[data-el="${name}"]`);

function renderWeight() {

    const keys = Object.keys(fitness.weights)
        .filter(k => isDateKey(k) && Number(fitness.weights[k]) > 0)
        .sort();

    const latestKey = keys.length ? keys[keys.length - 1] : null;

    const goal = Number(fitness.goal.weight) || 0;

    if (!latestKey) {

        wtEl("now").textContent = "— kg";

        wtEl("sub").textContent = "Nothing logged yet";

    } else {

        const now = Number(fitness.weights[latestKey]);

        wtEl("now").textContent = fmtKg(now) + " kg";

        const first = Number(fitness.weights[keys[0]]);

        const change = Math.round((now - first) * 10) / 10;

        wtEl("sub").textContent = keys.length > 1
            ? `Mula ${fmtDayLabel(keys[0])}: ${change > 0 ? "+" : ""}${fmtKg(change)} kg`
            : fmtDayLabel(latestKey);

    }

    if (goal > 0) {

        wtEl("goalLabel").textContent = "Target " + fmtKg(goal) + " kg";

        if (latestKey) {

            const diff = Math.round((goal - Number(fitness.weights[latestKey])) * 10) / 10;

            wtEl("goalVal").textContent = diff > 0
                ? `${fmtKg(diff)} kg to go`
                : diff < 0 ? `over by ${fmtKg(-diff)} kg` : "reached! 🎉";

        } else {

            wtEl("goalVal").textContent = "—";

        }

    } else {

        wtEl("goalLabel").textContent = "Target";

        wtEl("goalVal").textContent = "none yet";

    }

    // Chart: huling 7 na timbang
    const recent = keys.slice(-7);

    const values = recent.map(k => Number(fitness.weights[k]));

    const min = Math.min(...values);

    const max = Math.max(...values);

    renderBars(
        wtEl("chart"),
        recent.map((k, i) => ({
            dateKey: k,
            date: parseDate(k),
            name: parseDate(k).toLocaleDateString("en-US", { month: "numeric", day: "numeric" }),
            pct: max === min ? 60 : 20 + Math.round(((values[i] - min) / (max - min)) * 80)
        })),
        latestKey,
        () => {}
    );

    // Listahan
    const list = wtEl("list");

    list.innerHTML = "";

    if (keys.length === 0) {

        list.appendChild(makeEl("p", "work-detail", "No weight logged yet."));

    }

    keys.slice().reverse().slice(0, 15).forEach(k => {

        const row = makeEl("div", "fit-row");

        row.appendChild(makeEl("div", "fit-name", fmtDayLabel(k)));

        row.appendChild(makeEl("div", "fit-val", fmtKg(fitness.weights[k]) + " kg"));

        row.addEventListener("click", () => {

            if (!confirm("Delete this weight entry?")) return;

            delete fitness.weights[k];

            fitSave();

            renderFitness();

            showToast("Deleted");

        });

        list.appendChild(row);

    });

}

function openWeightSheet() {

    const latest = latestWeightKey();

    openSheet({
        title: "Body Weight",
        submitLabel: "Save",
        fields: [
            {
                key: "kg",
                label: "Weight (kg)",
                type: "number",
                value: latest ? fitness.weights[latest] : "",
                placeholder: "Hal. 55.5"
            },
            {
                key: "date",
                label: "Date",
                type: "date",
                value: today
            }
        ],
        note: "One entry per day. An existing entry on that " +
            "date will be replaced.",
        onSubmit(values) {

            const kg = Math.round(Number(values.kg) * 10) / 10;

            if (!(kg > 20) || kg > 400) {

                showToast("Enter your weight in kg");

                return false;
            }

            if (!isDateKey(values.date) || values.date > today) {

                showToast("Invalid date");

                return false;
            }

            fitness.weights[values.date] = kg;

            fitSave();

            renderFitness();

            showToast("Saved ✓");

        }
    });

}

wtEl("addW").addEventListener("click", openWeightSheet);

wtEl("goal").addEventListener("click", openFitGoalSheet);


// ========== TUBIG ==========

const wtrPanel = fitPanel("water", `
    <section class="work-stats money-stats">
        <div class="section-heading">
            <div>
                <p class="eyebrow">BODY</p>
                <h2>Water</h2>
            </div>
            <button type="button" class="chip-btn" data-el="goal">🎯 Target</button>
        </div>

        <div class="stats-card">
            ${dayNavHTML()}

            <div class="stats-top">
                <div>
                    <small>DRANK</small>
                    <h3 data-el="ml">0 ml</h3>
                    <p data-el="sub"></p>
                </div>
                <div class="stats-icon">💧</div>
            </div>

            <div class="cat-track"><div class="cat-fill protein" data-el="fill"></div></div>
        </div>
    </section>

    <section class="stats-section">
        <div class="section-heading">
            <div>
                <p class="eyebrow">QUICK ADD</p>
                <h2>Drink up!</h2>
            </div>
        </div>

        <div class="job-bar" data-el="quick"></div>

        <p class="rec-note">
            1 glass = 250 ml, 1 bottle = 500 ml. If your container is a
            different size, use "Other" and enter the ml.
            Tap ↩ Undo if you made a mistake.
        </p>
    </section>

    <section class="work-stats money-stats">
        <div class="section-heading">
            <div>
                <p class="eyebrow">7 DAYS</p>
                <h2>Water chart</h2>
            </div>
        </div>

        <div class="stats-card">
            <div class="weekly-chart" data-el="chart"></div>
            <p class="work-detail" data-el="avg"></p>
        </div>
    </section>
`);

const tbEl = name => wtrPanel.querySelector(`[data-el="${name}"]`);

let wtrDay = today;

function waterOf(key) {

    return Number(fitness.water[key]) || 0;

}

function addWater(delta) {

    const next = Math.max(0, waterOf(wtrDay) + delta);

    if (next > 20000) {

        showToast("That's too much 😅");

        return false;
    }

    if (next === 0) delete fitness.water[wtrDay];
    else fitness.water[wtrDay] = next;

    fitSave();

    renderFitness();

    return true;

}

function renderWater() {

    tbEl("dayLabel").textContent = fmtDayLabel(wtrDay);

    tbEl("next").disabled = wtrDay >= today;

    const ml = waterOf(wtrDay);

    const goal = Number(fitness.goal.water) || 0;

    tbEl("ml").textContent = fmtNum(ml) + " ml";

    if (goal > 0) {

        const diff = goal - ml;

        tbEl("sub").textContent = diff > 0
            ? `Target ${fmtNum(goal)} · ${fmtNum(diff)} ml to go`
            : "Target reached! 🎉";

    } else {

        tbEl("sub").textContent = "Tap 🎯 Target to set a target";

    }

    tbEl("fill").style.width =
        (goal > 0 ? Math.min(100, Math.round((ml / goal) * 100)) : 0) + "%";

    const quick = tbEl("quick");

    quick.innerHTML = "";

    [
        ["🥛 +1 glass (250)", 250],
        ["🍶 +1 bottle (500)", 500],
        ["💧 +1 liter", 1000]
    ].forEach(([label, amount]) => {

        const chip = makeEl("button", "job-chip", label);

        chip.type = "button";

        chip.addEventListener("click", () => addWater(amount));

        quick.appendChild(chip);

    });

    const other = makeEl("button", "job-chip", "＋ Other");

    other.type = "button";

    other.addEventListener("click", () => {

        openSheet({
            title: "Add Water",
            submitLabel: "Add",
            fields: [
                {
                    key: "ml",
                    label: "Ilang ml?",
                    type: "number",
                    placeholder: "Hal. 350"
                }
            ],
            onSubmit(values) {

                const n = Math.round(Number(values.ml));

                if (!(n > 0) || n > 5000) {

                    showToast("Enter ml (1–5000)");

                    return false;
                }

                return addWater(n) ? undefined : false;

            }
        });

    });

    quick.appendChild(other);

    const undo = makeEl("button", "job-chip", "↩ Undo (250)");

    undo.type = "button";

    undo.addEventListener("click", () => {

        if (waterOf(wtrDay) <= 0) {

            showToast("Nothing left to subtract");

            return;
        }

        addWater(-250);

    });

    quick.appendChild(undo);

    // 7 araw
    const dates = [];

    for (let i = 6; i >= 0; i--) {

        dates.push(parseDate(shiftDay(today, -i)));

    }

    const vals = dates.map(d => waterOf(getLocalDate(d)));

    const maxV = Math.max(goal, ...vals, 1);

    renderBars(
        tbEl("chart"),
        dates.map((d, i) => ({
            dateKey: getLocalDate(d),
            date: d,
            name: d.toLocaleDateString("en-US", { weekday: "short" }),
            pct: vals[i] > 0 ? Math.max(8, Math.round((vals[i] / maxV) * 100)) : 0
        })),
        wtrDay,
        key => {

            wtrDay = key;

            renderWater();

        }
    );

    const logged = vals.filter(v => v > 0);

    tbEl("avg").textContent = logged.length
        ? `Average: ${fmtNum(logged.reduce((a, b) => a + b, 0) / logged.length)} ml/day ` +
          `(${logged.length} days logged)`
        : "";

}

tbEl("prev").addEventListener("click", () => {

    wtrDay = shiftDay(wtrDay, -1);

    renderWater();

});

tbEl("next").addEventListener("click", () => {

    if (wtrDay >= today) return;

    wtrDay = shiftDay(wtrDay, 1);

    renderWater();

});

tbEl("goal").addEventListener("click", openFitGoalSheet);

function renderFitness() {

    renderCalories();

    renderWorkout();

    renderWeight();

    renderWater();

}

renderFitness();


// ========================================
// MY ATTENDANCE (work in Jerusalem)
// Percent ng category = dumalo / naka-schedule.
// Total = average ng mga percent ng category.
// ========================================

const ATT_WEEKDAYS = [
    "Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday"
];

let attendance = readJSON("lockedInAttendance", {});

if (!attendance || typeof attendance !== "object" || Array.isArray(attendance)) {
    attendance = {};
}

attendance.categories = (
    Array.isArray(attendance.categories) ? attendance.categories : []
)
    .filter(c => c && typeof c.id === "string" && typeof c.name === "string")
    .map(c => ({
        id: c.id,
        name: c.name,
        // Itinatago mula sa buwang ito pataas. Nananatili ang mga nakaraang buwan.
        hideFrom: /^\d{4}-\d{2}$/.test(c.hideFrom || "") ? c.hideFrom : ""
    }));

if (
    !attendance.records ||
    typeof attendance.records !== "object" ||
    Array.isArray(attendance.records)
) {
    attendance.records = {};
}

Object.keys(attendance.records).forEach(catId => {

    const rec = attendance.records[catId];

    if (
        !attendance.categories.some(c => c.id === catId) ||
        !rec ||
        typeof rec !== "object" ||
        Array.isArray(rec)
    ) {

        delete attendance.records[catId];

        return;
    }

    Object.keys(rec).forEach(key => {

        if (isDateKey(key)) rec[key] = rec[key] === true;

        else delete rec[key];

    });

});

// Mga category na kasali sa buwang iyon (yung may hideFrom ay nawawala mula sa buwang iyon pataas)
function attCats(monthKey) {

    return attendance.categories.filter(c => !c.hideFrom || monthKey < c.hideFrom);

}

function saveAttendance() {

    localStorage.setItem("lockedInAttendance", JSON.stringify(attendance));

}

function pctText(percent) {

    if (percent === null) return "—";

    return (Math.round(percent * 100) / 100) + "%";

}

function attEntries(catId, monthKey) {

    const rec = attendance.records[catId] || {};

    return Object.keys(rec)
        .filter(key => key.startsWith(monthKey))
        .sort()
        .map(key => ({ key, yes: rec[key] === true }));

}

function attStats(catId, monthKey) {

    const entries = attEntries(catId, monthKey);

    const attended = entries.filter(e => e.yes).length;

    return {
        entries,
        scheduled: entries.length,
        attended,
        percent: entries.length > 0 ? (attended / entries.length) * 100 : null
    };

}

function attTotal(monthKey) {

    let sum = 0;
    let counted = 0;
    let scheduled = 0;
    let attended = 0;

    attCats(monthKey).forEach(cat => {

        const s = attStats(cat.id, monthKey);

        if (s.percent === null) return;

        counted++;

        sum += s.percent;

        scheduled += s.scheduled;

        attended += s.attended;

    });

    return {
        percent: counted > 0 ? sum / counted : null,
        counted,
        scheduled,
        attended
    };

}

// state: "none" | "sched" | "yes"
function setAttendance(catId, dateKey, state) {

    if (!attendance.records[catId]) attendance.records[catId] = {};

    const rec = attendance.records[catId];

    if (state === "none") delete rec[dateKey];

    else rec[dateKey] = state === "yes";

    if (Object.keys(rec).length === 0) delete attendance.records[catId];

    saveAttendance();

}

function attTemplate() {

    return `
        <section class="work-stats money-stats">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">WORK IN.</p>
                    <h2>My Attendance</h2>
                </div>
            </div>

            <div class="stats-card">
                <div class="calendar-header">
                    <button type="button" data-el="prevMonth">‹</button>
                    <h3 data-el="monthLabel">Month Year</h3>
                    <button type="button" data-el="nextMonth">›</button>
                </div>

                <div class="stats-top">
                    <div>
                        <small>TOTAL THIS MONTH</small>
                        <h3 data-el="total">—</h3>
                        <p data-el="totalSub"></p>
                    </div>
                    <div class="stats-icon">✓</div>
                </div>
            </div>
        </section>

        <section class="calendar-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">CALENDAR</p>
                    <h2>Pick a day</h2>
                </div>
            </div>

            <div class="calendar-card">
                <div class="calendar-grid" data-el="grid"></div>

                <div class="calendar-legend">
                    <span><i class="legend-complete"></i> All attended</span>
                    <span><i class="legend-partial"></i> Partial</span>
                    <span><i class="legend-sched"></i> Scheduled</span>
                    <span><i class="legend-empty"></i> None</span>
                </div>

                <p class="rec-note">
                    Tap a day to set the schedule and attendance
                    for each category.
                </p>
            </div>
        </section>

        <section class="stats-section">
            <div class="section-heading">
                <div>
                    <p class="eyebrow">GATHERINGS</p>
                    <h2>Categories</h2>
                </div>
                <button type="button" class="chip-btn" data-el="addCat">＋ Category</button>
            </div>

            <div data-el="list"></div>

            <p class="rec-note">
                Tap a date to check or uncheck attendance.
                To remove a date, tap the day on the calendar
                and choose "None".
            </p>
        </section>
    `;

}

const attPanel = makeEl("div", "panel");

attPanel.dataset.panel = "attendance";

attPanel.innerHTML = attTemplate();

panelsHost.appendChild(attPanel);

const aEl = name => attPanel.querySelector(`[data-el="${name}"]`);

let attMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);


// ---------- Calendar ----------

function renderAttendanceCalendar() {

    const grid = aEl("grid");

    grid.innerHTML = "";

    const year = attMonth.getFullYear();
    const month = attMonth.getMonth();

    ["S", "M", "T", "W", "T", "F", "S"].forEach(letter => {

        grid.appendChild(makeEl("div", "calendar-day weekday", letter));

    });

    const firstDay = new Date(year, month, 1).getDay();

    const totalDays = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {

        grid.appendChild(makeEl("div", "calendar-day empty"));

    }

    for (let day = 1; day <= totalDays; day++) {

        const dateKey = getLocalDate(new Date(year, month, day));

        const cell = makeEl("button", "calendar-day", String(day));

        cell.type = "button";

        let scheduled = 0;
        let attended = 0;

        attCats(dateKey.slice(0, 7)).forEach(cat => {

            const rec = attendance.records[cat.id];

            if (rec && dateKey in rec) {

                scheduled++;

                if (rec[dateKey]) attended++;

            }

        });

        if (dateKey === today) cell.classList.add("today");

        if (scheduled > 0) {

            if (attended === scheduled) cell.classList.add("complete");

            else if (attended === 0 && dateKey >= today) cell.classList.add("sched");

            else cell.classList.add("partial");

        }

        cell.addEventListener("click", () => openAttendanceDay(dateKey));

        grid.appendChild(cell);

    }

}


// ---------- Category cards ----------

function renderAttendanceCards(monthKey) {

    const box = aEl("list");

    box.innerHTML = "";

    if (attendance.categories.length === 0) {

        box.innerHTML = `
            <div class="empty-state">
                <span>✦</span>
                <p>No categories yet.</p>
                <small>Tap ＋ Category to start.</small>
            </div>
        `;

        return;
    }

    const shown = attCats(monthKey);

    if (shown.length === 0) {

        box.innerHTML = `
            <div class="empty-state">
                <span>✦</span>
                <p>No categories this month.</p>
                <small>Tap ＋ Category to add one.</small>
            </div>
        `;

        return;
    }

    shown.forEach(cat => {

        const s = attStats(cat.id, monthKey);

        const card = makeEl("div", "stats-card att-card");

        const head = makeEl("div", "cat-head");

        head.appendChild(makeEl("span", "cat-name", cat.name));

        head.appendChild(makeEl(
            "span",
            "cat-amt",
            s.scheduled > 0
                ? `${s.attended}/${s.scheduled} · ${pctText(s.percent)}`
                : "—"
        ));

        card.appendChild(head);

        const track = makeEl("div", "cat-track");

        const fill = makeEl("div", "cat-fill");

        fill.style.width = (s.percent === null ? 0 : s.percent) + "%";

        track.appendChild(fill);

        card.appendChild(track);

        const dates = makeEl("div", "chip-row att-dates");

        s.entries.forEach(entry => {

            const chip = makeEl(
                "button",
                "chip" + (entry.yes ? " att-yes" : entry.key > today ? " att-future" : ""),
                (entry.yes ? "✓ " : "") + shortDate(parseDate(entry.key))
            );

            chip.type = "button";

            chip.addEventListener("click", () => {

                if (entry.key > today) {

                    showToast("This date hasn't arrived yet");

                    return;
                }

                setAttendance(cat.id, entry.key, entry.yes ? "sched" : "yes");

                renderAttendance();

            });

            dates.appendChild(chip);

        });

        const addChip = makeEl("button", "chip att-add", "＋ Date");

        addChip.type = "button";

        addChip.addEventListener("click", () => openAttendanceDateSheet(cat));

        dates.appendChild(addChip);

        const editChip = makeEl("button", "chip att-add", "✎ Edit");

        editChip.type = "button";

        editChip.addEventListener("click", () => openAttendanceCategorySheet(cat));

        dates.appendChild(editChip);

        card.appendChild(dates);

        box.appendChild(card);

    });

}

function renderAttendance() {

    const key = monthKeyOf(attMonth);

    aEl("monthLabel").textContent = attMonth.toLocaleDateString(
        "en-US",
        { month: "long", year: "numeric" }
    );

    const total = attTotal(key);

    const totalEl = aEl("total");

    totalEl.textContent = pctText(total.percent);

    totalEl.className = total.percent === null
        ? ""
        : total.percent >= 75
            ? "pos"
            : total.percent < 50
                ? "neg"
                : "";

    aEl("totalSub").textContent = total.counted > 0
        ? `Average of ${total.counted} categories · ` +
          `attended ${total.attended} of ${total.scheduled} scheduled`
        : "Nothing scheduled this month.";

    renderAttendanceCalendar();

    renderAttendanceCards(key);

}


// ---------- Sheets ----------

function fillWeekday(catId, weekday, monthDate) {

    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();

    const totalDays = new Date(year, month + 1, 0).getDate();

    if (!attendance.records[catId]) attendance.records[catId] = {};

    const rec = attendance.records[catId];

    let added = 0;

    for (let day = 1; day <= totalDays; day++) {

        const date = new Date(year, month, day);

        if (date.getDay() !== weekday) continue;

        const key = getLocalDate(date);

        // Huwag galawin ang naka-check na.
        if (!(key in rec)) {

            rec[key] = false;

            added++;

        }

    }

    if (Object.keys(rec).length === 0) delete attendance.records[catId];

    return added;

}

function openAttendanceCategorySheet(existing) {

    const cat = existing || null;

    openSheet({
        title: cat ? "Edit Category" : "New Category",
        submitLabel: "Save",
        fields: [
            {
                key: "name",
                label: "Name",
                type: "text",
                value: cat ? cat.name : "",
                placeholder: "Hal. General, Chapter",
                maxLength: 30
            },
            {
                key: "weekday",
                label: "Add all of these days this month",
                type: "select",
                options: [{ value: "", label: "— none —" }].concat(
                    ATT_WEEKDAYS.map((name, index) => ({
                        value: String(index),
                        label: name
                    }))
                ),
                value: ""
            }
        ].concat(cat ? [{
            key: "visibility",
            label: "Show this category",
            type: "select",
            options: [
                { value: "", label: cat.hideFrom ? "Hidden from " + cat.hideFrom + " onward" : "Keep showing" },
                { value: "hide", label: "Hide from " + attMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" }) + " onward (old months stay)" }
            ].concat(cat.hideFrom ? [{ value: "show", label: "Show again" }] : []),
            value: ""
        }] : []),
        note: "Example: choose Friday to schedule every " +
            "Friday in the month you’re viewing. Checked " +
            "ones won’t change.",
        onSubmit(values) {

            const name = values.name.trim();

            if (!name) {

                showToast("Enter a category name");

                return false;
            }

            const duplicate = attendance.categories.some(c =>
                c.id !== (cat && cat.id) &&
                c.name.toLowerCase() === name.toLowerCase()
            );

            if (duplicate) {

                showToast("That category already exists");

                return false;
            }

            let target = cat;

            if (target) {

                target.name = name;

            } else {

                target = { id: genId(), name };

                attendance.categories.push(target);

            }

            if (values.visibility === "hide") target.hideFrom = monthKeyOf(attMonth);

            if (values.visibility === "show") target.hideFrom = "";

            let added = 0;

            if (values.weekday !== "") {

                added = fillWeekday(target.id, Number(values.weekday), attMonth);

            }

            saveAttendance();

            renderAttendance();

            showToast(
                added > 0
                    ? `Saved ✓ · added ${added} dates`
                    : "Category saved ✓"
            );

        },
        onDelete: cat
            ? () => {

                if (!confirm(
                    `Delete \"${cat.name}\" and ALL its attendance, including past months? ` +
                    "To only stop showing it from now on, press Cancel and use Edit > Show this category > Hide."
                )) {
                    return false;
                }

                attendance.categories = attendance.categories.filter(
                    c => c.id !== cat.id
                );

                delete attendance.records[cat.id];

                saveAttendance();

                renderAttendance();

                showToast("Category deleted");

            }
            : null
    });

}

function openAttendanceDateSheet(cat) {

    const sameMonth = monthKeyOf(attMonth) === today.slice(0, 7);

    const defaultDate = sameMonth ? today : getLocalDate(attMonth);

    openSheet({
        title: cat.name,
        submitLabel: "Save",
        fields: [
            {
                key: "date",
                label: "Date",
                type: "date",
                value: defaultDate
            },
            {
                key: "status",
                label: "Status",
                type: "select",
                options: [
                    { value: "yes", label: "Dumalo" },
                    { value: "sched", label: "Scheduled only" }
                ],
                value: defaultDate <= today ? "yes" : "sched"
            }
        ],
        onSubmit(values) {

            if (!isDateKey(values.date)) {

                showToast("Choose a date");

                return false;
            }

            if (values.status === "yes" && values.date > today) {

                showToast("You can’t check a future date");

                return false;
            }

            setAttendance(cat.id, values.date, values.status);

            const picked = parseDate(values.date);

            attMonth = new Date(picked.getFullYear(), picked.getMonth(), 1);

            renderAttendance();

            showToast("Saved ✓");

        }
    });

}

function openAttendanceDay(dateKey) {

    if (attendance.categories.length === 0) {

        showToast("Add a category first");

        return;
    }

    closeSheet();

    const sheetBackdrop = makeEl("div", "li-backdrop open");

    const box = makeEl("div", "li-panel");

    sheetBackdrop.appendChild(box);

    const head = makeEl("div", "li-head");

    head.appendChild(makeEl(
        "h2",
        "",
        parseDate(dateKey).toLocaleDateString(
            "en-US",
            { weekday: "short", month: "long", day: "numeric" }
        )
    ));

    const closeBtn = makeEl("button", "li-close", "✕");

    closeBtn.type = "button";

    closeBtn.addEventListener("click", closeSheet);

    head.appendChild(closeBtn);

    box.appendChild(head);

    const body = makeEl("div", "att-day");

    box.appendChild(body);

    const future = dateKey > today;

    function draw() {

        body.innerHTML = "";

        attCats(dateKey.slice(0, 7)).forEach(cat => {

            const rec = attendance.records[cat.id];

            const value = rec && dateKey in rec
                ? (rec[dateKey] ? "yes" : "sched")
                : "none";

            const row = makeEl("div", "att-day-row");

            row.appendChild(makeEl("span", "att-day-name", cat.name));

            const seg = makeEl("div", "seg");

            [
                ["none", "None"],
                ["sched", "Schedule"],
                ["yes", "Dumalo"]
            ].forEach(([state, label]) => {

                const button = makeEl(
                    "button",
                    "seg-btn" + (value === state ? " on " + state : ""),
                    label
                );

                button.type = "button";

                if (state === "yes" && future) button.disabled = true;

                button.addEventListener("click", () => {

                    setAttendance(cat.id, dateKey, state);

                    draw();

                    renderAttendance();

                });

                seg.appendChild(button);

            });

            row.appendChild(seg);

            body.appendChild(row);

        });

    }

    draw();

    if (future) {

        box.appendChild(makeEl(
            "p",
            "li-note",
            "This day hasn’t arrived, so you can only schedule it."
        ));

    }

    sheetBackdrop.addEventListener("click", event => {

        if (event.target === sheetBackdrop) closeSheet();

    });

    document.body.appendChild(sheetBackdrop);

    activeSheet = sheetBackdrop;

}

aEl("prevMonth").addEventListener("click", () => {

    attMonth = new Date(attMonth.getFullYear(), attMonth.getMonth() - 1, 1);

    renderAttendance();

});

aEl("nextMonth").addEventListener("click", () => {

    attMonth = new Date(attMonth.getFullYear(), attMonth.getMonth() + 1, 1);

    renderAttendance();

});

aEl("addCat").addEventListener("click", () => openAttendanceCategorySheet());

renderAttendance();


// ========================================
// HOME + REPORTS + PROFILE + BOTTOM BAR
// ========================================

var currentSectionId = "home";

const navStyle = document.createElement("style");

navStyle.textContent = `
    body { padding-bottom: 104px; }
    #bottomNav {
        position: fixed;
        left: 50%;
        transform: translateX(-50%);
        bottom: 14px;
        width: min(92vw, 420px);
        display: flex;
        justify-content: space-around;
        align-items: center;
        padding: 8px 10px;
        background: #12121a;
        border: 1px solid rgba(255,255,255,.1);
        border-radius: 26px;
        z-index: 900;
    }
    #bottomNav.hide { display: none; }
    .nav-btn {
        width: 48px;
        height: 48px;
        border-radius: 16px;
        border: 0;
        background: transparent;
        color: inherit;
        font-size: 1.35rem;
        cursor: pointer;
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
    }
    .nav-btn.on { background: rgba(255,45,85,.18); }
    .nav-plus {
        width: 54px;
        height: 54px;
        border-radius: 18px;
        background: linear-gradient(135deg, #ff2d55, #c4153a);
        color: #fff;
        font-size: 1.9rem;
        font-weight: 700;
        line-height: 1;
    }
    .home-hero {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 6px 0 18px;
    }
    .home-hero h2 { font-size: 1.5rem; line-height: 1.2; margin: 4px 0; }
    .home-hero p { opacity: .7; font-size: .85rem; }
    .ring {
        --p: 0;
        flex: 0 0 auto;
        width: 118px;
        height: 118px;
        border-radius: 50%;
        background: conic-gradient(#ff2d55 calc(var(--p) * 1%), rgba(255,255,255,.08) 0);
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .ring-in {
        width: 92px;
        height: 92px;
        border-radius: 50%;
        background: #0b0b10;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
    }
    .ring-in strong { font-size: 1.5rem; }
    .ring-in small { opacity: .6; font-size: .68rem; }
    .donut-wrap { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
    .donut {
        flex: 0 0 auto;
        width: 130px;
        height: 130px;
        border-radius: 50%;
        background: rgba(255,255,255,.08);
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .donut-in {
        width: 78px;
        height: 78px;
        border-radius: 50%;
        background: #101017;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        font-size: .78rem;
        font-weight: 700;
    }
    .donut-in small { opacity: .6; font-weight: 400; font-size: .64rem; }
    .legend-list { flex: 1 1 140px; min-width: 140px; }
    .legend-row { display: flex; align-items: center; gap: 8px; font-size: .8rem; padding: 4px 0; }
    .legend-row i { width: 10px; height: 10px; border-radius: 3px; flex: 0 0 auto; }
    .legend-row span { flex: 1; }
    .legend-row b { white-space: nowrap; }
    .avatar {
        width: 84px;
        height: 84px;
        border-radius: 50%;
        object-fit: cover;
        background: linear-gradient(135deg, #ff2d55, #7a0f26);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 2.2rem;
        font-weight: 800;
        margin: 0 auto 10px;
        overflow: hidden;
    }
    .profile-card { text-align: center; }
    .profile-card h2 { margin: 4px 0; }
    .profile-card p { opacity: .65; font-size: .82rem; }
    .stack-btn { width: 100%; margin-top: 10px; text-align: center; }
`;

document.head.appendChild(navStyle);

const PALETTE = ["#ff2d55", "#4da3ff", "#45c98b", "#f5a623", "#b36bff", "#2fd4d4", "#8a8a98"];

function sectionById(id) {

    return SECTIONS.find(s => s.id === id) || null;

}

function lastNDates(n) {

    const list = [];

    for (let i = n - 1; i >= 0; i--) list.push(parseDate(shiftDay(today, -i)));

    return list;

}

function dayCompletion(key) {

    let done = 0;
    let total = 0;

    [habitsTracker.getHistory(), vitaminsTracker.getHistory()].forEach(h => {

        const r = h[key];

        if (r && r.total > 0) {

            done += r.completed;
            total += r.total;

        }

    });

    return total > 0 ? Math.round((done / total) * 100) : 0;

}

// ---------- HOME ----------

const homePanel = fitPanel("home", `
    <section class="home-hero">
        <div>
            <p class="eyebrow" data-el="date"></p>
            <h2 data-el="hello"></h2>
            <p data-el="sub"></p>
        </div>
        <div class="ring" data-el="ring">
            <div class="ring-in">
                <strong data-el="pct">0%</strong>
                <small>today</small>
            </div>
        </div>
    </section>

    <section class="stats-section">
        <div class="section-heading">
            <div>
                <p class="eyebrow">TODAY</p>
                <h2>Buod</h2>
            </div>
        </div>

        <div class="stats-card" data-el="rows"></div>

        <p class="rec-note">
            The ring averages Habits, Vitamins, Calories and Water
            that have targets. Tap a row to open it.
        </p>
    </section>
`);

const homeEl = name => homePanel.querySelector(`[data-el="${name}"]`);

function renderHome() {

    const hour = new Date().getHours();

    const part = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

    const name = settings.name.trim();

    homeEl("date").textContent = new Date().toLocaleDateString(
        "en-US",
        { weekday: "long", month: "long", day: "numeric" }
    ).toUpperCase();

    homeEl("hello").textContent = name ? `${part}, ${name}` : part;

    const parts = [];

    const rows = [];

    const h = habitsTracker.getHistory()[today];

    if (h && h.total > 0) {

        parts.push(Math.min(100, (h.completed / h.total) * 100));

        rows.push(["✅", "Habits", `${h.completed} / ${h.total}`, "habits"]);

    } else {

        rows.push(["✅", "Habits", "—", "habits"]);

    }

    const v = vitaminsTracker.getHistory()[today];

    if (v && v.total > 0) {

        parts.push(Math.min(100, (v.completed / v.total) * 100));

        rows.push(["💊", "Vitamins", `${v.completed} / ${v.total}`, "vitamins"]);

    } else {

        rows.push(["💊", "Vitamins", "—", "vitamins"]);

    }

    const kcal = mealTotals(today).kcal;

    const kGoal = Number(fitness.goal.calories) || 0;

    if (kGoal > 0) parts.push(Math.min(100, (kcal / kGoal) * 100));

    rows.push(["🍽", "Calories", kGoal > 0 ? `${fmtNum(kcal)} / ${fmtNum(kGoal)}` : `${fmtNum(kcal)} kcal`, "calories"]);

    const ml = waterOf(today);

    const wGoal = Number(fitness.goal.water) || 0;

    if (wGoal > 0) parts.push(Math.min(100, (ml / wGoal) * 100));

    rows.push(["💧", "Water", wGoal > 0 ? `${fmtNum(ml)} / ${fmtNum(wGoal)} ml` : `${fmtNum(ml)} ml`, "water"]);

    const wk = workoutTotals(today);

    rows.push(["🏋️", "Workout", wk.count ? `${wk.count} ehersisyo · ${wk.sets} sets` : "none yet", "workout"]);

    rows.push(["💰", "Balance", money(totalBalance()), "balance"]);

    const pct = parts.length
        ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length)
        : 0;

    homeEl("pct").textContent = parts.length ? pct + "%" : "—";

    homeEl("ring").style.setProperty("--p", String(pct));

    homeEl("sub").textContent = !parts.length
        ? "Set Calories and Water targets to use the ring."
        : pct >= 100 ? "All done for today! 🔥"
        : pct >= 50 ? "Almost there, keep going!"
        : "Let's start today.";

    const list = homeEl("rows");

    list.innerHTML = "";

    rows.forEach(([icon, label, value, target]) => {

        const row = makeEl("div", "fit-row");

        row.appendChild(makeEl("div", "fit-name", icon + "  " + label));

        row.appendChild(makeEl("div", "fit-val", value));

        row.addEventListener("click", () => showSection(target));

        list.appendChild(row);

    });

}

// ---------- REPORTS ----------

// The whole Reports page is built by dash.js (same look as Calories, plus summary, categories, highlights, export).
const repPanel = fitPanel("reports", `<div data-el="host"></div>`);

function renderReports() {

    if (window.dashRender) window.dashRender();

}

// ---------- PROFILE ----------

const profPanel = fitPanel("profile", `
    <section class="stats-section">
        <div class="stats-card profile-card">
            <div data-el="avatarBox"></div>
            <h2 data-el="name"></h2>
            <p data-el="since"></p>
            <button type="button" class="chip-btn stack-btn" data-el="rename">✏️ Change name</button>
        </div>
    </section>

    <section class="stats-section">
        <div class="section-heading">
            <div>
                <p class="eyebrow">ACHIEVEMENTS</p>
                <h2>Progress</h2>
            </div>
        </div>

        <div class="stats-card" data-el="stats"></div>
    </section>

    <section class="stats-section">
        <div class="section-heading">
            <div>
                <p class="eyebrow">BOTTOM BAR</p>
                <h2>Shortcuts</h2>
            </div>
        </div>

        <div class="stats-card">
            <button type="button" class="chip-btn stack-btn" data-el="slot0"></button>
            <button type="button" class="chip-btn stack-btn" data-el="slot1"></button>
            <p class="work-detail">
                Only the two on the left can be changed. You can also
                press and hold a bottom icon to change it.
            </p>
        </div>
    </section>

    <section class="stats-section">
        <button type="button" class="chip-btn stack-btn" data-el="settings">⚙️ Settings, Backup and Reset</button>
    </section>
`);

const profEl = name => profPanel.querySelector(`[data-el="${name}"]`);

function firstUseDate() {

    // Habits at vitamins history lang: sa mismong araw ng paggamit ito
    // naitatala. Ang ibang record ay pwedeng lagyan ng lumang petsa.
    const keys = [habitsTracker.getHistory(), vitaminsTracker.getHistory()]
        .flatMap(obj => Object.keys(obj || {}).filter(isDateKey));

    return keys.length ? keys.sort()[0] : null;

}

// Gupitin nang square at paliitin bago i-save
function savePhoto(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
        const size = Math.min(img.width, img.height);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 400;
        canvas.getContext("2d").drawImage(img,
            (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 400, 400);
        URL.revokeObjectURL(url);
        try {
            localStorage.setItem("lockedInPhoto", canvas.toDataURL("image/jpeg", 0.85));
            renderProfile();
            paintSettingsHero();
        } catch (e) {
            showToast("Couldn't save, storage is full");
        }
    };
    img.onerror = () => showToast("Couldn't read the picture");
    img.src = url;
}

function renderProfile() {

    const name = settings.name.trim();

    const box = profEl("avatarBox");

    box.innerHTML = "";

    const letter = makeEl("div", "avatar", (name || "L").charAt(0).toUpperCase());

    box.appendChild(letter);

    // Sariling picture ng user (naka-save lang sa phone niya)
    let photo = "";
    try { photo = localStorage.getItem("lockedInPhoto") || ""; } catch (e) { /* ignore */ }

    if (photo) {
        const img = makeEl("img", "avatar");
        img.alt = "Profile picture";
        img.src = photo;
        letter.replaceWith(img);
    }

    const picker = makeEl("input", "");
    picker.type = "file";
    picker.accept = "image/*";
    picker.hidden = true;
    picker.addEventListener("change", () => savePhoto(picker.files[0]));

    const pick = makeEl("button", "ghost-btn", photo ? "Change picture" : "Add picture");
    pick.type = "button";
    pick.addEventListener("click", () => picker.click());
    box.append(pick, picker);

    if (photo) {
        const remove = makeEl("button", "ghost-btn", "Remove");
        remove.type = "button";
        remove.addEventListener("click", () => {
            localStorage.removeItem("lockedInPhoto");
            renderProfile();
        });
        box.append(remove);
    }

    profEl("name").textContent = name || "No name yet";

    const first = firstUseDate();

    profEl("since").textContent = first
        ? `Using since ${fmtDayLabel(first).replace("Today · ", "")} · ` +
          `${Math.max(1, Math.round((parseDate(today) - parseDate(first)) / 86400000) + 1)} days`
        : "Fresh start!";

    let doneTasks = 0;

    [habitsTracker.getHistory(), vitaminsTracker.getHistory()].forEach(h => {

        Object.keys(h).forEach(k => { doneTasks += Number(h[k] && h[k].completed) || 0; });

    });

    const stats = [
        ["✅", "Completed tasks", fmtNum(doneTasks)],
        ["🏋️", "Workout days", fmtNum(Object.keys(fitness.workouts).filter(k => workoutsOf(k).length).length)],
        ["🍽", "Days with calories", fmtNum(Object.keys(fitness.meals).filter(k => mealsOf(k).length).length)],
        ["💸", "Transactions", fmtNum(transactions.length)]
    ];

    const list = profEl("stats");

    list.innerHTML = "";

    stats.forEach(([icon, label, value]) => {

        const row = makeEl("div", "fit-row");

        row.style.cursor = "default";

        row.appendChild(makeEl("div", "fit-name", icon + "  " + label));

        row.appendChild(makeEl("div", "fit-val", value));

        list.appendChild(row);

    });

    navSlots().forEach((id, i) => {

        const sec = sectionById(id);

        profEl("slot" + i).textContent =
            `Shortcut ${i + 1}: ${sec ? sec.icon + " " + sec.title : "—"}  ›`;

    });

}

profEl("rename").addEventListener("click", () => {

    openSheet({
        title: "Name",
        submitLabel: "Save",
        fields: [{
            key: "name",
            label: "What should we call you?",
            type: "text",
            value: settings.name,
            maxLength: 24,
            placeholder: "Name"
        }],
        onSubmit(values) {

            settings.name = values.name.trim().slice(0, 24);

            saveSettings();

            updateGreeting();

            renderHome();

            renderProfile();

            showToast("Saved ✓");

        }
    });

});

profEl("slot0").addEventListener("click", () => openSlotSheet(0));

profEl("slot1").addEventListener("click", () => openSlotSheet(1));

profEl("settings").addEventListener("click", () => openSettings());

// ---------- BOTTOM BAR ----------

var navCfg = readJSON("lockedInNav", null);

const DEFAULT_SLOTS = ["balance", "work"];

function navSlots() {

    const saved = navCfg && Array.isArray(navCfg.slots) ? navCfg.slots : [];

    return [0, 1].map(i => sectionById(saved[i]) ? saved[i] : DEFAULT_SLOTS[i]);

}

function saveNav(slots) {

    navCfg = { slots };

    localStorage.setItem("lockedInNav", JSON.stringify(navCfg));

}

function openSlotSheet(index) {

    const current = navSlots();

    openSheet({
        title: `Shortcut ${index + 1}`,
        submitLabel: "Save",
        fields: [{
            key: "id",
            label: "What goes in this shortcut?",
            type: "select",
            options: SECTIONS.map(sec => ({ value: sec.id, label: sec.icon + " " + sec.title })),
            value: current[index]
        }],
        onSubmit(values) {

            const next = current.slice();

            next[index] = values.id;

            saveNav(next);

            renderNav();

            renderProfile();

            showToast("Shortcut saved ✓");

        }
    });

}

const bottomNav = makeEl("nav");

bottomNav.id = "bottomNav";

document.body.appendChild(bottomNav);

function navButton(label, icon, onTap, onHold) {

    const btn = makeEl("button", "nav-btn", icon);

    btn.type = "button";

    btn.setAttribute("aria-label", label);

    btn.title = label;

    let timer = null;

    let held = false;

    if (onHold) {

        btn.addEventListener("pointerdown", () => {

            held = false;

            clearTimeout(timer);

            timer = setTimeout(() => {

                held = true;

                onHold();

            }, 600);

        });

        ["pointerup", "pointerleave", "pointercancel"].forEach(type => {
            btn.addEventListener(type, () => clearTimeout(timer));
        });

        btn.addEventListener("contextmenu", event => event.preventDefault());

    }

    btn.addEventListener("click", () => {

        if (held) {

            held = false;

            return;
        }

        onTap();

    });

    return btn;

}

function renderNav() {

    bottomNav.innerHTML = "";

    navSlots().forEach((id, i) => {

        const sec = sectionById(id);

        const btn = navButton(sec.title, sec.icon, () => showSection(id), () => openSlotSheet(i));

        btn.classList.toggle("on", currentSectionId === id);

        bottomNav.appendChild(btn);

    });

    const plus = navButton("Add", "+", () => quickAdd());

    plus.classList.add("nav-plus");

    bottomNav.appendChild(plus);

    const rep = navButton("Reports", "📊", () => showSection("reports"));

    rep.classList.toggle("on", currentSectionId === "reports");

    bottomNav.appendChild(rep);

    const prof = navButton("Profile", "👤", () => showSection("profile"));

    prof.classList.toggle("on", currentSectionId === "profile");

    bottomNav.appendChild(prof);

}

// Itago ang bar kapag nagta-type (para hindi sumabay sa keyboard)
document.addEventListener("focusin", event => {

    if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) {
        bottomNav.classList.add("hide");
    }

});

document.addEventListener("focusout", () => {

    setTimeout(() => {

        const a = document.activeElement;

        if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) {
            bottomNav.classList.remove("hide");
        }

    }, 80);

});

function focusLater(el) {

    if (!el) return;

    setTimeout(() => {

        el.scrollIntoView({ block: "center" });

        el.focus();

    }, 120);

}

function addActionFor(id) {

    if (currentSectionId !== id) showSection(id);

    if (id === "habits" || id === "vitamins") {

        focusLater(panelsHost.querySelector(`[data-panel="${id}"] [data-el="input"]`));

    } else if (id === "work") {

        selectWorkDate(today);

        focusLater(wEl("pay"));

    } else if (id === "transactions" || id === "balance") {

        if (id === "balance") showSection("transactions");

        focusLater(tEl("amount"));

    } else if (id === "debts") {

        openDebtSheet();

    } else if (id === "goals") {

        openGoalSheet(null);

    } else if (id === "calories") {

        calDay = today;

        openCustomFoodSheet();

    } else if (id === "workout") {

        wkDay = today;

        openExerciseSheet(null);

    } else if (id === "water") {

        wtrDay = today;

        if (addWater(250)) showToast("+250 ml 💧");

    } else if (id === "weight") {

        openWeightSheet();

    } else if (id === "attendance") {

        openAttendanceDay(today);

    } else {

        quickMenu();

    }

}

function quickMenu() {

    openSheet({
        title: "What do you want to add?",
        submitLabel: "Sige",
        fields: [{
            key: "id",
            label: "Choose",
            type: "select",
            options: [
                { value: "transactions", label: "💸 Expense / Income" },
                { value: "work", label: "💼 Work (today's pay)" },
                { value: "calories", label: "🍽 Food" },
                { value: "workout", label: "🏋️ Workout" },
                { value: "water", label: "💧 Water (+250 ml)" },
                { value: "weight", label: "⚖️ Weight" },
                { value: "debts", label: "🤝 Debt" },
                { value: "goals", label: "🎯 Goal" },
                { value: "habits", label: "✅ Habit" },
                { value: "vitamins", label: "💊 Vitamin" }
            ],
            value: "transactions"
        }],
        onSubmit(values) {

            setTimeout(() => addActionFor(values.id), 60);

        }
    });

}

function quickAdd() {

    addActionFor(currentSectionId);

}

function toggleHero(id) {

    const hero = document.querySelector(".welcome");

    if (hero) hero.style.display = ["home", "reports", "profile"].includes(id) ? "none" : "";

}


// ========================================
// GOALS (savings goals with a target, deadline and optional photo)
// goals = [{ id, name, target, deadline, note, pic, created, log:[{ id, date, amount }] }]
// Savings here are tracked on their own. They do not change wallets or Transactions.
// ========================================

var goals = readJSON("lockedInGoals", []);

if (!Array.isArray(goals)) goals = [];

goals = goals
    .filter(g => g && typeof g.id === "string" && Number(g.target) > 0)
    .map(g => ({
        id: g.id,
        name: String(g.name || "My goal").slice(0, 40),
        target: round2(g.target),
        deadline: isDateKey(g.deadline) ? g.deadline : "",
        note: String(g.note || "").slice(0, 80),
        pic: typeof g.pic === "string" && g.pic.startsWith("data:image/") ? g.pic : "",
        created: isDateKey(g.created) ? g.created : getLocalDate(),
        log: Array.isArray(g.log)
            ? g.log
                .filter(x => x && typeof x.id === "string" && Number(x.amount) !== 0 && isDateKey(x.date))
                .map(x => ({ id: x.id, date: x.date, amount: round2(x.amount) }))
            : []
    }));

function saveGoals() {

    try {

        localStorage.setItem("lockedInGoals", JSON.stringify(goals));

    } catch (error) {

        showToast("Couldn't save. Storage is full.");

    }

}

function goalSaved(g) {

    return Math.max(0, round2(g.log.reduce((sum, x) => sum + x.amount, 0)));

}

function goalId() {

    return "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

}

function goalDaysLeft(g) {

    if (!g.deadline) return null;

    return Math.round((parseDate(g.deadline) - parseDate(getLocalDate())) / 86400000);

}

function goalPlan(g) {

    const left = Math.max(0, round2(g.target - goalSaved(g)));

    if (left === 0) return "🎉 Goal reached! You did it.";

    const days = goalDaysLeft(g);

    if (days === null) return `${money(left)} to go. Add a date to get a savings plan.`;

    if (days <= 0) return `The date has passed. ${money(left)} to go. Edit the goal to set a new date.`;

    const perWeek = Math.ceil(left / (days / 7));

    const perMonth = Math.ceil(left / (days / 30.44));

    const dayText = days === 1 ? "1 day left" : days + " days left";

    return days < 14
        ? `${dayText} · save about ${money(Math.ceil(left / days))} per day`
        : `${dayText} · save about ${money(perMonth)} per month (${money(perWeek)} per week)`;

}

function resizeGoalPhoto(file, done) {

    const reader = new FileReader();

    reader.onerror = () => done("");

    reader.onload = () => {

        const img = new Image();

        img.onerror = () => done("");

        img.onload = () => {

            const max = 720;

            const scale = Math.min(1, max / Math.max(img.width, img.height));

            const canvas = document.createElement("canvas");

            canvas.width = Math.max(1, Math.round(img.width * scale));

            canvas.height = Math.max(1, Math.round(img.height * scale));

            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

            done(canvas.toDataURL("image/jpeg", 0.75));

        };

        img.src = reader.result;

    };

    reader.readAsDataURL(file);

}

const goalsPanel = fitPanel("goals", `
    <section class="work-stats money-stats">
        <div class="section-heading">
            <div>
                <p class="eyebrow">MONEY</p>
                <h2>Goals</h2>
            </div>
            <button type="button" class="chip-btn" data-el="addGoal">＋ Goal</button>
        </div>
        <p class="rec-note" style="margin-top:0">
            Dream big, save small. Set a target and a date, then add what you save.
            Goal savings are tracked here only. They don't change your wallets.
        </p>
    </section>
    <section class="stats-section">
        <div data-el="list"></div>
    </section>
    <input type="file" accept="image/*" hidden data-el="pic">
`);

const gEl = name => goalsPanel.querySelector(`[data-el="${name}"]`);

let goalPhotoTarget = null;

gEl("pic").addEventListener("change", () => {

    const file = gEl("pic").files[0];

    const g = goals.find(x => x.id === goalPhotoTarget);

    gEl("pic").value = "";

    if (!file || !g) return;

    resizeGoalPhoto(file, data => {

        if (!data) {

            showToast("Couldn't use that picture");

            return;

        }

        g.pic = data;

        saveGoals();

        renderGoals();

        showToast("Photo saved ✓");

    });

});

function renderGoals() {

    const list = gEl("list");

    list.innerHTML = "";

    if (goals.length === 0) {

        const empty = makeEl("div", "empty-state");

        empty.appendChild(makeEl("span", "", "🎯"));
        empty.appendChild(makeEl("p", "", "No goals yet"));
        empty.appendChild(makeEl("small", "", "Tap ＋ Goal and write down your dream."));

        list.appendChild(empty);

        refreshSidebarSafe();

        return;
    }

    goals
        .slice()
        .sort((a, b) => {

            const aDone = goalSaved(a) >= a.target ? 1 : 0;
            const bDone = goalSaved(b) >= b.target ? 1 : 0;

            return aDone - bDone || (a.created < b.created ? 1 : -1);

        })
        .forEach(g => {

            const saved = goalSaved(g);

            const pct = Math.min(100, Math.floor((saved / g.target) * 100));

            const done = saved >= g.target;

            const card = makeEl("div", "stats-card gl-card" + (done ? " reached" : ""));

            const cover = makeEl("button", "gl-cover" + (g.pic ? " has-pic" : ""));

            cover.type = "button";

            if (g.pic) {

                cover.style.backgroundImage = `url("${g.pic}")`;

                cover.setAttribute("aria-label", "Change photo");

                cover.appendChild(makeEl("span", "gl-cam", "📷"));

            } else {

                cover.appendChild(makeEl("span", "", "📷 Add a photo of your dream"));

            }

            cover.addEventListener("click", () => {

                goalPhotoTarget = g.id;

                gEl("pic").click();

            });

            card.appendChild(cover);

            const top = makeEl("div", "debt-top");

            const info = makeEl("div");

            info.appendChild(makeEl("div", "gl-name", (done ? "🎉 " : "") + g.name));

            if (g.note) info.appendChild(makeEl("div", "debt-sub", g.note));

            top.appendChild(info);

            top.appendChild(makeEl("div", "gl-pct", pct + "%"));

            card.appendChild(top);

            const track = makeEl("div", "cat-track");

            const fill = makeEl("div", "cat-fill");

            fill.style.width = pct + "%";

            track.appendChild(fill);

            card.appendChild(track);

            card.appendChild(makeEl(
                "div",
                "debt-sub",
                `${money(saved)} saved of ${money(g.target)}`
            ));

            card.appendChild(makeEl("div", "gl-plan", goalPlan(g)));

            const actions = makeEl("div", "gl-actions");

            const add = makeEl("button", "chip-btn", "＋ Add savings");
            add.type = "button";
            add.addEventListener("click", () => openGoalMoneySheet(g, 1));

            const take = makeEl("button", "chip-btn", "− Withdraw");
            take.type = "button";
            take.addEventListener("click", () => openGoalMoneySheet(g, -1));

            const edit = makeEl("button", "chip-btn", "Edit");
            edit.type = "button";
            edit.addEventListener("click", () => openGoalSheet(g));

            actions.append(add, take, edit);

            card.appendChild(actions);

            g.log
                .slice()
                .sort((a, b) => a.date < b.date ? 1 : -1)
                .slice(0, 5)
                .forEach(x => {

                    const row = makeEl("div", "debt-pay");

                    row.appendChild(makeEl(
                        "span",
                        "",
                        (x.amount > 0 ? "Saved · " : "Withdrawn · ") +
                            parseDate(x.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                    ));

                    row.appendChild(makeEl("span", "", (x.amount > 0 ? "+" : "−") + money(Math.abs(x.amount))));

                    row.addEventListener("click", () => {

                        if (!confirm(`Delete this entry (${money(Math.abs(x.amount))})?`)) return;

                        g.log = g.log.filter(y => y.id !== x.id);
                        if (String(x.id).startsWith("tx-")) {
                            transactions = transactions.filter(t => "tx-" + t.id !== x.id);
                            saveTransactions();
                            renderMoney();
                            renderRecords();
                        }

                        saveGoals();

                        renderGoals();

                        showToast("Entry deleted");

                    });

                    card.appendChild(row);

                });

            list.appendChild(card);

        });

    refreshSidebarSafe();

}

function refreshSidebarSafe() {

    if (typeof refreshSidebar === "function") {

        try { refreshSidebar(); } catch (error) { /* sidebar not ready yet */ }

    }

}

function openGoalSheet(g) {

    openSheet({
        title: g ? "Edit goal" : "New goal",
        submitLabel: "Save",
        fields: [
            {
                key: "name",
                label: "What is your dream?",
                type: "text",
                value: g ? g.name : "",
                placeholder: "e.g. My own scooter",
                maxLength: 40
            },
            {
                key: "target",
                label: "Target amount (₱)",
                type: "number",
                value: g ? g.target : "",
                placeholder: "0"
            },
            {
                key: "deadline",
                label: "Target date (optional)",
                type: "date",
                value: g ? g.deadline : ""
            },
            {
                key: "note",
                label: "Why it matters (optional)",
                type: "text",
                value: g ? g.note : "",
                placeholder: "e.g. For work and my family",
                maxLength: 80
            }
        ],
        note: g ? "" : "You can add a photo of your dream on the goal card after saving.",
        onSubmit(values) {

            const name = values.name.trim();

            const target = round2(values.target);

            if (!name) {

                showToast("Write your dream first");

                return false;

            }

            if (!(target > 0)) {

                showToast("Enter a target amount");

                return false;

            }

            const deadline = isDateKey(values.deadline) ? values.deadline : "";

            if (deadline && deadline < getLocalDate() && (!g || g.deadline !== deadline)) {

                showToast("Pick a date in the future");

                return false;

            }

            if (g) {

                g.name = name;
                g.target = target;
                g.deadline = deadline;
                g.note = values.note.trim().slice(0, 80);

            } else {

                goals.push({
                    id: goalId(),
                    name,
                    target,
                    deadline,
                    note: values.note.trim().slice(0, 80),
                    pic: "",
                    created: getLocalDate(),
                    log: []
                });

            }

            saveGoals();

            renderGoals();

            showToast("Goal saved ✓");

        },
        onDelete: g
            ? () => {

                if (!confirm(`Delete the goal "${g.name}" and its savings records?`)) return false;

                goals = goals.filter(x => x.id !== g.id);

                // Ibabalik sa wallets ang perang galing dito
                transactions = transactions.filter(t => t.wallet !== "goal:" + g.id && t.toWallet !== "goal:" + g.id);
                saveTransactions();
                renderMoney();
                renderRecords();

                saveGoals();

                renderGoals();

                showToast("Goal deleted");

            }
            : null
    });

}

function openGoalMoneySheet(g, sign) {

    const saved = goalSaved(g);

    openSheet({
        title: sign > 0 ? "Add savings" : "Withdraw",
        submitLabel: sign > 0 ? "Add" : "Withdraw",
        fields: [
            {
                key: "wallet",
                label: sign > 0 ? "From wallet" : "To wallet",
                type: "select",
                options: wallets.map(w => ({ value: w.id, label: w.name }))
                    .concat({ value: "none", label: "Don't record in wallet" }),
                value: wallets.length ? wallets[0].id : "none"
            },
            {
                key: "amount",
                label: "Amount (₱)",
                type: "number",
                value: "",
                placeholder: "0"
            },
            {
                key: "date",
                label: "Date",
                type: "date",
                value: getLocalDate(),
                max: getLocalDate()
            }
        ],
        note: sign > 0
            ? `Goal: ${g.name}. The money moves out of the wallet and shows in Transactions as a transfer.`
            : `You can withdraw up to ${money(saved)}.`,
        onSubmit(values) {

            const amount = round2(values.amount);

            if (!(amount > 0)) {

                showToast("Enter an amount");

                return false;

            }

            if (sign < 0 && amount > saved) {

                showToast("That is more than you saved");

                return false;

            }

            const date = isDateKey(values.date) ? values.date : getLocalDate();

            const before = goalSaved(g);

            if (values.wallet === "none") {
                g.log.push({ id: goalId(), date, amount: sign * amount });
                saveGoals();
            } else {
                if (sign > 0 && !hasEnoughBalance(values.wallet, amount, null)) return false;
                transactions.push({
                    id: genId(),
                    type: "transfer",
                    amount,
                    category: "Transfer",
                    wallet: sign > 0 ? values.wallet : "goal:" + g.id,
                    toWallet: sign > 0 ? "goal:" + g.id : values.wallet,
                    date,
                    note: sign > 0 ? "Goal savings" : "Goal withdrawal"
                });
                saveTransactions();
                syncGoals();
                renderMoney();
                renderRecords();
            }

            renderGoals();

            if (sign > 0 && before < g.target && goalSaved(g) >= g.target) {

                showToast("🎉 Goal reached! Congratulations!");

            } else {

                showToast(sign > 0 ? "Savings added ✓" : "Withdrawn ✓");

            }

        }
    });

}

// Ang savings record ng goal ay sumusunod sa mga transfer
function syncGoals() {
    goals.forEach(g => {
        const key = "goal:" + g.id;
        g.log = g.log.filter(x => !String(x.id).startsWith("tx-")).concat(
            transactions
                .filter(t => t.type === "transfer" && (t.wallet === key || t.toWallet === key))
                .map(t => ({ id: "tx-" + t.id, date: t.date, amount: t.toWallet === key ? t.amount : -t.amount }))
        );
    });
    saveGoals();
    renderGoals();
}

gEl("addGoal").addEventListener("click", () => openGoalSheet(null));

function goalsSummary() {

    if (goals.length === 0) return "";

    const open = goals.filter(g => goalSaved(g) < g.target);

    if (open.length === 0) return "🎉";

    const best = open
        .map(g => Math.floor((goalSaved(g) / g.target) * 100))
        .sort((a, b) => b - a)[0];

    return best + "%";

}

// ========================================
// SIDEBAR + SECTIONS
// ========================================

function pctToday(history) {

    const record = history[today];

    return record && record.total > 0
        ? Math.round((record.completed / record.total) * 100) + "%"
        : "—";

}

const SECTIONS = [
    {
        id: "home",
        title: "Home",
        icon: "🏠",
        group: "HOME",
        summary: () => homeEl("pct").textContent === "—" ? "" : homeEl("pct").textContent
    },
    {
        id: "habits",
        title: "My daily task",
        icon: "✅",
        group: "TRACKER",
        summary: () => pctToday(habitsTracker.getHistory())
    },
    {
        id: "work",
        title: "Jobs",
        icon: "💼",
        group: "TRACKER",
        summary: () => {

            const week = workSum(
                getSunSatDates(new Date()).map(date => getLocalDate(date)),
                mergedWorkLog()
            );

            return week.days > 0
                ? `${week.days}d · ${peso(week.pay)}`
                : "—";

        }
    },
    {
        id: "vitamins",
        title: "Daily Vitamins",
        icon: "💊",
        group: "TRACKER",
        summary: () => pctToday(vitaminsTracker.getHistory())
    },
    {
        id: "transactions",
        title: "Transactions",
        icon: "🧾",
        group: "MONEY",
        summary: () => {

            const s = sumTx(txOfMonth(monthKeyOf(new Date())));

            return s.expense > 0 ? "−" + money(s.expense) : "—";

        }
    },
    {
        id: "balance",
        title: "Balance",
        icon: "👛",
        group: "MONEY",
        summary: () => money(totalBalance())
    },
    {
        id: "debts",
        title: "Debt",
        icon: "🤝",
        group: "MONEY",
        summary: () => {

            const t = debtTotals();

            return t.owe > 0 ? "−" + money(t.owe) : "—";

        }
    },
    {
        id: "goals",
        title: "Goals",
        icon: "🎯",
        group: "MONEY",
        summary: () => goalsSummary()
    },
    {
        id: "calories",
        title: "Calories",
        icon: "🍽",
        group: "BODY",
        summary: () => {

            const t = mealTotals(today);

            return t.kcal > 0 ? fmtNum(t.kcal) + " kcal" : "—";

        }
    },
    {
        id: "workout",
        title: "Workout",
        icon: "🏋️",
        group: "BODY",
        summary: () => workoutDaysThisWeek() + "/7"
    },
    {
        id: "water",
        title: "Water",
        icon: "💧",
        group: "BODY",
        summary: () => {

            const ml = Number(fitness.water[today]) || 0;

            return ml > 0 ? fmtNum(ml) + " ml" : "—";

        }
    },
    {
        id: "weight",
        title: "Weight",
        icon: "⚖️",
        group: "BODY",
        summary: () => {

            const k = latestWeightKey();

            return k ? fmtKg(fitness.weights[k]) + " kg" : "—";

        }
    },
    {
        id: "attendance",
        title: "My Attendance",
        icon: "📋",
        group: "WORK IN.",
        summary: () => pctText(attTotal(monthKeyOf(new Date())).percent)
    },
    {
        id: "records",
        title: "All Records",
        icon: "📅",
        group: "OVERVIEW",
        summary: () => ""
    },
    {
        id: "reports",
        title: "Reports",
        icon: "📊",
        group: "OVERVIEW",
        summary: () => ""
    },
    {
        id: "profile",
        title: "Profile",
        icon: "👤",
        group: "OVERVIEW",
        summary: () => ""
    }
];

// Kung luma pa ang index.html (may lumang tabs), itago ang tabs.
const oldTabs = document.getElementById("tabs");

if (oldTabs) oldTabs.style.display = "none";

let menuButton = menuBtn;
let titleEl = sectionTitle;

// Kung wala ang menu bar sa index.html, gumawa nito.
if (!menuButton || !titleEl) {

    const bar = makeEl("nav", "topbar");

    menuButton = makeEl("button", "menu-btn", "☰");

    menuButton.type = "button";

    menuButton.setAttribute("aria-label", "Open menu");

    titleEl = makeEl("span", "topbar-title", "My daily task");

    bar.appendChild(menuButton);

    bar.appendChild(titleEl);

    panelsHost.parentNode.insertBefore(bar, panelsHost);

}

// Eye button sa topbar: itago/ipakita ang lahat ng halaga ng pera
const EYE_OPEN = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
    'stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>' +
    '<circle cx="12" cy="12" r="3"/></svg>';

const EYE_CLOSED = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" ' +
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
    'stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 ' +
    '18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19' +
    'm-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

const eyeButton = makeEl("button", "menu-btn eye-btn");

eyeButton.type = "button";

eyeButton.style.marginLeft = "auto";

function refreshEye() {

    eyeButton.innerHTML = moneyHidden ? EYE_CLOSED : EYE_OPEN;

    eyeButton.setAttribute(
        "aria-label",
        moneyHidden ? "Show money" : "Hide money"
    );

}

refreshEye();

if (titleEl.parentNode) titleEl.parentNode.appendChild(eyeButton);

eyeButton.addEventListener("click", () => {

    moneyHidden = !moneyHidden;

    try {

        localStorage.setItem("lockedInHideMoney", moneyHidden ? "1" : "0");

    } catch (error) {

        // okay lang kahit hindi ma-save

    }

    refreshEye();

    renderWorkAll();

    renderMoney();

    renderDebts();

    renderRecords();

    if (typeof refreshSidebar === "function") refreshSidebar();

});

const sbBackdrop = makeEl("div", "sidebar-backdrop");

const sidebar = makeEl("aside", "sidebar");

sidebar.setAttribute("aria-label", "Sections");

const sbHead = makeEl("div", "sb-head");

const sbBrand = makeEl("div", "sb-brand");

sbBrand.appendChild(makeEl("span", "brand-icon", "L."));

sbBrand.appendChild(makeEl("span", "", "LOCKED IN."));

const sbClose = makeEl("button", "sb-close", "✕");

sbClose.type = "button";

sbClose.setAttribute("aria-label", "Close menu");

sbHead.appendChild(sbBrand);

sbHead.appendChild(sbClose);

sidebar.appendChild(sbHead);

const sbList = makeEl("div", "sb-list");

let lastGroup = "";

SECTIONS.forEach(section => {

    if (section.group !== lastGroup) {

        lastGroup = section.group;

        sbList.appendChild(makeEl("p", "sb-group", section.group));

    }

    const item = makeEl("button", "sb-item");

    item.type = "button";

    item.appendChild(makeEl("span", "sb-icon", section.icon));

    item.appendChild(makeEl("span", "sb-name", section.title));

    const sum = makeEl("span", "sb-sum");

    item.appendChild(sum);

    item.appendChild(makeEl("span", "sb-chev", "›"));

    item.addEventListener("click", () => {

        showSection(section.id);

        closeSidebar();

    });

    section.el = item;

    section.sumEl = sum;

    sbList.appendChild(item);

});

sidebar.appendChild(sbList);

const sbFoot = makeEl("div", "sb-foot");

const sbSettings = makeEl("button", "sb-item sb-settings");

sbSettings.type = "button";

sbSettings.appendChild(makeEl("span", "sb-icon", "⚙"));

sbSettings.appendChild(makeEl("span", "sb-name", "Settings"));

sbSettings.appendChild(makeEl("span", "sb-chev", "›"));

sbSettings.addEventListener("click", () => {

    closeSidebar();

    openSettings();

});

sbFoot.appendChild(sbSettings);

sidebar.appendChild(sbFoot);

document.body.appendChild(sbBackdrop);

document.body.appendChild(sidebar);

function refreshSidebar() {

    SECTIONS.forEach(section => {

        try {

            section.sumEl.textContent = section.summary();

        } catch (error) {

            section.sumEl.textContent = "";

        }

    });

}

function openSidebar() {

    refreshSidebar();

    sidebar.classList.add("open");

    sbBackdrop.classList.add("open");

    document.body.classList.add("no-scroll");

    menuButton.setAttribute("aria-expanded", "true");

}

function closeSidebar() {

    sidebar.classList.remove("open");

    sbBackdrop.classList.remove("open");

    document.body.classList.remove("no-scroll");

    menuButton.setAttribute("aria-expanded", "false");

}

menuButton.addEventListener("click", () => {

    if (sidebar.classList.contains("open")) closeSidebar();

    else openSidebar();

});

sbClose.addEventListener("click", closeSidebar);

sbBackdrop.addEventListener("click", closeSidebar);

document.addEventListener("keydown", event => {

    if (event.key === "Escape") closeSidebar();

});

// I-swipe pakaliwa ang menu para isara.
let sbTouchX = null;

sidebar.addEventListener("touchstart", event => {

    sbTouchX = event.touches[0].clientX;

}, { passive: true });

sidebar.addEventListener("touchend", event => {

    if (sbTouchX === null) return;

    const dx = event.changedTouches[0].clientX - sbTouchX;

    sbTouchX = null;

    if (dx < -60) closeSidebar();

}, { passive: true });

const panelEls = Array.from(panelsHost.querySelectorAll(".panel"));

function showSection(name) {

    const section = SECTIONS.find(s => s.id === name) || SECTIONS[0];

    SECTIONS.forEach(s => {

        s.el.classList.toggle("active", s === section);

    });

    panelEls.forEach(panelEl => {

        panelEl.classList.toggle("active", panelEl.dataset.panel === section.id);

    });

    titleEl.textContent = section.title;

    currentSectionId = section.id;

    toggleHero(section.id);

    renderNav();

    try {
        localStorage.setItem("lockedInTab", section.id);
    } catch (error) { /* ignore */ }

    if (section.id === "records") renderRecords();

    if (section.id === "home") renderHome();

    if (section.id === "reports") renderReports();

    if (section.id === "profile") renderProfile();

    if (section.id === "attendance") renderAttendance();

    if (section.id === "debts") renderDebts();

    if (section.id === "goals") renderGoals();

    if (section.id === "calories" || section.id === "workout" || section.id === "weight" || section.id === "water") {
        renderFitness();
    }

    if (section.id === "transactions" || section.id === "balance") {
        renderMoney();
    }

    if (panelsHost.getBoundingClientRect().top < 0) {

        panelsHost.scrollIntoView({ block: "start" });

    }

}

showSection("home");

refreshSidebar();


// ========================================
// GREETING
// ========================================

const greeting = makeEl("div");

greeting.id = "greeting";

const welcomeSection = document.querySelector(".welcome");

if (welcomeSection) {

    welcomeSection.insertBefore(greeting, welcomeSection.firstChild);

}

function updateGreeting() {

    const hour = new Date().getHours();

    const part = hour < 12
        ? "Good morning"
        : hour < 18
            ? "Good afternoon"
            : "Good evening";

    const name = settings.name.trim();

    greeting.textContent = name ? `${part}, ${name}` : "";

    greeting.style.display = name ? "block" : "none";

}

updateGreeting();


// ========================================
// SETTINGS PANEL (self-contained)
// ========================================

const settingsStyle = document.createElement("style");

settingsStyle.textContent = `
    #greeting {
        font-size: 1.05rem;
        font-weight: 600;
        margin-bottom: 10px;
        opacity: 0.9;
    }
    .calendar-day.sched {
        background: transparent;
        border: 1px dashed #77778a;
        color: #c9c9d3;
    }
    .legend-sched {
        background: transparent;
        border: 1px dashed #8a8a98;
    }
    .work-detail {
        margin: 4px 0 0;
        font-size: .78rem;
        opacity: .75;
        white-space: pre-line;
    }
    .work-detail-month { margin-top: 8px; }
    .pending-box {
        margin-top: 12px;
        padding: 10px 12px;
        border-radius: 12px;
        font-size: .85rem;
        font-weight: 600;
        background: rgba(255,184,77,.14);
        border: 1px solid rgba(255,184,77,.35);
        color: #ffb84d;
    }
    .pending-box.clear {
        background: rgba(69,201,139,.14);
        border-color: rgba(69,201,139,.35);
        color: var(--green);
    }
    .calendar-day.unpaid { box-shadow: inset 0 0 0 2px #ffb84d; }
    .legend-unpaid {
        background: transparent;
        border: 2px solid #ffb84d;
    }
    .paid-row { margin-top: 10px; }
    .pending-box { white-space: pre-line; }
    .debt-card { margin-bottom: 12px; }
    .debt-card.done { opacity: .55; }
    .debt-top {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
    }
    .debt-person { font-weight: 700; font-size: 1.02rem; }
    .debt-sub { opacity: .7; font-size: .8rem; margin-top: 3px; }
    .debt-left { font-weight: 800; font-size: 1.15rem; white-space: nowrap; }
    .debt-left.owe { color: var(--red); }
    .debt-left.lent { color: var(--green); }
    .debt-card .cat-track { margin-top: 12px; }
    .debt-card.owe .cat-fill { background: var(--green); }
    .debt-card.lent .cat-fill { background: var(--green); }
    .debt-tag {
        display: inline-block;
        font-size: .68rem;
        padding: 2px 8px;
        border-radius: 999px;
        margin-left: 6px;
        background: rgba(255,184,77,.16);
        color: #ffb84d;
        vertical-align: middle;
    }
    .debt-pay {
        display: flex;
        justify-content: space-between;
        font-size: .8rem;
        opacity: .85;
        padding: 8px 0 2px;
        margin-top: 8px;
        border-top: 1px solid rgba(255,255,255,.07);
        cursor: pointer;
    }
    .day-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;
    }
    .day-nav strong { font-size: .95rem; }
    .day-btn {
        width: 38px;
        height: 38px;
        border-radius: 12px;
        border: 1px solid rgba(255,255,255,.1);
        background: rgba(255,255,255,.04);
        color: inherit;
        font-size: 1.1rem;
        cursor: pointer;
    }
    .day-btn:disabled { opacity: .3; cursor: default; }
    .cat-fill.protein { background: #4da3ff; }
    .fit-protein { margin-top: 14px; }
    .fit-eyebrow { margin: 18px 0 10px; }
    .fit-goal-btn { margin-top: 12px; width: 100%; text-align: center; }
    .fit-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        padding: 12px 0;
        border-top: 1px solid rgba(255,255,255,.07);
        cursor: pointer;
    }
    .fit-row:first-child { border-top: 0; }
    .fit-name { font-weight: 600; }
    .fit-sub { opacity: .7; font-size: .78rem; margin-top: 3px; }
    .fit-val { font-weight: 700; white-space: nowrap; }
    .job-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 14px;
    }
    .job-chip {
        padding: 9px 14px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,.1);
        background: rgba(255,255,255,.04);
        color: inherit;
        font: inherit;
        font-size: .85rem;
        font-weight: 600;
        cursor: pointer;
    }
    .job-chip.active {
        background: var(--red);
        border-color: var(--red);
        color: #fff;
    }
    .job-chip.ghost { opacity: .75; }
    .month-card {
        display: block;
        width: 100%;
        margin-bottom: 12px;
        text-align: left;
        font: inherit;
        color: inherit;
        cursor: pointer;
    }
    .month-card:active { transform: scale(.985); }
    .debt-actions { display: flex; gap: 8px; margin-top: 12px; }
    .debt-actions .chip-btn { flex: 1; text-align: center; }
    .att-card { margin-bottom: 12px; }
    .att-card .cat-fill { background: var(--green); }
    .att-dates {
        flex-wrap: wrap;
        overflow: visible;
        margin: 14px 0 0;
    }
    .chip.att-yes {
        background: rgba(69,201,139,.17);
        border-color: rgba(69,201,139,.4);
        color: var(--green);
    }
    .chip.att-future { border-style: dashed; }
    .chip.att-add { color: var(--white); }
    .att-day {
        display: flex;
        flex-direction: column;
        gap: 14px;
        margin-top: 12px;
    }
    .att-day-name {
        display: block;
        margin-bottom: 8px;
        font-weight: 600;
    }
    .seg { display: flex; gap: 6px; }
    .seg-btn {
        flex: 1;
        padding: 10px 6px;
        border-radius: 10px;
        border: 1px solid #2a2a35;
        background: #1f1f28;
        color: #c9c9d3;
        font-family: inherit;
        font-size: .85rem;
        cursor: pointer;
    }
    .seg-btn.on { color: #fff; font-weight: 600; }
    .seg-btn.on.none { background: #3a3a46; border-color: #4c4c5a; }
    .seg-btn.on.sched { background: #2a2a35; border-color: #8a8a98; }
    .seg-btn.on.yes {
        background: #45c98b;
        border-color: #45c98b;
        color: #07140e;
    }
    .seg-btn:disabled { opacity: .35; cursor: default; }
    .li-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,.7);
        z-index: 1000;
        display: none;
        align-items: flex-end;
        justify-content: center;
    }
    .li-backdrop.open { display: flex; }
    .li-panel {
        width: 100%;
        max-width: 520px;
        max-height: 88vh;
        overflow-y: auto;
        background: #14141a;
        border: 1px solid #2a2a35;
        border-radius: 24px 24px 0 0;
        padding: 22px 20px 30px;
        color: #f2f2f5;
        font-family: inherit;
    }
    .li-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 6px;
    }
    .li-head h2 { margin: 0; font-size: 1.4rem; }
    .li-close {
        background: #1f1f28;
        border: 1px solid #2a2a35;
        color: #f2f2f5;
        width: 38px;
        height: 38px;
        border-radius: 12px;
        font-size: 18px;
        cursor: pointer;
    }
    .li-section {
        margin-top: 20px;
        padding-top: 16px;
        border-top: 1px solid #23232d;
    }
    .li-section h3 {
        margin: 0 0 10px;
        font-size: .72rem;
        letter-spacing: .18em;
        text-transform: uppercase;
        color: #f0234f;
    }
    .li-input {
        width: 100%;
        box-sizing: border-box;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1px solid #2a2a35;
        background: #1a1a22;
        color: #fff;
        font-size: 1rem;
    }
    .li-row { display: flex; gap: 10px; flex-wrap: wrap; }
    .li-btn {
        flex: 1 1 40%;
        padding: 12px 10px;
        border-radius: 12px;
        border: 1px solid #2a2a35;
        background: #1f1f28;
        color: #f2f2f5;
        font-size: .95rem;
        cursor: pointer;
    }
    .li-btn.on {
        background: #f0234f;
        border-color: #f0234f;
        color: #fff;
        font-weight: 600;
    }
    .li-btn.danger {
        border-color: #6b1a2c;
        color: #ff6b88;
    }
    .li-note {
        margin: 8px 0 0;
        font-size: .8rem;
        opacity: .6;
        line-height: 1.4;
    }
    .li-toast {
        position: fixed;
        left: 50%;
        bottom: 104px;
        transform: translateX(-50%);
        background: #f2f2f5;
        color: #111;
        padding: 10px 16px;
        border-radius: 12px;
        font-size: .9rem;
        z-index: 1100;
        display: none;
        max-width: 90%;
        text-align: center;
    }
`;

document.head.appendChild(settingsStyle);

const backdrop = makeEl("div", "li-backdrop");

const panel = makeEl("div", "li-panel");

backdrop.appendChild(panel);

function makeSection(title) {

    const section = makeEl("div", "li-section");

    section.appendChild(makeEl("h3", "", title));

    panel.appendChild(section);

    return section;

}

function renderEverything() {

    habitsTracker.render();

    vitaminsTracker.render();

    renderWorkAll();

    renderMoney();

    renderAttendance();

    renderDebts();

    renderGoals();

    renderFitness();

    renderHome();

    renderReports();

    renderProfile();

    renderRecords();

}

// Header
const head = makeEl("div", "li-head");

head.appendChild(makeEl("h2", "", "Settings"));

const closeButton = makeEl("button", "li-close", "✕");

closeButton.type = "button";

head.appendChild(closeButton);

panel.appendChild(head);

// --- Profile ---
const profileSection = makeSection("Profile");

const nameInput = makeEl("input", "li-input");

nameInput.type = "text";
nameInput.placeholder = "your name";
nameInput.maxLength = 24;
nameInput.value = settings.name;

nameInput.addEventListener("input", () => {

    settings.name = nameInput.value;

    saveSettings();

    updateGreeting();

});

profileSection.appendChild(nameInput);

// --- Weekly view ---
const weeklySection = makeSection("Weekly view (Habits and Vitamins)");

const weeklyRow = makeEl("div", "li-row");

const rollingButton = makeEl("button", "li-btn", "Rolling 7 days");
const fixedButton = makeEl("button", "li-btn", "Sun – Sat");

rollingButton.type = "button";
fixedButton.type = "button";

function refreshWeekButtons() {

    rollingButton.classList.toggle("on", settings.weekMode === "rolling");

    fixedButton.classList.toggle("on", settings.weekMode === "fixed");

}

function setWeekMode(mode) {

    settings.weekMode = mode;

    saveSettings();

    refreshWeekButtons();

    renderEverything();

}

rollingButton.addEventListener("click", () => setWeekMode("rolling"));
fixedButton.addEventListener("click", () => setWeekMode("fixed"));

weeklyRow.appendChild(rollingButton);
weeklyRow.appendChild(fixedButton);

weeklySection.appendChild(weeklyRow);

weeklySection.appendChild(makeEl(
    "p",
    "li-note",
    "Rolling: 7 days ending on the day you tapped. " +
    "Sun – Sat: the whole week. Construction Work is always Sun – Sat."
));

refreshWeekButtons();

// --- Money ---
const moneySettingsSection = makeSection("Money");

moneySettingsSection.appendChild(makeEl(
    "p",
    "li-note",
    "Where should pay go when you save in Construction Work?"
));

const workWalletSelect = makeEl("select", "li-input");

workWalletSelect.style.marginTop = "8px";

function refreshWorkWalletSelect() {

    workWalletSelect.innerHTML = "";

    [
        { value: "", label: "Auto (unang wallet)" },
        { value: "off", label: "Huwag i-record" }
    ]
        .concat(wallets.map(w => ({ value: w.id, label: w.name })))
        .forEach(o => {

            const option = makeEl("option", "", o.label);

            option.value = o.value;

            workWalletSelect.appendChild(option);

        });

    workWalletSelect.value =
        settings.workWallet === "off" || walletById(settings.workWallet)
            ? settings.workWallet
            : "";

}

workWalletSelect.addEventListener("change", () => {

    settings.workWallet = workWalletSelect.value;

    saveSettings();

});

moneySettingsSection.appendChild(workWalletSelect);

const syncOldRow = makeEl("div", "li-row");

syncOldRow.style.marginTop = "10px";

const syncOldButton = makeEl("button", "li-btn", "Include past pay");

syncOldButton.type = "button";

syncOldRow.appendChild(syncOldButton);

moneySettingsSection.appendChild(syncOldRow);

moneySettingsSection.appendChild(makeEl(
    "p",
    "li-note",
    "Pay counts as income only when you mark the day " +
    "\"Received\". The button above adds " +
    "income for received days not yet in Transactions " +
    "(once per day, no duplicates)."
));

const workGasSelect = makeEl("select", "li-input");

workGasSelect.style.marginTop = "12px";

[
    ["on", "Record gas as an expense"],
    ["off", "Don't record gas (net only)"]
].forEach(([value, label]) => {

    const option = makeEl("option", "", label);

    option.value = value;

    workGasSelect.appendChild(option);

});

workGasSelect.value = settings.workGas === false ? "off" : "on";

workGasSelect.addEventListener("change", () => {

    settings.workGas = workGasSelect.value === "on";

    saveSettings();

    jobsData.list.forEach(job => {

        Object.keys(getJobLog(job.id)).forEach(key => syncWorkGas(key, job.id));

    });

    renderMoney();

    renderRecords();

    showToast("Gas updated");

});

moneySettingsSection.appendChild(workGasSelect);

syncOldButton.addEventListener("click", () => {

    const walletId = autoWorkWalletId();

    if (!walletId) {

        showToast("Auto-record of pay is off");

        return;
    }

    const pending = [];

    jobsData.list.forEach(job => {

        const log = getJobLog(job.id);

        Object.keys(log).forEach(key => {

            const record = log[key];

            if (
                record &&
                record.worked &&
                record.paid === true &&
                Number(record.pay) > 0 &&
                !transactions.some(t =>
                    t.source === "work" &&
                    t.workDate === key &&
                    workTxJob(t) === job.id
                )
            ) {
                pending.push({ jobId: job.id, key });
            }

        });

    });

    if (pending.length === 0) {

        showToast("Nothing to add");

        return;
    }

    const total = pending.reduce(
        (sum, item) => sum + (Number(getJobLog(item.jobId)[item.key].pay) || 0),
        0
    );

    if (!confirm(
        `This adds ${pending.length} income entries (${money(total)}) ` +
        `to the wallet \"${walletName(walletId)}\". Continue?`
    )) {
        return;
    }

    pending.forEach(item => syncWorkTransaction(item.key, item.jobId));

    renderMoney();

    renderRecords();

    showToast(`Added ${pending.length} pay entries ✓`);

});

// --- AI Food Scan ---
const aiSection = makeSection("AI Food Scan");

aiSection.appendChild(makeEl(
    "p",
    "li-note",
    "Uses free Google Gemini. The API key stays on your phone — not included in Export/backup."
));

const aiStatus = makeEl("p", "li-note");

const aiRow = makeEl("div", "li-row");

const aiKeyBtn = makeEl("button", "li-btn", "🔑 API key");
const aiRemoveBtn = makeEl("button", "li-btn", "Remove");

aiKeyBtn.type = "button";
aiRemoveBtn.type = "button";

aiRow.appendChild(aiKeyBtn);
aiRow.appendChild(aiRemoveBtn);

const aiModelInput = makeEl("input", "li-input");

aiModelInput.placeholder = "Model (optional) — leave blank for auto";
aiModelInput.style.marginTop = "8px";
aiModelInput.value = lsGet(GEMINI_MODEL_STORE);

function refreshAiStatus() {

    aiStatus.textContent = getGeminiKey()
        ? "Key saved ✓ (••••" + getGeminiKey().slice(-4) + ")"
        : "No key yet. Tap 🔑 API key.";

}

aiKeyBtn.addEventListener("click", () => openGeminiKeySheet(refreshAiStatus));

aiRemoveBtn.addEventListener("click", () => {

    lsSet(GEMINI_KEY_STORE, "");

    lsSet(GEMINI_MODEL_PICK, "");

    refreshAiStatus();

    showToast("Key removed");

});

aiModelInput.addEventListener("change", () => {

    lsSet(GEMINI_MODEL_STORE, aiModelInput.value.trim());

    showToast("Saved ✓");

});

aiSection.appendChild(aiStatus);
aiSection.appendChild(aiRow);
aiSection.appendChild(aiModelInput);

refreshAiStatus();

// --- Backup ---
const backupSection = makeSection("Backup");

const backupRow = makeEl("div", "li-row");

const exportButton = makeEl("button", "li-btn", "⬇ Export");
const importButton = makeEl("button", "li-btn", "⬆ Import");

exportButton.type = "button";
importButton.type = "button";

const fileInput = makeEl("input");

fileInput.type = "file";
fileInput.accept = "application/json,.json";
fileInput.style.display = "none";

backupRow.appendChild(exportButton);
backupRow.appendChild(importButton);

backupSection.appendChild(backupRow);
backupSection.appendChild(fileInput);

backupSection.appendChild(makeEl(
    "p",
    "li-note",
    "Includes habits, vitamins, construction work, money, attendance and settings. " +
    "Import replaces all data currently in the app."
));

exportButton.addEventListener("click", () => {

    const data = {};

    STORAGE_KEYS.forEach(key => {

        data[key] = localStorage.getItem(key);

    });

    const backup = {
        app: "locked-in",
        version: 14,
        exportedAt: new Date().toISOString(),
        data
    };

    const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = `locked-in-backup-${today}.json`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast("Backup exported ✓");

});

importButton.addEventListener("click", () => {

    fileInput.value = "";

    fileInput.click();

});

// Ginagawang { key: string|null } ang backup (v5 o luma, v4)
function normalizeBackup(parsed) {

    if (!parsed || typeof parsed !== "object") {
        throw new Error("Invalid backup");
    }

    // v5
    if (parsed.data && typeof parsed.data === "object") {

        const out = {};

        STORAGE_KEYS.forEach(key => {

            out[key] = typeof parsed.data[key] === "string"
                ? parsed.data[key]
                : null;

        });

        return out;
    }

    // v4 (habits + history + settings lang)
    if (
        Array.isArray(parsed.habits) &&
        parsed.history &&
        typeof parsed.history === "object"
    ) {

        const out = {};

        STORAGE_KEYS.forEach(key => { out[key] = null; });

        out.lockedInHabits = JSON.stringify(
            parsed.habits
                .filter(h => h && typeof h.name === "string")
                .map(h => ({ name: h.name, completed: Boolean(h.completed) }))
        );

        out.lockedInHistory = JSON.stringify(parsed.history);

        out.lockedInDate = typeof parsed.date === "string"
            ? parsed.date
            : today;

        if (parsed.settings && typeof parsed.settings === "object") {
            out.lockedInSettings = JSON.stringify(parsed.settings);
        }

        return out;
    }

    throw new Error("Invalid backup");

}

fileInput.addEventListener("change", () => {

    const file = fileInput.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {

        let backup;

        try {
        
        backup = normalizeBackup(JSON.parse(reader.result));

            // I-validate ang bawat laman
            STORAGE_KEYS.forEach(key => {

                if (backup[key] === null) return;

                if (DATE_KEYS.includes(key)) {

                    if (!isDateKey(backup[key])) throw new Error("Invalid date");

                } else {

                    JSON.parse(backup[key]);

                }

            });

            if (
                backup.lockedInHabits !== null &&
                !Array.isArray(JSON.parse(backup.lockedInHabits))
            ) {
                throw new Error("Invalid habits");
            }

        } catch (error) {

            showToast("Invalid backup file ✗");

            return;
        }

        if (!confirm(
            "This will replace all your current data " +
            "with the backup. Continue?"
        )) {
            return;
        }

        STORAGE_KEYS.forEach(key => {

            if (backup[key] === null) {

                localStorage.removeItem(key);

            } else {

                localStorage.setItem(key, backup[key]);

            }

        });

        location.reload();

    };

    reader.readAsText(file);

});

// --- Danger zone ---
const dangerSection = makeSection("Danger zone");

const dangerRow = makeEl("div", "li-row");

const resetHistoryButton = makeEl("button", "li-btn danger", "Reset history");
const resetWorkButton = makeEl("button", "li-btn danger", "Reset work log");
const resetMoneyButton = makeEl("button", "li-btn danger", "Reset money");
const resetAttendanceButton = makeEl("button", "li-btn danger", "Reset attendance");
const resetFitnessButton = makeEl("button", "li-btn danger", "Reset body");
const resetAllButton = makeEl("button", "li-btn danger", "Reset all");

resetHistoryButton.type = "button";
resetWorkButton.type = "button";
resetMoneyButton.type = "button";
resetAttendanceButton.type = "button";
resetFitnessButton.type = "button";
resetAllButton.type = "button";

dangerRow.appendChild(resetHistoryButton);
dangerRow.appendChild(resetWorkButton);
dangerRow.appendChild(resetMoneyButton);
dangerRow.appendChild(resetAttendanceButton);
dangerRow.appendChild(resetFitnessButton);
dangerRow.appendChild(resetAllButton);

dangerSection.appendChild(dangerRow);

dangerSection.appendChild(makeEl(
    "p",
    "li-note",
    "Reset history: clears past habits and vitamins " +
    "(the list stays). Reset work log: clears all " +
    "construction records (income stays in Transactions). " +
    "Reset money: clears transactions, wallets, budgets and debts. " +
    "Reset attendance: clears categories and attendance. " +
    "Reset body: clears calories, workouts, water and weight. " +
    "Reset all: clears everything except settings. " +
    "Export a backup first!"
));

resetHistoryButton.addEventListener("click", () => {

    if (!confirm("Delete habits and vitamins history? This can't be undone.")) {
        return;
    }

    habitsTracker.resetHistory();

    vitaminsTracker.resetHistory();

    renderRecords();

    showToast("History reset");

});

resetWorkButton.addEventListener("click", () => {

    if (!confirm("Delete ALL work records and pay for every job? This can't be undone.")) {
        return;
    }

    localStorage.removeItem("lockedInWork");

    localStorage.removeItem("lockedInJobLogs");

    location.reload();

});

resetMoneyButton.addEventListener("click", () => {

    if (!confirm("Delete ALL transactions, wallets, budgets and debts? This can't be undone.")) {
        return;
    }

    ["lockedInWallets", "lockedInTransactions", "lockedInBudgets", "lockedInDebts"]
        .forEach(key => localStorage.removeItem(key));

    location.reload();

});

resetAttendanceButton.addEventListener("click", () => {

    if (!confirm("Delete ALL categories and attendance records? This can't be undone.")) {
        return;
    }

    localStorage.removeItem("lockedInAttendance");

    location.reload();

});

resetFitnessButton.addEventListener("click", () => {

    if (!confirm("Delete ALL calories, workouts, weight and targets? This can't be undone.")) {
        return;
    }

    localStorage.removeItem("lockedInFitness");

    location.reload();

});

resetAllButton.addEventListener("click", () => {

    if (!confirm("Delete ALL habits, vitamins, work records and money? This can't be undone.")) {
        return;
    }

    if (!confirm("Are you really sure, Mr. President?")) {
        return;
    }

    STORAGE_KEYS
        .filter(key => key !== "lockedInSettings")
        .forEach(key => localStorage.removeItem(key));

    location.reload();

});

// ---------- Help and support: Send feedback, Privacy Policy, Terms of Use (all work offline except sending) ----------
const SUPPORT_EMAIL = "lockedin.supports@gmail.com";
const LEGAL_UPDATED = "January 2, 2027";

function legalPage(section, blocks) {
    blocks.forEach(([heading, text]) => {
        if (heading) {
            const h = makeEl("p", "li-note", heading);
            h.style.cssText = "font-weight:700;color:var(--white);margin-top:16px;font-size:.95rem";
            section.appendChild(h);
        }
        (Array.isArray(text) ? text : [text]).forEach(line => {
            const p = makeEl("p", "li-note", line);
            p.style.cssText = "line-height:1.6;margin-top:6px";
            section.appendChild(p);
        });
    });
}

// --- My story ---
const storySection = makeSection("My story");

legalPage(storySection, [
    ["Why I built LOCKED IN.", "In 2025, a friend and I made a plan: by 2026 we would each buy our dream scooter. When the year ended, neither of us could say where our money had gone. The year passed faster than we expected, and the dream stayed a dream."],
    [null, "That hurt, but it taught me something. Dreams rarely fail because we don't want them enough. They fail because we can't see where our time and money go."],
    [null, "So I built LOCKED IN. It's one place for the habits, work, money, food and training that shape a whole year. Every peso recorded, every habit checked, every day counted."],
    ["If you have a dream too", "Open Goals, write your dream, give it a number and a date, and add what you save. Small steps, tracked every day, really do add up."],
    [null, "Discipline today. Freedom tomorrow."],
    [null, "Clifford, the developer of LOCKED IN."]
]);

const storyBtn = makeEl("button", "primary-btn", "🎯 Set my own goal");
storyBtn.type = "button";
storyBtn.style.marginTop = "18px";
storyBtn.addEventListener("click", () => {
    closeSettings();
    showSection("goals");
    setTimeout(() => openGoalSheet(null), 120);
});
storySection.appendChild(storyBtn);

// --- User guide ---
const guideSection = makeSection("User guide");

const GUIDE = [
    ["🚀 Getting started", [
        "LOCKED IN is one place for your habits, vitamins, work, money, food, water, weight and workouts. Open the menu (☰ on a phone, the left panel on a laptop) to move between pages.",
        "Tap the big + button to add something new to the page you are on. Everything you enter is saved on this device, so the app works without internet.",
        "Tip: the Home page shows today at a glance, and you can choose the shortcuts on the bottom bar."
    ]],
    ["✅ My daily task", [
        "Add the habits you want to do each day, then tick them off. Your progress ring shows how much of today is done.",
        "Week, Month and Year show your average. A perfect day means every habit was done (100%), and a streak counts perfect days in a row."
    ]],
    ["💊 Daily Vitamins", [
        "Works like My daily task, but for your vitamins and supplements. Add each one and tick it when you take it."
    ]],
    ["💼 Jobs", [
        "Log each day you worked: the site or job, your pay and your gas cost. Jobs keeps your totals, days worked and average pay per day.",
        "Your earnings also appear in Reports."
    ]],
    ["🧾 Transactions", [
        "Record every income and expense with a category, a wallet and a date. Transfers move money between your wallets.",
        "The more honestly you record, the more useful your Balance and Reports become."
    ]],
    ["👛 Balance", [
        "Shows your wallets and your total money. The chart works like a trading chart: each candle is one day, week, month or year of your balance.",
        "Pinch (or use the mouse wheel) to zoom, drag to move, and tap a candle to read its numbers. Use 1D, 1W, 1M and 1Y to change the view, and ⤢ for full screen."
    ]],
    ["🤝 Debt", [
        "Track money you owe or are owed. Add payments as they happen, and the remaining amount updates for you."
    ]],
    ["🎯 Goals", [
        "Write your dream, set a target amount and an optional date, and add a photo. Tap Add savings whenever you save.",
        "With a date, the app shows about how much to save per month and per week. Goal savings are tracked separately and don't change your wallets."
    ]],
    ["🍽️ Calories, 💧 Water, ⚖️ Weight, 🏋️ Workout", [
        "Calories: log your meals. AI Food Scan can read a photo of your food. It needs your own free Gemini key, which you add in Settings > AI Food Scan. The key stays on this device only.",
        "Water: log what you drink against your daily goal. Weight: log your weight and watch the trend. Workout: log exercises with sets, reps and kg."
    ]],
    ["🗓️ My Attendance and 📚 All Records", [
        "My Attendance keeps a day-by-day record of your work days. All Records lets you look back at what you have saved in one place. To stop a category from showing in new months, open its menu and choose Hide. Old months keep their records, and you can choose Show again anytime. Delete removes it from every month."
    ]],
    ["📊 Reports", [
        "Overview compares the last week, month or year with the period before it. Below it, each chart shows one part of your life.",
        "You can copy or share a summary, or export a CSV file to open in a spreadsheet."
    ]],
    ["👁 Hide my money", [
        "Tap the eye button at the top to hide money on screen. In Settings you can choose which areas to hide and protect them with a PIN. Use it when someone is looking over your shoulder."
    ]],
    ["🔢 Why don't two numbers match?", [
        "Different pages can measure different things. For example, the Average on My daily task counts habits only, while the Overview in Reports counts habits and vitamins together, so it can be lower or higher.",
        "Also check the period (week, month or year), because each page follows the range you selected."
    ]],
    ["💾 Backup and moving to a new phone", [
        "Your data lives only on this device. It is not uploaded anywhere, so if you clear your browser data or change phones it is gone.",
        "Open Settings > Backup to export a file, and import it later on any device. Make a backup regularly, and always before clearing data."
    ]],
    ["📲 Install and offline", [
        "In Chrome, use Add to Home screen to install the app. It then opens like a normal app and works offline.",
        "After an update is published, wait a minute or two and open the app twice to get the new version."
    ]],
    ["🌐 Language", [
        "Open Settings → Language. English, Filipino, Cebuano, Spanish and Indonesian work right away. Other languages download once (internet needed) and are then saved on your device. Only menu words are translated; your own records stay as you typed them."
    ]],
    ["🆘 Need help?", [
        "Open Settings > Send feedback to report a problem or send a complaint. Settings also has the Privacy Policy and Terms of Use."
    ]]
];

const guideSearch = makeEl("input", "sheet-input");
guideSearch.type = "search";
guideSearch.placeholder = "Search the guide...";
guideSearch.style.cssText = "width:100%;margin:10px 0 6px;padding:12px 14px;border-radius:12px;border:1px solid var(--border);background:var(--card-light);color:var(--white);font:inherit";
guideSection.appendChild(guideSearch);

const guideItems = GUIDE.map(([title, lines]) => {
    const box = document.createElement("details");
    box.style.cssText = "margin-top:8px;border:1px solid var(--border);border-radius:14px;padding:12px 14px;background:var(--card-light)";
    const head = document.createElement("summary");
    head.textContent = title;
    head.style.cssText = "cursor:pointer;font-weight:700;color:var(--white);font-size:.92rem";
    box.appendChild(head);
    lines.forEach(line => {
        const p = makeEl("p", "li-note", line);
        p.style.cssText = "line-height:1.6;margin-top:8px";
        box.appendChild(p);
    });
    box.dataset.text = (title + " " + lines.join(" ")).toLowerCase();
    guideSection.appendChild(box);
    return box;
});

guideSearch.addEventListener("input", () => {
    const words = guideSearch.value.toLowerCase().split(/\s+/).filter(Boolean);
    guideItems.forEach(box => {
        const match = words.every(w => box.dataset.text.includes(w));
        box.style.display = match ? "" : "none";
        if (words.length && match) box.open = true;
        if (!words.length) box.open = false;
    });
});

// --- Send feedback / complaint ---
const feedbackSection = makeSection("Send feedback");

legalPage(feedbackSection, [[
    "Report a problem or send a complaint",
    "Tell us what went wrong or what we can do better. It opens your email app with the message ready. " +
    "Internet is needed to send it. Please don't include passwords or other private details."
]]);

const fbType = makeEl("select", "field");
["Complaint", "Bug / something isn't working", "Suggestion", "Other"].forEach(label => {
    const option = makeEl("option", "", label);
    option.value = label;
    fbType.appendChild(option);
});

const fbText = makeEl("textarea", "field");
fbText.rows = 6;
fbText.maxLength = 1500;
fbText.placeholder = "Write your message here (at least 10 characters)";
fbText.style.resize = "vertical";

const fbInfoLabel = makeEl("label", "li-note");
fbInfoLabel.style.cssText = "display:flex;gap:10px;align-items:center;margin:4px 0 12px";
const fbInfo = makeEl("input");
fbInfo.type = "checkbox";
fbInfo.checked = true;
fbInfoLabel.append(fbInfo, makeEl("span", "", "Include app info (version and phone browser) to help us fix it"));

const fbRow = makeEl("div", "li-row");
const fbSend = makeEl("button", "li-btn on", "✉ Send email");
const fbCopy = makeEl("button", "li-btn", "Copy message");
fbSend.type = "button";
fbCopy.type = "button";
fbRow.append(fbSend, fbCopy);

feedbackSection.append(fbType, fbText, fbInfoLabel, fbRow);
feedbackSection.appendChild(makeEl("p", "li-note", "Goes to: " + SUPPORT_EMAIL));

function feedbackBody() {
    let text = fbText.value.trim();
    if (fbInfo.checked) {
        text += "\n\n---\nApp: LOCKED IN. v2.9\nDate: " + today + "\nBrowser: " + navigator.userAgent;
    }
    return text;
}

function feedbackReady() {
    if (fbText.value.trim().length < 10) {
        showToast("Please write at least 10 characters");
        return false;
    }
    return true;
}

fbSend.addEventListener("click", () => {
    if (!feedbackReady()) return;
    if (navigator.onLine === false) {
        showToast("No internet connection. Connect and try again");
        return;
    }
    const subject = "LOCKED IN. feedback: " + fbType.value;
    location.href = "mailto:" + SUPPORT_EMAIL +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(feedbackBody());
});

fbCopy.addEventListener("click", () => {
    if (!feedbackReady()) return;
    const text = "To: " + SUPPORT_EMAIL + "\nSubject: LOCKED IN. feedback: " + fbType.value + "\n\n" + feedbackBody();
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
            () => showToast("Message copied ✓"),
            () => showToast("Couldn't copy"));
    } else {
        showToast("Couldn't copy");
    }
});

// --- Privacy Policy ---
const privacySection = makeSection("Privacy Policy");

legalPage(privacySection, [
    [null, "Last updated: " + LEGAL_UPDATED],
    ["The short version", "LOCKED IN. has no accounts and no ads. Your records stay on your own phone. The developer cannot see them and does not sell or share them. The app only counts visits and installs anonymously."],
    ["What the app stores on your device", "Your habits, vitamins, work and attendance records, money records (wallets, transactions, budgets, debts), savings goals and their pictures, attendance categories (including hidden ones), chart choices, your chosen language, calories, workouts, water and weight, your name and profile picture, your wallet logos and card colors, and your settings. All of it is saved in your browser's local storage on your phone or computer. Nothing is uploaded to a server by the app."],
    ["Anonymous usage count", "To know how many people use the app, it uses GoatCounter when you are online. A visit or install is counted, along with general details such as browser, operating system, screen size, referring site and approximate country. It uses no cookies. Your records, amounts, name and pictures are never sent."],
    ["Hide money and PIN", "If you use Hide money, your PIN and recovery answer are saved only on your device in a scrambled form. This hides amounts on the screen. It is not encryption, so someone with access to your phone, browser data or backup file may still read your records. Keep your phone locked."],
    ["Offline use", "The app keeps a copy of its own files on your device so it can open without internet. AI Food Scan, fonts and downloading a new language need a connection."],
    ["AI Food Scan (optional)", [
        "This works only if you choose to use it. When you scan food, the picture is sent directly from your phone to Google's Gemini service using your own API key. The developer does not receive the picture or the result.",
        "Google's own terms and privacy policy apply to that picture. On Google's free tier, Google may use submitted content to improve its products, so please don't scan pictures that show faces or private information.",
        "Your API key is saved only on your device. It is not included in backups."
    ]],
    ["Language (optional)", "English, Filipino, Cebuano, Spanish and Indonesian are built into the app. If you choose another language, the app sends only its own interface words (such as menu titles) to Google Translate, and to MyMemory if needed, to translate them. Your records, notes, names and pictures are never sent. This needs internet once; the result is then saved on your device. Those services have their own terms and privacy policies."],
    ["Chart settings", "The Balance chart remembers your choices (such as view and indicators) on your device only."],
    ["Fonts and hosting", "When you are online, the app loads its fonts from Google Fonts, so Google may receive your IP address. The app files are hosted on GitHub Pages, which may log normal web traffic such as your IP address."],
    ["Backups and exports", "When you use Export, a file with your data is created on your phone. Your PIN, profile picture, wallet logos, card colors and theme choice are not included. It is your responsibility to keep it safe and to be careful where you send it. The Reports CSV file contains your transaction notes as well."],
    ["Sending feedback", "If you use Send feedback, your email app sends the message from your email address. The developer will see your email address, your message, and the app info if you chose to include it. It is used only to reply and to improve the app."],
    ["Deleting your data", "You can delete records in Settings → Danger zone, or by clearing this site's data in your browser, or by removing the app. Because your data lives only on your device, deleted data cannot be recovered unless you made a backup."],
    ["Children", "This app is not meant for children under 13."],
    ["Changes", "If this policy changes, the new version will appear here with a new date."],
    ["Contact", "Questions? Use Settings → Send feedback, or email " + SUPPORT_EMAIL + "."]
]);

// --- Terms of Use ---
const termsSection = makeSection("Terms of Use");

legalPage(termsSection, [
    [null, "Last updated: " + LEGAL_UPDATED],
    ["Using the app", "By using LOCKED IN. you agree to these terms. The app is free and made for personal use."],
    ["Not professional advice", "The Balance chart and its indicators only display your own records. They are not market data, a prediction or investment advice. Calories, protein and other numbers are estimates only, and the AI Food Scan can be wrong. The money tools are for personal tracking and are not a bank, a payment service, or financial advice. Workout and body tracking is not medical advice. Please ask a doctor, dietitian or other professional when you need one."],
    ["Your data is your responsibility", "Your records are stored only on your device. If you clear your browser data, reset the app, change or lose your phone, your records can be lost. Please export a backup regularly."],
    ["Fair use", "Please use the app lawfully and don't try to break it, copy it as your own, or use it to harm others."],
    ["Savings goals and wallets", "Goals, wallets and transfers are records only. The app does not hold or move real money. Wallet and brand names, and any logos you upload, belong to their owners; LOCKED IN. is not connected with or endorsed by them. You are responsible for the pictures you add."],
    ["PIN", "Remember your PIN and recovery answer. The developer cannot see or reset them."],
    ["Third-party services", "AI Food Scan uses Google Gemini with your own API key. Language downloads use Google Translate and MyMemory. You are responsible for following their terms and for any limits or charges on your key. Translations are automatic and may contain mistakes; the English text is the reference version of these terms."],
    ["No warranty", "The app is provided \"as is\", without promises that it will be error-free or always available. Features may change or stop at any time."],
    ["Limit of liability", "To the extent allowed by law, the developer is not responsible for any loss or damage that comes from using the app, including lost data or wrong estimates."],
    ["Contact", "Questions or complaints? Use Settings → Send feedback, or email " + SUPPORT_EMAIL + "."]
]);

panel.appendChild(makeEl(
    "p",
    "li-note",
    "LOCKED IN. v2.9— Discipline today. Freedom tomorrow."
));

function openSettings() {

    showSettingsList();

    nameInput.value = settings.name;

    refreshWorkWalletSelect();

    refreshWeekButtons();

    backdrop.classList.add("open");

}

function closeSettings() {

    backdrop.classList.remove("open");

}

closeButton.addEventListener("click", closeSettings);

backdrop.addEventListener("click", event => {

    if (event.target === backdrop) closeSettings();

});

document.addEventListener("keydown", event => {

    if (event.key === "Escape") closeSettings();

});

document.body.appendChild(backdrop);
buildSettingsMenu();


// ========================================
// SERVICE WORKER
// ========================================

if ("serviceWorker" in navigator) {

    window.addEventListener("load", () => {

        navigator.serviceWorker.register("./sw.js")

            .then(() => {

                console.log(
                    "LOCKED IN: Offline support ready."
                );

            })

            .catch(error => {

                console.error(
                    "Service Worker Error:",
                    error
                );

            });

    });

}


// ---------- App feel: back button at walang zoom ----------
(function appShell() {
    // Isang history entry kada "layer" na bukas, plus isa para sa dashboard.
    // Idinadagdag ito habang may tap, para hindi laktawan ng browser.
    let skip = false;     // tayo mismo ang umatras sa history
    let closing = false;  // back button ang nagsasara ngayon

    const backdrops = () => document.querySelectorAll(".li-backdrop.open");
    const depth = () => (history.state && history.state.depth) || 0;

    const needed = () => 1 +
        (currentSectionId !== "home" ? 1 : 0) +
        (sidebar.classList.contains("open") ? 1 : 0) +
        backdrops().length +
        document.querySelectorAll(".li-backdrop.open .li-panel.sub").length;

    function sync() {
        if (skip) return;
        const want = needed();
        for (let n = depth(); n < want; n++) history.pushState({ depth: n + 1 }, "");
        // Sinara gamit ang X o Home: bawasan din ang history
        if (depth() > want) {
            skip = true;
            history.go(want - depth());
        }
    }

    document.addEventListener("click", () => {
        if (!closing) setTimeout(sync, 0);
    }, true);

    window.addEventListener("popstate", () => {
        if (skip) {
            skip = false;
            return;
        }

        const open = backdrops();
        const top = open[open.length - 1];
        closing = true;

        if (top) {
            const x = top.querySelector(".li-close");
            if (x) x.click();
            else top.classList.remove("open");
        } else if (sidebar.classList.contains("open")) {
            closeSidebar();
        } else if (currentSectionId !== "home") {
            showSection("home");
        }

        closing = false;
    });

    // iPhone pinch zoom
    ["gesturestart", "gesturechange"].forEach(type =>
        document.addEventListener(type, e => e.preventDefault(), { passive: false }));
})();


// ---------- Settings na parang FB ----------
function svgIcon(path) {
    const span = makeEl("span", "set-icon");
    span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
    return span;
}

function paintSettingsHero() {
    const pic = backdrop.querySelector(".set-pic");
    if (!pic) return;
    const name = settings.name.trim();
    let photo = "";
    try { photo = localStorage.getItem("lockedInPhoto") || ""; } catch (e) { /* ignore */ }
    pic.textContent = photo ? "" : (name || "L").charAt(0).toUpperCase();
    pic.style.backgroundImage = photo ? `url("${photo}")` : "";
    backdrop.querySelector(".set-name").textContent = name || "No name yet";
}

function showSettingsList() {
    panel.classList.remove("sub");
    panel.querySelectorAll(".li-section").forEach(x => x.classList.remove("shown"));
    head.querySelector("h2").textContent = "Settings";
    panel.scrollTop = 0;
    paintSettingsHero();
}

function buildSettingsMenu() {
    backdrop.classList.add("fb-settings");
    closeButton.textContent = "←";
    closeButton.setAttribute("aria-label", "Back");

    // Sa loob ng sub-page, ang back ay babalik muna sa listahan
    closeButton.addEventListener("click", event => {
        if (!panel.classList.contains("sub")) return;
        event.stopImmediatePropagation();
        showSettingsList();
    }, true);

    const menu = makeEl("div", "set-menu");

    const hero = makeEl("div", "set-hero");
    const wrap = makeEl("div", "set-picwrap");
    const camera = makeEl("button", "set-camera");
    camera.type = "button";
    camera.setAttribute("aria-label", "Change picture");
    camera.appendChild(svgIcon('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'));
    const picker = makeEl("input", "");
    picker.type = "file";
    picker.accept = "image/*";
    picker.hidden = true;
    picker.addEventListener("change", () => savePhoto(picker.files[0]));
    camera.addEventListener("click", () => picker.click());
    wrap.append(makeEl("div", "set-pic"), camera, picker);
    hero.append(wrap, makeEl("strong", "set-name"));
    menu.appendChild(hero);

    const info = {
        "Profile": ["Your account", "Your name", '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>'],
        "Weekly view (Habits and Vitamins)": ["Preferences", "Rolling or Sun – Sat", '<path d="M4 5h16v16H4zM4 10h16M8 3v4M16 3v4"/>'],
        "Money": ["Preferences", "Pay and gas", '<path d="M3 6h18v13H3zM16 12.5h2"/>'],
        "AI Food Scan": ["Preferences", "API key and model", '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M8 12h8"/>'],
        "Backup": ["Your data", "Export and import", '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'],
        "Danger zone": ["Your data", "Delete records", '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>'],
        "My story": ["About", "Why this app exists", '<path d="M12 21s-7-4.5-7-10a4 4 0 017-2.600A4 4 0 0119 11c0 5.500-7 10-7 10z"/>'],
        "User guide": ["Help and support", "How to use every part of the app", '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5M9 8h6M9 12h6"/>'],
        "Send feedback": ["Help and support", "Report a problem or complaint", '<path d="M3 5h18v14H3zM3 7l9 7 9-7"/>'],
        "Privacy Policy": ["Help and support", "How your data is handled", '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.500-1-8-4-8-9V6z"/>'],
        "Terms of Use": ["Help and support", "Rules for using the app", '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6"/>']
    };

    let group = "";
    panel.querySelectorAll(".li-section").forEach(section => {
        const title = section.querySelector("h3").textContent;
        const [label, sub, path] = info[title] || ["Other", "", '<circle cx="12" cy="12" r="8"/>'];
        if (label !== group) {
            group = label;
            menu.appendChild(makeEl("p", "set-group", label));
        }
        const row = makeEl("button", "set-row");
        row.type = "button";
        const text = makeEl("span", "set-text");
        const shortTitle = title.startsWith("Weekly") ? "Weekly view" : title;
        text.append(makeEl("b", "", shortTitle), makeEl("small", "", sub));
        row.append(svgIcon(path), text);
        row.addEventListener("click", () => {
            panel.classList.add("sub");
            section.classList.add("shown");
            head.querySelector("h2").textContent = shortTitle;
            panel.scrollTop = 0;
        });
        menu.appendChild(row);
    });

    head.after(menu);
    paintSettingsHero();
    nameInput.addEventListener("input", paintSettingsHero);
}

// Kulay ng card ayon sa pangalan ng wallet
function cardColor(name) {
    const n = String(name).toLowerCase();
    const known = [
        [/g-?cash/, "#0a6cff", "#0443a8"],
        [/maya/, "#12945a", "#06482c"],
        [/mari|seabank/, "#e8590c", "#9a2f05"],
        [/palawan/, "#7a9a01", "#3f5200"],
        [/cash/, "#0f8b8d", "#07484a"],
        [/ipon|saving/, "#7048e8", "#3b1f99"]
    ];
    const others = [["#c2255c", "#70102f"], ["#3b5bdb", "#1c2c7a"], ["#495057", "#212529"]];
    const hit = known.find(k => k[0].test(n));
    const [from, to] = hit ? [hit[1], hit[2]] : others[n.length % others.length];
    return `linear-gradient(135deg, ${from}, ${to})`;
}

function readMap(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; }
}

function saveMap(key, map) {
    try {
        localStorage.setItem(key, JSON.stringify(map));
        renderMoney();
    } catch (e) {
        showToast("Couldn't save, storage is full");
    }
}

// Badge ng card: unang letra, o sariling logo na in-upload ng user
function logoBadge(w) {
    const icon = readMap("lockedInWalletIcons")[w.id];
    const badge = makeEl("span", "bc-logo", icon ? "" : w.name.trim().charAt(0).toUpperCase());
    if (icon) badge.style.backgroundImage = `url("${icon}")`;
    return badge;
}

function pickLogo(w) {
    const picker = makeEl("input", "");
    picker.type = "file";
    picker.accept = "image/*";
    picker.addEventListener("change", () => {
        const file = picker.files[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 96;
            const size = Math.min(img.width, img.height);
            canvas.getContext("2d").drawImage(img,
                (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 96, 96);
            URL.revokeObjectURL(url);
            const icons = readMap("lockedInWalletIcons");
            icons[w.id] = canvas.toDataURL("image/png");
            saveMap("lockedInWalletIcons", icons);
        };
        img.onerror = () => showToast("Couldn't read the picture");
        img.src = url;
    });
    picker.click();
}

// Maliit na menu ng card (⋯)
function openCardMenu(w) {
    const back = makeEl("div", "li-backdrop open card-menu");
    const box = makeEl("div", "li-panel");
    const close = () => back.remove();

    const top = makeEl("div", "li-head");
    const x = makeEl("button", "li-close", "✕");
    x.type = "button";
    x.addEventListener("click", close);
    top.append(makeEl("h2", "", w.name), x);
    box.appendChild(top);

    const row = (path, label, action) => {
        const button = makeEl("button", "set-row");
        button.type = "button";
        button.append(svgIcon(path), makeEl("span", "", label));
        button.addEventListener("click", () => { close(); action(); });
        box.appendChild(button);
    };

    row('<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>', "Edit wallet", () => openWalletSheet(w));
    row('<path d="M4 5h16v14H4zM4 16l5-5 5 5 3-3 3 3"/>', "Change logo", () => pickLogo(w));

    if (readMap("lockedInWalletIcons")[w.id]) {
        row('<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>', "Remove logo", () => {
            const icons = readMap("lockedInWalletIcons");
            delete icons[w.id];
            saveMap("lockedInWalletIcons", icons);
        });
    }

    row('<path d="M4 8h14l-4-4M20 16H6l4 4"/>', "Transfer", () => openTransferSheet());

    box.appendChild(makeEl("p", "set-group", "Card color"));
    const swatches = makeEl("div", "swatches");
    ["#0a6cff", "#12945a", "#e8590c", "#d6336c", "#7048e8", "#0f8b8d", "#343a40"].forEach(color => {
        const dot = makeEl("button", "swatch");
        dot.type = "button";
        dot.style.background = color;
        dot.setAttribute("aria-label", "Color " + color);
        dot.addEventListener("click", () => {
            const colors = readMap("lockedInWalletColors");
            colors[w.id] = color;
            close();
            saveMap("lockedInWalletColors", colors);
        });
        swatches.appendChild(dot);
    });
    box.appendChild(swatches);

    back.appendChild(box);
    back.addEventListener("click", event => { if (event.target === back) close(); });
    document.body.appendChild(back);
}
