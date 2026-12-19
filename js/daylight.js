// daylight.js - N-Gon Re-Gonned: time of day, built into the level loading
// Every level gets a time of day, in order:
//   sunrise > morning > day > afternoon > evening > dusk > night > midnight > (repeat)
// What it does (nothing is drawn over the gameplay):
//   - recolors each level as it loads: sky color, map color, block color
//   - draws a sky BEHIND the game: gradient, sun or moon, stars, clouds, distant hills
// Console: dayTime.set("dusk")  dayTime.auto()  dayTime.off()  dayTime.on()  dayTime.list()
;(function () {
    "use strict"
    if (window.dayTime) return

    const SETTINGS = {
        ENABLED: true,
        MAP_TINT: 0.75,      // how much the map takes on the time of day's color (0 = game's own)
        BLOCK_TINT: 0.6,     // same for blocks
        HILLS: true,
        SCENERY: true,       // random skyline / mountains / birds per level
        CITY_CHANCE: 0.4,
        MOUNTAIN_CHANCE: 0.5,
        BIRD_CHANCE: 0.55,
        CLOUDS: true,
        STARS: true,
        FADE_SPEED: 0.03,    // how fast the sky melts from one time of day to the next
        SKIP_LEVELS: ["final", "null"]
    }

    // top/bot = sky at the top and at the horizon, map/block = colors for the level itself
    // sun = glow color, sx/sy = where the sun or moon is (0..1), size = its size, moon = 1 for a moon
    const P = {
        sunrise:   { top: [150, 170, 215], bot: [255, 200, 160], map: [78, 66, 78],  block: [160, 140, 140], sun: [255, 170, 100], sx: 0.18, sy: 0.72, size: 60, moon: 0, stars: 0.15, cloud: 0.45, hill: 0.30 },
        morning:   { top: [175, 205, 238], bot: [248, 232, 196], map: [64, 72, 80],  block: [150, 148, 145], sun: [255, 235, 170], sx: 0.28, sy: 0.30, size: 48, moon: 0, stars: 0,    cloud: 0.55, hill: 0.25 },
        day:       { top: [150, 200, 240], bot: [226, 240, 247], map: [62, 72, 80],  block: [145, 148, 150], sun: [255, 250, 225], sx: 0.55, sy: 0.12, size: 44, moon: 0, stars: 0,    cloud: 0.65, hill: 0.20 },
        afternoon: { top: [160, 196, 228], bot: [245, 226, 178], map: [74, 70, 64],  block: [152, 146, 138], sun: [255, 220, 140], sx: 0.78, sy: 0.24, size: 50, moon: 0, stars: 0,    cloud: 0.55, hill: 0.25 },
        evening:   { top: [196, 140, 130], bot: [250, 180, 120], map: [76, 58, 58],  block: [160, 138, 130], sun: [255, 140, 70],  sx: 0.86, sy: 0.70, size: 66, moon: 0, stars: 0,    cloud: 0.50, hill: 0.35 },
        dusk:      { top: [92, 88, 148],   bot: [222, 132, 156], map: [48, 42, 70],  block: [140, 124, 150], sun: [255, 110, 150], sx: 0.88, sy: 0.84, size: 54, moon: 0, stars: 0.40, cloud: 0.35, hill: 0.45 },
        night:     { top: [38, 50, 98],    bot: [92, 104, 150],  map: [26, 32, 54],  block: [118, 130, 168], sun: [200, 220, 255], sx: 0.78, sy: 0.20, size: 30, moon: 1, stars: 0.85, cloud: 0.18, hill: 0.55 },
        midnight:  { top: [20, 26, 66],    bot: [58, 68, 118],   map: [16, 20, 38],  block: [104, 116, 160], sun: [190, 210, 255], sx: 0.30, sy: 0.16, size: 34, moon: 1, stars: 1.0,  cloud: 0.12, hill: 0.65 }
    }
    const ORDER = ["sunrise", "morning", "day", "afternoon", "evening", "dusk", "night", "midnight"]

    const clone = o => JSON.parse(JSON.stringify(o))
    const lerp = (a, b, t) => a + (b - a) * t
    const mix = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)))
    const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`

    let cur = clone(P.sunrise)
    let targetName = "sunrise"
    let chapterOpts = null   // set by story mode for one level: { scenery, hills, mapTint, blockTint }
    let hillsOn = true
    let forced = null
    let enabled = SETTINGS.ENABLED
    const saved = { bg: null, map: null, block: null }

    // turns any css color into [r,g,b,a]
    const probe = document.createElement("canvas").getContext("2d")
    function toRGBA(str) {
        try {
            probe.fillStyle = "#000"
            probe.fillStyle = str
            const s = probe.fillStyle
            if (s[0] === "#") return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1]
            const n = s.match(/[\d.]+/g).map(Number)
            return [n[0], n[1], n[2], n[3] === undefined ? 1 : n[3]]
        } catch (e) { return null }
    }

    // ---------- the sky, drawn behind the game ----------
    const sky = document.createElement("canvas")
    sky.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none"
    const sctx = sky.getContext("2d")
    let W = 0, H = 0
    function resize() { W = sky.width = window.innerWidth; H = sky.height = window.innerHeight }
    window.addEventListener("resize", resize)

    const stars = []
    for (let i = 0; i < 110; i++) stars.push({ x: Math.random(), y: Math.random() * 0.75, r: 0.6 + Math.random() * 1.3, ph: Math.random() * 6.28, sp: 0.02 + Math.random() * 0.04 })
    const clouds = []
    for (let i = 0; i < 4; i++) clouds.push({ x: Math.random(), y: 0.08 + Math.random() * 0.4, s: 0.7 + Math.random() * 0.9, v: 0.00004 + Math.random() * 0.00006, puffs: [0, 1, 2, 3].map(() => ({ dx: (Math.random() - 0.5) * 120, dy: (Math.random() - 0.5) * 18, rx: 40 + Math.random() * 50, ry: 14 + Math.random() * 10 })) })

    function hills(base, amp, seed, color, shift) {
        sctx.fillStyle = css(color)
        sctx.beginPath()
        sctx.moveTo(0, H)
        for (let x = 0; x <= W + 20; x += 20) {
            const wx = x + shift
            const y = base - amp * (0.55 * Math.sin(wx * 0.004 + seed) + 0.3 * Math.sin(wx * 0.011 + seed * 2.1) + 0.15 * Math.sin(wx * 0.027 + seed * 3.7))
            sctx.lineTo(x, y)
        }
        sctx.lineTo(W, H)
        sctx.closePath()
        sctx.fill()
    }


    // ---------- per-level scenery: skyline, mountains, birds ----------
    // each level picks its own with a seed, so a level always looks the same
    const STRIP = 2600 // width of the repeating background strip
    let scene = { city: null, mountains: null, birds: [], alpha: 1 }
    function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
    function hashName(name) { let h = 2166136261; for (const ch of String(name)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0 }

    function buildScene(name) {
        const r = rng(hashName(name) + ((typeof level !== "undefined" ? level.levelsCleared | 0 : 0) * 7919))
        const s = { city: null, mountains: null, birds: [], alpha: 0 }
        if (SETTINGS.SCENERY) {
            if (r() < SETTINGS.MOUNTAIN_CHANCE) { // jagged ridge with a few snowy peaks
                const pts = []
                let y = 0.5
                for (let x = 0; x <= STRIP; x += 40) {
                    y = Math.min(0.95, Math.max(0.1, y + (r() - 0.5) * 0.35))
                    pts.push([x, y])
                }
                pts.push([STRIP, pts[0][1]]) // so the strip tiles
                s.mountains = pts
            }
            if (r() < SETTINGS.CITY_CHANCE) { // skyscrapers, two rows (far and near)
                const rows = []
                for (let row = 0; row < 2; row++) {
                    const list = []
                    let x = -r() * 60
                    while (x < STRIP) {
                        const w = 40 + r() * 70
                        const h = (row ? 0.10 : 0.16) + r() * (row ? 0.16 : 0.26)
                        list.push({ x, w, h, ant: r() < 0.3, step: r() < 0.35, seed: r() })
                        x += w + (r() < 0.3 ? 0 : r() * 20)
                    }
                    rows.push(list)
                }
                s.city = rows
            }
            if (r() < SETTINGS.BIRD_CHANCE) {
                const flocks = 1 + Math.floor(r() * 3)
                for (let i = 0; i < flocks; i++) s.birds.push({ x: r() * 1.4 - 0.2, y: 0.1 + r() * 0.3, n: 4 + Math.floor(r() * 6), v: (0.0004 + r() * 0.0005) * (r() < 0.5 ? 1 : -1), ph: r() * 6, s: 0.8 + r() * 0.6 })
            }
        }
        return s
    }

    function drawMountains(c, tx) {
        const pts = scene.mountains
        const base = H * 0.78, amp = H * 0.34
        const col = mix(mix(c.bot, c.top, 0.35), c.map, 0.18 + c.hill * 0.2)
        const snow = mix([255, 255, 255], c.sun, 0.3)
        const off = -(tx * 0.02) % STRIP
        for (let k = -1; k <= Math.ceil(W / STRIP) + 1; k++) {
            const ox = off + k * STRIP
            sctx.fillStyle = css(col, scene.alpha)
            sctx.beginPath()
            sctx.moveTo(ox, H)
            for (const [x, y] of pts) sctx.lineTo(ox + x, base - y * amp)
            sctx.lineTo(ox + STRIP, H)
            sctx.closePath()
            sctx.fill()
            // snow on the tallest points
            sctx.fillStyle = css(snow, 0.55 * scene.alpha * (c.moon ? 0.5 : 1))
            for (let i = 1; i < pts.length - 1; i++) {
                const [x, y] = pts[i]
                if (y > 0.7 && y > pts[i - 1][1] && y >= pts[i + 1][1]) {
                    const px = ox + x, py = base - y * amp
                    sctx.beginPath()
                    sctx.moveTo(px, py)
                    sctx.lineTo(px - 22, py + 22)
                    sctx.lineTo(px - 8, py + 17)
                    sctx.lineTo(px, py + 25)
                    sctx.lineTo(px + 9, py + 17)
                    sctx.lineTo(px + 22, py + 22)
                    sctx.closePath()
                    sctx.fill()
                }
            }
        }
    }

    function drawCity(c, tx) {
        const lit = Math.max(0, Math.min(1, (c.stars - 0.1) * 1.6 + (c.hill > 0.4 ? 0.15 : 0))) // windows turn on as it gets dark
        const winCol = [255, 224, 150]
        for (let row = 0; row < 2; row++) {
            const far = row === 0
            const col = mix(mix(c.bot, c.top, far ? 0.25 : 0.05), c.map, far ? 0.25 : 0.42)
            const baseY = H * (far ? 0.80 : 0.86)
            const off = -(tx * (far ? 0.035 : 0.055)) % STRIP
            for (let k = -1; k <= Math.ceil(W / STRIP) + 1; k++) {
                const ox = off + k * STRIP
                for (const b of scene.city[row]) {
                    const bx = ox + b.x
                    if (bx > W || bx + b.w < 0) continue
                    const bh = b.h * H, top = baseY - bh
                    sctx.fillStyle = css(col, scene.alpha)
                    sctx.fillRect(bx, top, b.w, bH(H, baseY, top))
                    if (b.step) sctx.fillRect(bx + b.w * 0.2, top - bh * 0.12, b.w * 0.6, bh * 0.12 + 1)
                    if (b.ant) {
                        sctx.fillRect(bx + b.w * 0.5 - 1, top - bh * 0.28, 2, bh * 0.28 + 1)
                        if (lit > 0.3 && Math.sin(frame * 0.05 + b.seed * 20) > 0.3) { // blinking red light
                            sctx.fillStyle = css([255, 70, 70], 0.9 * scene.alpha)
                            sctx.fillRect(bx + b.w * 0.5 - 2, top - bh * 0.28 - 3, 4, 4)
                        }
                    }
                    if (lit > 0.02) { // windows
                        const cols = Math.max(2, Math.floor(b.w / 12)), rowsN = Math.max(2, Math.floor(bh / 16))
                        for (let i = 0; i < cols; i++) for (let j = 0; j < rowsN; j++) {
                            const on = ((b.seed * 977 + i * 31 + j * 17) % 1) < 0.45
                            if (!on) continue
                            sctx.fillStyle = css(winCol, lit * (far ? 0.45 : 0.75) * scene.alpha)
                            sctx.fillRect(bx + 4 + i * ((b.w - 8) / cols), top + 6 + j * 16, 4, 6)
                        }
                    }
                }
            }
        }
    }
    const bH = (H, baseY, top) => H - top // building runs down past the bottom of the screen

    function drawBirds(c, tx) {
        if (!scene.birds.length || c.stars > 0.5) return // birds sleep at night
        const col = mix(c.map, c.top, 0.25)
        sctx.strokeStyle = css(col, 0.8 * scene.alpha * (1 - c.stars))
        sctx.lineWidth = 1.6
        sctx.lineCap = "round"
        for (const f of scene.birds) {
            f.x += f.v
            if (f.v > 0 && f.x > 1.25) f.x = -0.25
            if (f.v < 0 && f.x < -0.25) f.x = 1.25
            const dir = f.v > 0 ? 1 : -1
            for (let i = 0; i < f.n; i++) { // V formation
                const rank = Math.ceil(i / 2), side = i % 2 ? 1 : -1
                const bx = f.x * W - tx * 0.012 - dir * rank * 26 * f.s
                const by = f.y * H + (i === 0 ? 0 : rank * 12 * side) + Math.sin(frame * 0.02 + f.ph + i) * 3
                const flap = Math.sin(frame * 0.18 + f.ph + i * 0.7) * 5 * f.s
                const wing = 9 * f.s
                sctx.beginPath()
                sctx.moveTo(bx - wing, by - flap)
                sctx.quadraticCurveTo(bx - wing * 0.4, by - flap * 0.2 - 3, bx, by)
                sctx.quadraticCurveTo(bx + wing * 0.4, by - flap * 0.2 - 3, bx + wing, by - flap)
                sctx.stroke()
            }
        }
    }

    let frame = 0
    function drawSky() {
        frame++
        if (!W) resize()
        const c = cur
        // gradient
        const g = sctx.createLinearGradient(0, 0, 0, H)
        g.addColorStop(0, css(c.top))
        g.addColorStop(1, css(c.bot))
        sctx.fillStyle = g
        sctx.fillRect(0, 0, W, H)

        const tx = (typeof m !== "undefined" && m.transX) ? m.transX : 0

        // stars
        if (SETTINGS.STARS && c.stars > 0.02) {
            for (const s of stars) {
                const tw = 0.5 + 0.5 * Math.sin(frame * s.sp + s.ph)
                sctx.fillStyle = `rgba(255,255,255,${(0.2 + 0.65 * tw) * c.stars})`
                sctx.beginPath()
                sctx.arc(s.x * W, s.y * H, s.r, 0, 6.283)
                sctx.fill()
            }
        }

        // sun or moon, with a soft glow
        const sx = c.sx * W - tx * 0.01, sy = c.sy * H
        const glowR = c.size * 7
        const gg = sctx.createRadialGradient(sx, sy, 0, sx, sy, glowR)
        gg.addColorStop(0, css(c.sun, 0.55))
        gg.addColorStop(0.3, css(c.sun, 0.18))
        gg.addColorStop(1, css(c.sun, 0))
        sctx.fillStyle = gg
        sctx.fillRect(sx - glowR, sy - glowR, glowR * 2, glowR * 2)
        sctx.fillStyle = css(mix(c.sun, [255, 255, 255], 0.5), 0.95)
        sctx.beginPath()
        sctx.arc(sx, sy, c.size * 0.5, 0, 6.283)
        sctx.fill()
        if (c.moon > 0.5) { // craters
            sctx.fillStyle = css(mix(c.sun, c.bot, 0.5), 0.35)
            for (const [dx, dy, r] of [[-0.12, -0.08, 0.1], [0.14, 0.06, 0.13], [-0.04, 0.17, 0.07]]) {
                sctx.beginPath()
                sctx.arc(sx + dx * c.size, sy + dy * c.size, r * c.size, 0, 6.283)
                sctx.fill()
            }
        }

        // clouds, lit by the sun's color
        if (SETTINGS.CLOUDS && c.cloud > 0.02) {
            const col = mix([255, 255, 255], c.sun, 0.35)
            const shade = mix(col, c.top, 0.35)
            for (const cl of clouds) {
                cl.x += cl.v
                if (cl.x > 1.2) cl.x = -0.2
                const cx = cl.x * W - tx * 0.015, cy = cl.y * H
                for (const p of cl.puffs) {
                    sctx.fillStyle = css(shade, c.cloud * 0.35)
                    sctx.beginPath()
                    sctx.ellipse(cx + p.dx * cl.s, cy + p.dy * cl.s + 6, p.rx * cl.s, p.ry * cl.s, 0, 0, 6.283)
                    sctx.fill()
                    sctx.fillStyle = css(col, c.cloud * 0.5)
                    sctx.beginPath()
                    sctx.ellipse(cx + p.dx * cl.s, cy + p.dy * cl.s, p.rx * cl.s, p.ry * cl.s, 0, 0, 6.283)
                    sctx.fill()
                }
            }
        }

        // this level's scenery: birds, far mountains, skyline
        if (scene.alpha < 1) scene.alpha = Math.min(1, scene.alpha + 0.02)
        drawBirds(c, tx)
        if (scene.mountains) drawMountains(c, tx)
        if (scene.city) drawCity(c, tx)

        // distant hills, they shift a little as the camera moves
        if (SETTINGS.HILLS && hillsOn) {
            hills(H * 0.68, H * 0.10, 1.3, mix(c.bot, c.map, c.hill * 0.55), -tx * 0.03)
            hills(H * 0.80, H * 0.09, 4.1, mix(c.bot, c.map, c.hill), -tx * 0.06)
        }
    }

    function approach(c, t, k) {
        for (const key in t) {
            if (Array.isArray(t[key])) for (let i = 0; i < t[key].length; i++) c[key][i] = lerp(c[key][i], t[key][i], k)
            else c[key] = lerp(c[key], t[key], k)
        }
    }
    function loop() {
        requestAnimationFrame(loop)
        if (!enabled) return
        approach(cur, P[targetName], SETTINGS.FADE_SPEED)
        drawSky()
    }

    // ---------- recolor each level as it loads ----------
    function timeFor() {
        if (forced) return forced
        try {
            if (typeof simulation !== "undefined" && simulation.isTraining) return "day"
            return ORDER[(level.levelsCleared | 0) % ORDER.length]
        } catch (e) { return "day" }
    }

    function apply(levelName) {
        if (!enabled) return
        if (SETTINGS.SKIP_LEVELS.includes(levelName)) { sky.style.display = "none"; return }
        sky.style.display = ""
        const co = chapterOpts; chapterOpts = null
        targetName = timeFor()
        if (co && co.time && P[co.time]) targetName = co.time
        hillsOn = !(co && co.hills === false)
        scene = (co && co.scenery === false) ? { city: null, mountains: null, birds: [], alpha: 1 } : buildScene(levelName)
        const mapTint = co && co.mapTint !== undefined ? co.mapTint : SETTINGS.MAP_TINT
        const blockTint = co && co.blockTint !== undefined ? co.blockTint : SETTINGS.BLOCK_TINT
        const p = P[targetName]
        const isSight = typeof simulation !== "undefined" && simulation.draw && simulation.draw.isLineOfSight && simulation.draw.isLineOfSight()

        // the page background is what line of sight covers use, so make it match the middle of the sky
        const origBg = toRGBA(document.body.style.backgroundColor) || [221, 221, 221, 1]
        if (saved.bg === null) saved.bg = document.body.style.backgroundColor
        document.body.style.backgroundColor = css(mix(p.top, p.bot, 0.55))

        try {
            // only recolor what the level left at normal colors (a level with a special look keeps it)
            const map = toRGBA(color.map)
            if (map && map[3] > 0.5) color.map = css(mix([map[0], map[1], map[2]], p.map, mapTint))
            const block = toRGBA(color.block)
            if (block) color.block = css(mix([block[0], block[1], block[2]], p.block, blockTint), block[3])
        } catch (e) { console.warn("daylight.js: couldn't recolor the level", e) }
    }

    function hook() {
        if (typeof level === "undefined" || typeof level.load !== "function") return false
        if (level.load.isDaylight) return true
        const original = level.load
        level.load = function (name) {
            const result = original.apply(this, arguments)
            try { apply(name) } catch (e) { console.warn("daylight.js:", e) }
            return result
        }
        level.load.isDaylight = true
        level.load.original = original
        return true
    }

    function start() {
        const host = document.body
        host.insertBefore(sky, host.firstChild)
        resize()
        loop()
        if (!hook()) window.addEventListener("load", () => { if (!hook()) console.warn("daylight.js: couldn't find level.load. Is this script after level.js in index.html?") })
    }
    if (document.body) start()
    else document.addEventListener("DOMContentLoaded", start)

    // ---------- console helpers ----------
    window.dayTime = {
        set(name) {
            if (!P[name]) return console.log("pick one of:", ORDER.join(", "))
            forced = name; targetName = name
            console.log("time of day set. It recolors the map on the next level, the sky changes now.")
        },
        auto() { forced = null; chapterOpts = null; hillsOn = true; targetName = timeFor() },
        chapter(name, opts) { chapterOpts = Object.assign({ time: name }, opts || {}) }, // used by story mode: the next level only
        preview(name, opts) { // a time of day with a full scene, used by the title page
            if (!P[name]) return
            forced = null; targetName = name
            const old = Object.assign({}, SETTINGS)
            Object.assign(SETTINGS, { CITY_CHANCE: 1, MOUNTAIN_CHANCE: 1, BIRD_CHANCE: 1 }, opts || {})
            scene = buildScene(String(Math.random()))
            Object.assign(SETTINGS, old)
        },
        off() { enabled = false; sky.style.display = "none"; console.log("off. Takes full effect on the next level.") },
        on() { enabled = true; sky.style.display = ""; targetName = timeFor() },
        list() { console.log(ORDER.join(", ")); return ORDER.slice() },
        current() { return targetName },
        settings: SETTINGS
    }
})()