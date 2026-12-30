// Opening animation (works offline and online). Runs every time the app is opened.
// Tap anywhere to skip. Add <script src="splash.js"></script> as the FIRST script in <head>.
(function () {
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var MIN = reduce ? 500 : 2000;     // shortest time the splash stays (ms)
    var MAX = 4500;                    // safety: never stay longer than this
    var start = Date.now();

    var css = [
        "#liSplash{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;",
        "background:radial-gradient(circle at 50% 38%,#2a0a12 0,#0d0709 55%,#040405 100%);color:#fff;",
        "font-family:'Space Grotesk','DM Sans',system-ui,sans-serif;transition:opacity .55s ease,transform .55s ease;overflow:hidden}",
        "#liSplash.out{opacity:0;transform:scale(1.06);pointer-events:none}",
        "#liSplash .sl{position:absolute;width:140%;height:90px;left:-20%;background:linear-gradient(90deg,transparent,rgba(237,37,78,.20),transparent);transform:rotate(-35deg);opacity:0;animation:liSweep 1.6s ease-out .2s forwards}",
        "#liSplash .sl.b{animation-delay:.55s;top:62%}",
        "#liSplash .sl.a{top:18%}",
        "#liSplash .logo{position:relative;width:132px;height:132px;opacity:0;transform:scale(.5) rotate(-12deg);animation:liPop .8s cubic-bezier(.2,1.3,.4,1) .1s forwards}",
        "#liSplash .logo::before{content:'';position:absolute;inset:-26px;border-radius:50%;background:radial-gradient(circle,rgba(237,37,78,.55),transparent 65%);animation:liPulse 1.8s ease-in-out .9s infinite}",
        "#liSplash .logo img{position:relative;width:100%;height:100%;border-radius:30px;box-shadow:0 12px 40px rgba(237,37,78,.35)}",
        "#liSplash h1{font-size:30px;letter-spacing:5px;font-weight:700;display:flex;margin:0}",
        "#liSplash h1 span{opacity:0;transform:translateY(16px);animation:liLetter .5s ease forwards}",
        "#liSplash h1 .ld{color:#ed254e}",
        "#liSplash p{margin:0;font-size:10px;letter-spacing:3px;color:#9298a6;opacity:0;animation:liFade .7s ease 1.2s forwards}",
        "#liSplash .bar{width:150px;height:3px;border-radius:9px;background:rgba(255,255,255,.1);overflow:hidden;opacity:0;animation:liFade .4s ease .5s forwards}",
        "#liSplash .bar i{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#c4143a,#ff2d55,#ff7a92);animation:liBar " + (MIN / 1000 - 0.3) + "s ease-in-out .3s forwards}",
        "@keyframes liPop{to{opacity:1;transform:scale(1) rotate(0)}}",
        "@keyframes liPulse{0%,100%{opacity:.55;transform:scale(.92)}50%{opacity:1;transform:scale(1.08)}}",
        "@keyframes liLetter{to{opacity:1;transform:none}}",
        "@keyframes liFade{to{opacity:1}}",
        "@keyframes liBar{to{width:100%}}",
        "@keyframes liSweep{0%{opacity:0;transform:translateX(-30%) rotate(-35deg)}30%{opacity:1}100%{opacity:0;transform:translateX(30%) rotate(-35deg)}}",
        "@media (prefers-reduced-motion:reduce){#liSplash *,#liSplash::before{animation-duration:.01s!important;animation-delay:0s!important}}"
    ].join("");

    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    var el = document.createElement("div");
    el.id = "liSplash";
    var letters = "LOCKED IN".split("").map(function (c, i) {
        return '<span style="animation-delay:' + (0.55 + i * 0.07).toFixed(2) + 's">' + (c === " " ? "&nbsp;" : c) + "</span>";
    }).join("") + '<span class="ld" style="animation-delay:1.2s">.</span>';
    el.innerHTML =
        '<div class="sl a"></div><div class="sl b"></div>' +
        '<div class="logo"><img src="icon.svg" alt=""></div>' +
        "<h1>" + letters + "</h1>" +
        "<p>DISCIPLINE TODAY. FREEDOM TOMORROW.</p>" +
        '<div class="bar"><i></i></div>';
    document.documentElement.appendChild(el);

    var closed = false;
    function close() {
        if (closed) return;
        closed = true;
        el.classList.add("out");
        setTimeout(function () { el.remove(); style.remove(); }, 650);
    }
    function tryClose() {
        var wait = MIN - (Date.now() - start);
        setTimeout(close, wait > 0 ? wait : 0);
    }

    el.addEventListener("click", close); // tap to skip
    if (document.readyState === "complete") tryClose();
    else window.addEventListener("load", tryClose);
    setTimeout(close, MAX);
})();
