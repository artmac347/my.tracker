// Pinapalitan ang emoji ng app ng sariling line icons
window.addEventListener("load", () => {
    // [mga emoji, guhit ng icon]
    const SET = [
        ["⚙", "M10.300 3h3.400l.5 2.600 1.8.8 2.200-1.500 2.400 2.400-1.500 2.200.8 1.800 2.600.5v3.400l-2.600.5-.8 1.8 1.500 2.200-2.400 2.400-2.200-1.500-1.8.8-.5 2.600h-3.400l-.5-2.600-1.8-.8-2.200 1.5-2.400-2.4 1.500-2.200-.8-1.8-2.600-.5v-3.400l2.600-.5.8-1.8-1.500-2.200 2.400-2.4 2.2 1.5 1.8-.8zM12 9a3 3 0 100 6 3 3 0 000-6z"],
        ["🐾", "M12 13c3 0 5 3 5 5s-2 2-5 1c-3 1-5 1-5-1s2-5 5-5zM5 10h.1M9 6h.1M15 6h.1M19 10h.1"],
        ["🏍", "M5 14a3 3 0 100 6 3 3 0 000-6zM19 14a3 3 0 100 6 3 3 0 000-6zM5 17l4-7h5l5 7M13 6h3l1 4"],
        ["⛽", "M4 21V4h10v17M3 21h12M6 7h6v4H6zM14 10h3v7a2 2 0 003 0V8l-3-3"],
        ["🚌", "M5 4h14v13H5zM5 11h14M8 17v3M16 17v3M8 14h.1M16 14h.1"],
        ["🤝", "M3 8l4-3 5 3 5-3 4 3v7l-4 2-5 4-5-4-4-2zM12 8l-3 4 3 1 3-2 4 4"],
        ["💸", "M3 10h13v10H3zM9.500 13v4M14 10l7-7M15 3h6v6"],
        ["👨", "M8 10a3 3 0 100-6 3 3 0 000 6zM17 11a2 2 0 100-4 2 2 0 000 4zM2 20c0-7 12-7 12 0M15 14c4-1 7 2 7 6"],
        ["❤", "M12 20C2 13 3 5 8 5c2 0 4 2 4 3 0-1 2-3 4-3 5 0 6 8-4 15z"],
        ["🎓", "M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6"],
        ["👕", "M8 4l-6 4 3 4 2-1v9h10v-9l2 1 3-4-6-4c-1 3-7 3-8 0z"],
        ["💻", "M5 5h14v11H5zM2 20h20l-2-4H4z"],
        ["📺", "M3 7h18v13H3zM8 3l4 4 4-4M10 11l5 3-5 3z"],
        ["🔑", "M8 14a4 4 0 100-8 4 4 0 000 8zM11 12l9 9M16 17l3-3"],
        ["🥬", "M5 9h14l-1 12H6zM9 9c0-7 6-7 6 0M12 13v4"],
        ["🥤", "M6 8h12l-2 13H8zM5 8h14M12 8l2-6h4"],
        ["🚰", "M3 7h9a6 6 0 016 6v1h-4v-1a2 2 0 00-2-2H3zM8 7V3M5 3h6M16 18v3"],
        ["🧴", "M9 10h6l2 3v8H7v-8zM10 10V6h4v4M10 6V3H7"],
        ["🙏", "M12 3v18M6 8h12"],
        ["🎉", "M3 21l5-13 8 8zM14 3v3M18 6l3-3M18 11h4"],
        ["🏦", "M3 9l9-6 9 6zM5 10v8M10 10v8M14 10v8M19 10v8M3 21h18"],
        ["🛠🧰", "M3 8h18v12H3zM9 8V5h6v3M3 13h18M10 13v3h4v-3"],
        ["⭐", "M12 3l2.800 6 6.200.8-4.500 4.400 1.200 6.300-5.700-3.100-5.700 3.100 1.200-6.300L3 9.800 9.200 9z"],
        ["🏆", "M7 4h10v5a5 5 0 01-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 14v4M8 21h8v-3H8z"],
        ["📈", "M3 17l6-6 4 4 8-8M15 7h6v6"],
        ["🎄", "M12 3l5 6h-2l4 6h-3l3 4H5l3-4H5l4-6H7zM12 19v3"],
        ["↩", "M9 5L4 10l5 5M4 10h10a6 6 0 010 12"],
        ["🤲", "M3 13l5 2h5c2 0 2 3 0 3H9M13 16l6-3c3-1 3 2 1 3l-7 5-10-3M12 3v6M9 6h6"],
        ["🪙", "M12 3a9 9 0 100 18 9 9 0 000-18zM9 15l6-6M9 9h.1M15 15h.1"],
        ["🏠🏡", "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"],
        ["✅✔✓", "M4 4h16v16H4zM8 12l3 3 5-6"],
        ["💼🧰", "M3 8h18v12H3zM9 8V5h6v3M3 13h18"],
        ["💊", "M9 4l11 11a4 4 0 01-5 5L4 9a4 4 0 015-5zM8 13l5-5"],
        ["🧾📋", "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"],
        ["👛👝💰", "M3 7h18v12H3zM3 7l13-3v3M16 13h2"],
        ["💵💸🪙", "M3 6h18v12H3zM12 9a3 3 0 100 6 3 3 0 000-6z"],
        ["🤝🔁⇄", "M4 8h14l-4-4M20 16H6l4 4"],
        ["🍽🍚🍲🥬🥩🐟🍜", "M7 3v8M4 3v5a3 3 0 006 0V3M7 11v10M17 3c-3 3-3 9 0 10v8"],
        ["🏋", "M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10"],
        ["⚖", "M4 4h16v16H4zM8 10a5 5 0 018 0M12 10l2-2"],
        ["💧🚰🥤🧴", "M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"],
        ["📊📈", "M5 20V11M12 20V4M19 20v-6"],
        ["👤", "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-6 15-6 16 0"],
        ["🎯🏆⭐", "M12 3a9 9 0 100 18 9 9 0 000-18zM12 8a4 4 0 100 8 4 4 0 000-8z"],
        ["📅🗓📆", "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4"],
        ["⚙🔧🛠", "M14 6a4 4 0 005 5l-9 9-4-4 9-9zM14 6l3-3"],
        ["📷", "M4 8h3l2-3h6l2 3h3v11H4zM12 10a3 3 0 100 6 3 3 0 000-6z"],
        ["🚌⛽🏍", "M5 4h14v13H5zM5 11h14M8 17v3M16 17v3"],
        ["📱📲", "M7 3h10v18H7zM11 18h2"],
        ["💡⚡", "M13 3L5 14h6l-1 7 8-11h-6z"],
        ["🛒🏪🏷", "M3 4h3l2 11h10l3-8H7M9 20h.1M17 20h.1"],
        ["🎮📺💻", "M3 5h18v12H3zM8 21h8M12 17v4"],
        ["📡🌐", "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c4 5 4 13 0 18M12 3c-4 5-4 13 0 18"],
        ["🎁🎀🎉🎄", "M4 10h16v11H4zM3 7h18v3H3zM12 7v14M12 7C7 7 7 2 12 7c5-5 5 0 0 0"],
        ["🔑🔒", "M5 11h14v10H5zM8 11V7a4 4 0 018 0v4"],
        ["👁", "M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 9a3 3 0 100 6 3 3 0 000-6z"],
        ["✏📝", "M4 20h4L19 9l-4-4L4 16z"],
        ["🔥", "M12 3c1 5 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-6 1 2 2 2 2 2z"],
        ["✦🎓👕🐾🙏❤🤲↩🏦👨", "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"]
    ];
    const emoji = /^(\s*)(\p{Extended_Pictographic}|[✓✔✦⇄↩])(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?)*\s*/u;

    function swap(node) {
        const el = node.parentElement;
        if (!el || el.closest("script,style,textarea,.li-toast")) return;
        const m = node.nodeValue.match(emoji);
        if (!m) return;
        const hit = SET.find(s => s[0].includes(m[2]));
        if (!hit) return; // hindi kilala (hal. emoji sa note mo): hayaan
        const rest = node.nodeValue.slice(m[0].length);
        if (el.tagName === "OPTION") {
            if (el.hasAttribute("value")) node.nodeValue = rest;
            return;
        }
        const span = document.createElement("span");
        span.className = "ic";
        span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${hit[1]}"/></svg>`;
        el.insertBefore(span, node);
        node.nodeValue = rest;
    }
    function scan(root) {
        if (root.nodeType === 3) return swap(root);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const list = [];
        while (walker.nextNode()) list.push(walker.currentNode);
        list.forEach(swap);
    }

    const css = document.createElement("style");
    css.textContent = `.ic{display:inline-flex;vertical-align:-.15em;margin-right:.35em}
    .ic svg{width:1.15em;height:1.15em}.ic:last-child{margin-right:0}`;
    document.head.appendChild(css);

    scan(document.body);
    new MutationObserver(changes => changes.forEach(c => {
        if (c.type === "characterData") swap(c.target);
        else c.addedNodes.forEach(scan);
    })).observe(document.body, { childList: true, subtree: true, characterData: true });
});
