// Laptop helper: the side menu stays open on wide screens, so keep its numbers fresh.
(function () {
    var wide = window.matchMedia ? matchMedia("(min-width: 900px)") : { matches: false };
    var timer;
    function refresh() {
        if (!wide.matches || typeof refreshSidebar !== "function") return;
        try { refreshSidebar(); } catch (e) { /* ignore */ }
    }
    function later() { clearTimeout(timer); timer = setTimeout(refresh, 150); }
    window.addEventListener("load", function () {
        refresh();
        ["click", "change", "submit", "keyup"].forEach(function (t) { document.addEventListener(t, later, true); });
        if (wide.addEventListener) wide.addEventListener("change", refresh);
    });
})();
