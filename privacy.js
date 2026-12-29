// PIN at pagtago ng pera kada bahagi ng app
document.addEventListener("DOMContentLoaded", () => {
    const AREAS = { balance: "Balance & wallets", transactions: "Transactions", work: "Jobs / Work", debt: "Debt" };
    const MASK = "₱•••••";
    const MONEY = /[−+-]?₱\s?\d[\d,]*(\.\d+)?/g;
    const real = new WeakMap();

    const read = (k, f) => { try { return localStorage.getItem(k) || f; } catch (e) { return f; } };
    const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { showToast("Couldn't save"); } };
    let hidden = read("lockedInHiddenAreas", "").split(",").filter(a => AREAS[a]);
    // Dating "itago lahat" na setting
    if (moneyHidden) hidden = Object.keys(AREAS);
    moneyHidden = false;
    write("lockedInHideMoney", "0");
    write("lockedInHiddenAreas", hidden.join(","));

    const hash = pin => {
        let h = 2166136261;
        for (const c of "li:" + pin) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
        return String(h);
    };

    // Mga wallet na laging kita; kung wala pang pinili, "Cash"
    const shownWallets = () => {
        const saved = read("lockedInShownWallets", null);
        return saved !== null ? saved.split(",") : wallets.filter(w => /^cash$/i.test(w.name.trim())).map(w => String(w.id));
    };

    const areaOf = text => /debt|utang/i.test(text) ? "debt"
        : /work|job/i.test(text) ? "work"
        : /trans/i.test(text) ? "transactions"
        : /balance|wallet/i.test(text) ? "balance" : "";

    // Aling bahagi ang pinanggalingan ng numero
    function isHidden(el) {
        if (!hidden.length) return false;
        const card = el.closest(".bank-card[data-wallet]");
        if (card && shownWallets().includes(card.dataset.wallet)) return false;
        const panel = el.closest("[data-panel]");
        const item = el.closest(".sb-item");
        const area = areaOf(panel ? panel.dataset.panel : item ? item.textContent : "");
        // Home, Reports, atbp. ay pinagsamang total: itago kapag may nakatago
        return area ? hidden.includes(area) : true;
    }

    function mask() {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            const el = node.parentElement;
            if (!el || el.closest("script,style,.pin-sheet")) continue;
            const saved = real.get(node);
            const original = saved && node.nodeValue === saved.shown ? saved.original : node.nodeValue;
            const shown = isHidden(el) ? original.replace(MONEY, MASK) : original;
            if (shown !== original) real.set(node, { original, shown });
            if (shown !== node.nodeValue) node.nodeValue = shown;
        }
        // Money fields lang ang tinatakpan (may ₱ sa label o placeholder).
        // Hindi kasali ang kanin/kcal/kg/sets/reps/ml, atbp.
        document.querySelectorAll(".li-panel input[inputmode=decimal]").forEach(input => {
            if (input.dataset.seen) return;
            input.dataset.seen = "1";
            const label = input.closest(".sheet-field");
            const text = (label ? label.textContent : "") + " " + (input.placeholder || "");
            if (hidden.length && input.value && text.includes("₱")) {
                input.type = "password";
                input.autocomplete = "off";
            }
        });
    }

    function sheet(title) {
        const back = makeEl("div", "li-backdrop open card-menu pin-sheet");
        const box = makeEl("div", "li-panel");
        const head = makeEl("div", "li-head");
        const x = makeEl("button", "li-close", "✕");
        x.type = "button";
        x.addEventListener("click", () => back.remove());
        head.append(makeEl("h2", "", title), x);
        box.appendChild(head);
        back.appendChild(box);
        document.body.appendChild(back);
        return { back, box };
    }

    function ask(title, placeholder, isPin, done) {
        const { back, box } = sheet(title);
        const input = makeEl("input", "field");
        input.type = isPin ? "password" : "text";
        if (isPin) { input.inputMode = "numeric"; input.maxLength = 6; }
        input.placeholder = placeholder;
        const ok = makeEl("button", "primary-btn", "OK");
        ok.type = "button";
        ok.addEventListener("click", () => {
            const value = input.value.trim();
            if (isPin && !/^\d{4,6}$/.test(value)) return showToast("Enter 4 to 6 digits");
            if (!value) return showToast("Please type something");
            back.remove();
            done(value);
        });
        box.append(input, ok);
        input.focus();
        return box;
    }

    const answerHash = text => hash(text.toLowerCase().replace(/\s+/g, " "));

    const setRecovery = then => ask("Recovery question", "e.g. Name of your first pet?", false, question =>
        ask(question, "Your answer (remember this)", false, answer => {
            write("lockedInPinQuestion", question);
            write("lockedInPinAnswer", answerHash(answer));
            showToast("Recovery saved ✓");
            then();
        }));

    const newPin = then => ask("Create a PIN", "4 to 6 digits", true, first =>
        ask("Repeat the PIN", "4 to 6 digits", true, second => {
            if (first !== second) return showToast("PINs don't match");
            write("lockedInPin", hash(first));
            then();
        }));

    function forgotPin(then) {
        const question = read("lockedInPinQuestion", "");
        if (!question) return showToast("No recovery question was set");
        ask(question, "Your answer", false, answer => {
            if (answerHash(answer) !== read("lockedInPinAnswer", "")) return showToast("Wrong answer");
            newPin(then);
        });
    }

    function checkPin(then) {
        const box = ask("Enter your PIN", "4 to 6 digits", true, pin => {
            if (hash(pin) !== read("lockedInPin", "")) return showToast("Wrong PIN");
            then();
        });
        const forgot = makeEl("button", "set-row", "Forgot PIN?");
        forgot.type = "button";
        forgot.addEventListener("click", () => {
            box.parentElement.remove();
            forgotPin(then);
        });
        box.appendChild(forgot);
    }

    function setHidden(list) {
        hidden = list;
        write("lockedInHiddenAreas", list.join(","));
        mask();
        openMenu();
    }

    // Isara ang lumang menu bago magbukas ulit
    function openMenuAgain() {
        document.querySelectorAll(".pin-sheet").forEach(el => el.remove());
        openMenu();
    }

    function openMenu() {
        const { box } = sheet("Hide money");
        const close = () => box.parentElement.remove();
        const current = areaOf(document.getElementById("sectionTitle").textContent);

        // Ang bahaging kinaroroonan mo ang nasa unahan
        Object.keys(AREAS)
            .sort((a, b) => (b === current) - (a === current))
            .forEach(area => {
                const on = hidden.includes(area);
                const row = makeEl("button", "set-row", `${on ? "🔒" : "👁"}  ${AREAS[area]}: ${on ? "Hidden" : "Visible"}`);
                row.type = "button";
                row.addEventListener("click", () => {
                    close();
                    const show = () => setHidden(hidden.filter(a => a !== area));
                    const hide = () => setHidden([...hidden, area]);
                    if (on && read("lockedInPin", "")) checkPin(show);
                    else if (on) show();
                    else if (read("lockedInPin", "")) hide();
                    else newPin(() => { hide(); setRecovery(openMenuAgain); });
                });
                box.appendChild(row);
            });

        if (hidden.includes("balance")) {
            wallets.forEach(w => {
                const id = String(w.id);
                const shown = shownWallets().includes(id);
                const row = makeEl("button", "set-row", `${shown ? "👁" : "🔒"}  Wallet ${w.name}: ${shown ? "Visible" : "Hidden"}`);
                row.type = "button";
                row.addEventListener("click", () => {
                    const toggle = () => {
                        const list = shownWallets().filter(x => x !== id);
                        if (!shown) list.push(id);
                        write("lockedInShownWallets", list.join(","));
                        mask();
                        openMenuAgain();
                    };
                    close();
                    if (!shown && read("lockedInPin", "")) checkPin(toggle);
                    else toggle();
                });
                box.appendChild(row);
            });
        }

        if (read("lockedInPin", "")) {
            const recovery = makeEl("button", "set-row", "❓  Set recovery question");
            recovery.type = "button";
            recovery.addEventListener("click", () => {
                close();
                checkPin(() => setRecovery(openMenuAgain));
            });
            box.appendChild(recovery);

            const change = makeEl("button", "set-row", "🔑  Change PIN");
            change.type = "button";
            change.addEventListener("click", () => {
                close();
                checkPin(() => newPin(() => showToast("PIN changed ✓")));
            });
            box.appendChild(change);
        }
    }

    const eye = document.querySelector(".eye-btn");
    eye.addEventListener("click", event => {
        event.stopImmediatePropagation();
        openMenu();
    }, true);

    new MutationObserver(mask).observe(document.body, { childList: true, subtree: true, characterData: true });
    if (typeof showSection === "function") showSection(read("lockedInTab", "home"));
    mask();
});