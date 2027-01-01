// Anonymous na bilang ng gumagamit (GoatCounter). Walang record o pera na ipinapadala.
(function () {
    if (location.hostname !== "artmac347.github.io") return;
    window.goatcounter = { path: "/my.tracker/" };

    const s = document.createElement("script");
    s.async = true;
    s.src = "https://gc.zgo.at/count.js";
    s.dataset.goatcounter = "https://lockedinapps.goatcounter.com/count";
    document.head.appendChild(s);

    // Android / Chrome lang ang nagpapaalam kapag na-install
    window.addEventListener("appinstalled", () => {
        if (window.goatcounter.count) window.goatcounter.count({ path: "install", event: true });
    });
})();
