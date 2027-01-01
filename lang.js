// Wika ng app. Para magdagdag ng salita: English|Filipino|Cebuano|Español|Indonesia
(function () {
    const CODES = ["en", "fil", "ceb", "es", "id"];
    const ROWS = `
Language|Wika|Pinulongan|Idioma|Bahasa
Preferences|Mga kagustuhan|Mga gusto|Preferencias|Preferensi
Weekly view|Lingguhang view|Sinemana nga view|Vista semanal|Tampilan mingguan
Rolling or Sun – Sat|Huling 7 araw o Linggo – Sabado|Miaging 7 ka adlaw o Domingo – Sabado|Últimos 7 días o dom – sáb|7 hari terakhir atau Min – Sab
Pay and gas|Sahod at gas|Suweldo ug gas|Pago y gasolina|Gaji dan bensin
API key and model|API key at model|API key ug model|Clave API y modelo|Kunci API dan model
Theme|Tema|Tema|Tema|Tema
Dark|Madilim|Ngitngit|Oscuro|Gelap
What's new|Ano ang bago|Unsay bag-o|Novedades|Yang baru
Your data|Iyong data|Imong data|Tus datos|Datamu
Backup|Backup|Backup|Copia de seguridad|Cadangan
Export and import|I-export at i-import|I-export ug i-import|Exportar e importar|Ekspor dan impor
Danger zone|Delikadong bahagi|Delikadong bahin|Zona de peligro|Zona berbahaya
Delete records|Burahin ang mga record|Papasa ang mga rekord|Borrar registros|Hapus catatan
About|Tungkol dito|Mahitungod|Acerca de|Tentang
My story|Aking kuwento|Akong istorya|Mi historia|Ceritaku
Why this app exists|Bakit may app na ito|Nganong naay app nga ingon ani|Por qué existe esta app|Mengapa aplikasi ini ada
Help and support|Tulong at suporta|Tabang ug suporta|Ayuda y soporte|Bantuan dan dukungan
User guide|Gabay sa paggamit|Giya sa paggamit|Guía de uso|Panduan pengguna
How to use every part of the app|Paano gamitin ang bawat bahagi ng app|Unsaon paggamit sa matag bahin sa app|Cómo usar cada parte de la app|Cara memakai setiap bagian aplikasi
Send feedback|Magpadala ng feedback|Ipadala ang feedback|Enviar comentarios|Kirim masukan
Report a problem or complaint|Mag-report ng problema o reklamo|I-report ang problema o reklamo|Reportar un problema o queja|Laporkan masalah atau keluhan
Privacy Policy|Patakaran sa privacy|Palisiya sa privacy|Política de privacidad|Kebijakan privasi
How your data is handled|Paano hinahawakan ang data mo|Giunsa pagdumala ang imong data|Cómo se tratan tus datos|Cara datamu dikelola
Terms of Use|Mga tuntunin sa paggamit|Mga lagda sa paggamit|Términos de uso|Ketentuan penggunaan
Rules for using the app|Mga patakaran sa paggamit ng app|Mga lagda sa paggamit sa app|Reglas para usar la app|Aturan memakai aplikasi
MY JOURNEY|AKING PAGLALAKBAY|AKONG PANAW|MI CAMINO|PERJALANANKU
YOUR PERSONAL TRACKER|IYONG PERSONAL NA TRACKER|IMONG PERSONAL NGA TRACKER|TU REGISTRO PERSONAL|PELACAK PRIBADIMU
Become better.|Maging mas mahusay.|Mahimong mas maayo.|Mejora.|Jadi lebih baik.
Every single day.|Araw-araw.|Matag adlaw.|Cada día.|Setiap hari.
Small actions. Consistent progress. Build the person you want to become.|Maliliit na hakbang. Tuloy-tuloy na pag-unlad. Buuin ang taong gusto mong maging.|Gagmayng lakang. Padayon nga pag-uswag. Umola ang tawo nga gusto nimong mahimo.|Pequeñas acciones. Progreso constante. Sé quien quieres ser.|Langkah kecil. Kemajuan konsisten. Jadilah pribadi yang kamu inginkan.
DISCIPLINE TODAY. FREEDOM TOMORROW.|DISIPLINA NGAYON. KALAYAAN BUKAS.|DISIPLINA KARON. KAGAWASAN UGMA.|DISCIPLINA HOY. LIBERTAD MAÑANA.|DISIPLIN HARI INI. BEBAS ESOK.
MADE FOR GROWTH.|GAWA PARA SA PAG-UNLAD.|GIHIMO ALANG SA PAG-USWAG.|HECHO PARA CRECER.|DIBUAT UNTUK BERTUMBUH.
My daily task|Mga gawain ko araw-araw|Akong adlaw-adlaw nga buluhaton|Mis tareas diarias|Tugas harianku
My Attendance|Aking attendance|Akong attendance|Mi asistencia|Kehadiranku
Today|Ngayon|Karon|Hoy|Hari ini
This week|Ngayong linggo|Karong semanaha|Esta semana|Minggu ini
This month|Ngayong buwan|Karong bulana|Este mes|Bulan ini
Date|Petsa|Petsa|Fecha|Tanggal
Name|Pangalan|Ngalan|Nombre|Nama
Save|I-save|I-save|Guardar|Simpan
Clear|Burahin|Papasa|Borrar|Hapus
Money|Pera|Kwarta|Dinero|Uang
Money manager|Tagapamahala ng pera|Tigdumala sa kwarta|Gestor de dinero|Pengelola uang
Balance|Balanse|Balanse|Saldo|Saldo
Total balance|Kabuuang balanse|Kinatibuk-ang balanse|Saldo total|Total saldo
Budget|Badyet|Badyet|Presupuesto|Anggaran
Debt|Utang|Utang|Deuda|Utang
Expense|Gastos|Gasto|Gasto|Pengeluaran
Transfer|Ilipat|Ibalhin|Transferir|Transfer
Transactions|Mga transaksyon|Mga transaksyon|Movimientos|Transaksi
Goals|Mga layunin|Mga tumong|Metas|Tujuan
Weight|Timbang|Timbang|Peso|Berat badan
Water|Tubig|Tubig|Agua|Air
Food|Pagkain|Pagkaon|Comida|Makanan
Calories|Calories|Calories|Calorías|Kalori
Workout|Ehersisyo|Ehersisyo|Ejercicio|Olahraga
Wallet|Pitaka|Pitaka|Cartera|Dompet
Wallets|Mga pitaka|Mga pitaka|Carteras|Dompet
Category|Kategorya|Kategorya|Categoría|Kategori
Progress|Pag-unlad|Pag-uswag|Progreso|Kemajuan
Reports|Mga ulat|Mga taho|Informes|Laporan
Overview|Buod|Kinatibuk-an|Resumen|Ringkasan
Weekly Overview|Lingguhang buod|Sinemana nga kinatibuk-an|Resumen semanal|Ringkasan mingguan
Monthly Overview|Buwanang buod|Binulan nga kinatibuk-an|Resumen mensual|Ringkasan bulanan
Weekly Statistics|Lingguhang estadistika|Sinemana nga estadistika|Estadísticas semanales|Statistik mingguan
All Records|Lahat ng record|Tanang rekord|Todos los registros|Semua catatan
Work Records|Mga record sa trabaho|Mga rekord sa trabaho|Registros de trabajo|Catatan kerja
No record|Walang record|Walay rekord|Sin registro|Belum ada catatan
Partial|Bahagya|Bahin ra|Parcial|Sebagian
Scheduled|Nakaiskedyul|Naka-iskedyul|Programado|Terjadwal
Unpaid|Hindi pa bayad|Wala pa mabayri|Sin pagar|Belum dibayar
Received|Natanggap|Nadawat|Recibido|Diterima
Not yet|Hindi pa|Wala pa|Aún no|Belum
Quick add|Mabilis na dagdag|Paspas nga dugang|Añadir rápido|Tambah cepat
Pick a day|Pumili ng araw|Pagpili og adlaw|Elige un día|Pilih hari
Amount (₱)|Halaga (₱)|Kantidad (₱)|Monto (₱)|Jumlah (₱)
Note (optional)|Tala (opsyonal)|Nota (opsyonal)|Nota (opcional)|Catatan (opsional)
What should we call you?|Ano ang itatawag namin sa iyo?|Unsa may itawag namo nimo?|¿Cómo te llamamos?|Kami panggil kamu apa?
What is your dream?|Ano ang pangarap mo?|Unsa imong damgo?|¿Cuál es tu sueño?|Apa impianmu?`;
    let lang = "en";
    try { lang = localStorage.getItem("appLang") || "en"; } catch (e) { }
    let use = lang === "sys" ? (navigator.language || "en").split("-")[0] : lang;
    if (use === "tl") use = "fil";
    const col = Math.max(CODES.indexOf(use), 0);
    const norm = s => s.replace(/\s+/g, " ").trim();
    const rows = ROWS.trim().split("\n").map(r => r.split("|"));
    const cacheKey = code => "appLangText_" + code + "_" + rows.length;
    let online = null;
    if (!CODES.includes(use)) {
        try { online = JSON.parse(localStorage.getItem(cacheKey(use))); } catch (e) { }
    }
    const dict = new Map(rows.map((r, i) => [r[0].toLowerCase(), online ? online[i] : r[col]]));
    const done = new WeakMap();

    // Mga salita lang ng app ang ipinapadala, walang data ng user.
    // Isa-isang isinasalin ang bawat salita para hindi masira ang lahat kapag may pumalya.
    const GCODE = { zh: "zh-CN", he: "iw", jv: "jw", no: "no" };
    async function viaGoogle(text, target) {
        const res = await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&dt=t&tl=" + target + "&q=" + encodeURIComponent(text));
        if (!res.ok) throw new Error("HTTP " + res.status);
        const out = (await res.json())[0].map(x => x[0]).join("").trim();
        if (!out) throw new Error("empty");
        return out;
    }
    async function viaMyMemory(text, target) {
        const res = await fetch("https://api.mymemory.translated.net/get?langpair=" + encodeURIComponent("en|" + target) + "&q=" + encodeURIComponent(text));
        if (!res.ok) throw new Error("HTTP " + res.status);
        const out = ((await res.json()).responseData || {}).translatedText;
        if (!out || /MYMEMORY WARNING|INVALID/i.test(out)) throw new Error("limit");
        return out.trim();
    }
    async function download(code) {
        const target = GCODE[code] || code;
        const out = new Array(rows.length).fill("");
        let failed = 0, reason = "";
        let next = 0;
        async function worker() {
            while (next < rows.length) {
                const i = next++;
                const text = rows[i][0];
                try {
                    try { out[i] = await viaGoogle(text, target); }
                    catch (e) { reason = e.message; out[i] = await viaMyMemory(text, GCODE[code] || code); }
                } catch (e) {
                    reason = e.message;
                    failed++;
                    out[i] = text;          // English na lang para sa salitang ito
                }
            }
        }
        await Promise.all([1, 2, 3, 4, 5].map(worker));
        if (failed > rows.length / 2) throw new Error(reason || "failed");
        localStorage.setItem(cacheKey(code), JSON.stringify(out));
    }

    function tr(s) {
        // Panatilihin ang emoji o simbolo sa unahan (＋ Wallet, 📷 Scan)
        const m = norm(s).match(/^([^\p{L}₱]*)(.*)$/u);
        const hit = m && dict.get(m[2].toLowerCase());
        if (!hit) return null;
        const caps = m[2] === m[2].toUpperCase();
        const out = m[1] + (caps ? hit.toUpperCase() : hit);
        return out === norm(s) ? null : s.match(/^\s*/)[0] + out + s.match(/\s*$/)[0];
    }
    function walk(node) {
        if (node.nodeType === 3) {
            const p = node.parentElement;
            if (!p || p.closest("script,style,textarea,#langMenu") || done.get(node) === node.nodeValue) return;
            const t = tr(node.nodeValue);
            if (t === null) return;
            // Huwag baguhin ang value na sine-save
            if (p.tagName === "OPTION" && !p.hasAttribute("value")) p.value = p.textContent;
            done.set(node, t);
            node.nodeValue = t;
        } else if (node.nodeType === 1) {
            if (node.placeholder) { const t = tr(node.placeholder); if (t !== null) node.placeholder = t; }
            node.childNodes.forEach(walk);
        }
    }

    document.documentElement.lang = online ? use : CODES[col];

    const TOP = ["sys", "fil", "ceb", "en"];
    const OTHERS = "af am ar az be bg bn bs ca cs cy da de el es et eu fa fi fr ga gl gu ha he hi hr hu hy id ig is it ja jv ka kk km kn ko ky lo lt lv mk ml mn mr ms my ne nl no pa pl ps pt ro ru si sk sl so sq sr su sv sw ta te tg th tk tr uk ur uz vi xh yo zh zu".split(" ");

    // Pangalan ng wika sa sarili nitong salita
    function nameOf(code) {
        if (code === "sys") return "System default";
        if (code === "ceb") return "Cebuano";
        if (code === "fil") return "Filipino";
        try { return new Intl.DisplayNames([code], { type: "language" }).of(code); } catch (e) { return code; }
    }
    
    async function choose(code, mark) {
        const real = code === "sys" ? (navigator.language || "en").split("-")[0].replace(/^tl$/, "fil") : code;
        if (!CODES.includes(real) && !localStorage.getItem(cacheKey(real))) {
            mark.textContent = "…";
            try { await download(real); }
            catch (e) {
                mark.textContent = "";
                showToast("Couldn't download the language (" + (e && e.message ? e.message : "error") + "). Check your internet and try again.");
                return;
            }
        }
        try { localStorage.setItem("appLang", code); } catch (e) { }
        reloadClean();
    }

    // Bago mag-reload, ibalik sa unang history entry para hindi maipit ang Back button
    // pagkatapos. Ibinabalik din ang Settings pagkabukas ulit ng app.
    function reloadClean() {
        try { sessionStorage.setItem("reopenSettings", "1"); } catch (e) { }
        const depth = (history.state && history.state.depth) || 0;
        if (depth > 1) {
            let done = false;
            const go = () => { if (!done) { done = true; location.reload(); } };
            window.addEventListener("popstate", () => setTimeout(go, 30), { once: true });
            setTimeout(go, 700);
            history.go(1 - depth);
        } else {
            location.reload();
        }
    }

    function openMenu() {
        const rest = OTHERS.slice().sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
        window.listPopup(TOP.concat(rest).map(code => ({
            label: nameOf(code),
            right: code === lang ? "✓" : "",
            keep: true,
            onPick: mark => choose(code, mark)
        })));
    }

    // Row sa Settings, kapareho ng ibang row
    function addRow() {
        const menu = document.querySelector(".set-menu");
        if (!menu) return;
        const row = document.createElement("button");
        row.type = "button";
        row.className = "set-row";
        const icon = svgIcon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>');
        const text = document.createElement("span");
        text.className = "set-text";
        text.innerHTML = "<b>Language</b><small></small>";
        text.querySelector("small").textContent = nameOf(lang);
        row.append(icon, text);
        row.onclick = openMenu;
        const data = [...menu.querySelectorAll(".set-group")].find(g => g.textContent === "Your data");
        menu.insertBefore(row, data || null);
    }

    function reopenSettings() {
        let flag = null;
        try { flag = sessionStorage.getItem("reopenSettings"); sessionStorage.removeItem("reopenSettings"); } catch (e) { }
        if (!flag || typeof openSettings !== "function") return;
        setTimeout(() => {
            openSettings();
            // para magdagdag ng history entry at gumana ang Back
            document.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        }, 150);
    }

    function start() {
        addRow();
        reopenSettings();
        if (!col && !online) return;
        walk(document.body);
        new MutationObserver(list => list.forEach(m =>
            m.type === "characterData" ? walk(m.target) : m.addedNodes.forEach(walk)
        )).observe(document.body, { childList: true, subtree: true, characterData: true });
    }
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start);
})();
