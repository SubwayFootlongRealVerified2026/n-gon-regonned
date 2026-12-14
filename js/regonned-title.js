// regonned-title.js - N-Gon Re-Gonned: title page additions
//   - "re-gonned" under the n-gon logo
//   - credit: mod by red lily (with a little lily), based on n-gon by Ross Landgreen
//   - a random time of day and scenery every time the game opens
//   - mod notes in the "about" and "updates" menus
// Needs to load AFTER index.html's title.js and daylight.js. Nothing in the original files is changed.
;(function () {
    "use strict"
    const SETTINGS = {
        MOD_NAME: "re-gonned",
        MOD_AUTHOR: "red lily",
        VERSION: "v0.1",
        RANDOM_TIME_OF_DAY: true,
        ABOUT_NOTES: true,
        UPDATE_NOTES: true,
    }
    const splash = document.getElementById("splash")
    if (!splash || document.getElementById("regonned-title")) return
    const NS = "http://www.w3.org/2000/svg"
    const el = (name, attrs = {}, text) => {
        const node = document.createElementNS(NS, name)
        for (const key in attrs) node.setAttribute(key, attrs[key])
        if (text !== undefined) node.textContent = text
        return node
    }

    // ---------- the svg additions (the splash is a 800 x 800 box) ----------
    const g = el("g", { id: "regonned-title", class: "fade-in", "pointer-events": "none" })

    // "re-gonned" under the logo, same gray fill and dark outline as the logo letters
    g.appendChild(el("path", { d: "M 120 392 H 222", stroke: "#aaa", "stroke-width": 2, "stroke-linecap": "round", fill: "none" }))
    g.appendChild(el("path", { d: "M 556 392 H 658", stroke: "#aaa", "stroke-width": 2, "stroke-linecap": "round", fill: "none" }))
    g.appendChild(el("text", {
        x: 389, y: 408, "text-anchor": "middle", "font-size": "46px", "font-family": "Arial Black, Arial, sans-serif",
        "letter-spacing": "9", fill: "#afafaf", stroke: "#333", "stroke-width": "2.6", "stroke-linejoin": "round", "paint-order": "stroke fill"
    }, SETTINGS.MOD_NAME))

    // a red lily: six pointed petals with curled tips, and stamens
    const lily = el("g", { transform: "translate(318,746) scale(0.55)" })
    for (let i = 0; i < 6; i++) {
        lily.appendChild(el("path", {
            d: "M0 0 C -9 -9 -9 -24 -3 -34 C -1 -37 1 -37 3 -34 C 9 -24 9 -9 0 0 Z",
            transform: `rotate(${i * 60})`, fill: i % 2 ? "#c42a42" : "#a81d34", stroke: "#5a1020", "stroke-width": 1.2, "stroke-linejoin": "round"
        }))
        lily.appendChild(el("path", { d: "M0 -5 V -26", transform: `rotate(${i * 60})`, stroke: "#5a1020", "stroke-width": 0.8, "stroke-opacity": 0.55, fill: "none" }))
    }
    for (let i = 0; i < 6; i++) {
        lily.appendChild(el("path", { d: "M0 0 L 0 -13", transform: `rotate(${i * 60 + 30})`, stroke: "#7a4a2a", "stroke-width": 1.2 }))
        lily.appendChild(el("ellipse", { cx: 0, cy: -14.5, rx: 1.8, ry: 3, transform: `rotate(${i * 60 + 30})`, fill: "#e8a33a", stroke: "#7a4a2a", "stroke-width": 0.6 }))
    }
    g.appendChild(lily)

    g.appendChild(el("text", { x: 340, y: 752, "font-size": "17px", "font-family": "Arial, sans-serif", fill: "#d94f66", "font-weight": "bold", "letter-spacing": "0.5" }, "mod by " + SETTINGS.MOD_AUTHOR))
    g.appendChild(el("text", { x: 389, y: 782, "text-anchor": "middle", "font-size": "11px", "font-family": "Arial, sans-serif", fill: "#888" }, `${SETTINGS.VERSION}  -  based on n-gon by Ross Landgreen  -  GPL-3.0`))
    splash.appendChild(g)

    // ---------- a different sky every time the game opens ----------
    if (SETTINGS.RANDOM_TIME_OF_DAY && window.dayTime && dayTime.preview) {
        const times = dayTime.list ? dayTime.list() : ["sunrise", "morning", "day", "afternoon", "evening", "dusk", "night", "midnight"]
        dayTime.preview(times[Math.floor(Math.random() * times.length)])
    }

    // ---------- notes in the menus ----------
    const notes = [
        ["sledgehammer", "a melee gun, swing it with the mouse, hit things, and launch yourself off the ground"],
        ["capacitor", "a field that stores damage as charge, release right click to call lightning"],
        ["battering ram", "a skin tech, hold shift to charge, release to ram a mob for big damage"],
        ["time of day", "every level has its own sky: sunrise, day, dusk, night and more, with skylines, mountains and birds"],
    ]
    const marker = "regonned-notes"
    if (SETTINGS.ABOUT_NOTES) {
        for (const summary of document.querySelectorAll("#info summary")) {
            if (summary.textContent.trim() !== "about") continue
            const div = summary.parentElement.querySelector(".details-div")
            if (!div || div.querySelector("." + marker)) continue
            const box = document.createElement("div")
            box.className = marker
            box.style.cssText = "border-bottom:1px solid #ccc;margin-bottom:0.6em;padding-bottom:0.5em;font-size:0.85em;line-height:140%"
            box.innerHTML = `<strong style="color:#c42a42">N-Gon Re-Gonned</strong> <span style="color:#999">${SETTINGS.VERSION}</span><br>a mod by <strong>${SETTINGS.MOD_AUTHOR}</strong>` +
                `<br><span style="color:#777">based on n-gon by Ross Landgreen, free and open source (GPL-3.0)</span>`
            div.insertBefore(box, div.firstChild)
        }
    }
    if (SETTINGS.UPDATE_NOTES) {
        const updates = document.getElementById("updates-div")
        const add = () => {
            if (!updates || updates.querySelector("." + marker)) return
            const box = document.createElement("div")
            box.className = marker
            box.style.cssText = "border-bottom:1px solid #ccc;margin-bottom:1em;padding-bottom:0.8em;font-size:1.25em;line-height:150%"
            box.innerHTML = `<strong style="color:#c42a42">N-Gon Re-Gonned ${SETTINGS.VERSION}</strong> <span style="color:#999">(mod by ${SETTINGS.MOD_AUTHOR})</span><br>` +
                notes.map(([name, text]) => `<strong>${name}</strong>: ${text}`).join("<br>")
            updates.insertBefore(box, updates.firstChild)
        }
        add()
        if (updates) new MutationObserver(add).observe(updates, { childList: true }) // the game's own updates load after the page, and can replace the content
    }
})()
