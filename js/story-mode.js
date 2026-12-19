// story-mode.js - N-Gon Re-Gonned: story mode core (The Odyssey)
//   - a "story" button on the title page
//   - a story run: the run's level list becomes the Odyssey chapters (see story-chapters.js)
//   - dialogue with on-screen subtitles (and voice, using the game's own lore.sayTraining)
//   - title cards, and the helpers chapters use to look detailed: painted terrain, parallax scenery, water, lights
// Load AFTER the game's scripts, daylight.js and title.js. Nothing in the original files is edited.
// Console: story.start() starts story mode, story.debug = true logs extra info
;(function () {
    "use strict"
    if (window.story) return

    const SETTINGS = {
        VOICE: true,            // speak dialogue with the browser's voices (subtitles always show)
        TITLE_CARDS: true,
        SUBTITLES: true,
    }

    const story = window.story = {
        SETTINGS,
        isRun: false,           // a story run is going
        pending: false,         // the story button was pressed, startGame is about to read this
        order: [],              // chapter ids, in order, filled by story-chapters.js
        defs: {},
        debug: false,
        current: null,
        speakers: {
            narrator: { name: "", color: "#ffffff", accent: "uk", silentDelay: 2500 },
            odysseus: { name: "Odysseus", color: "#ffd27a", accent: "uk", silentDelay: 2500 },
            crew: { name: "Crew", color: "#a8d8ff", accent: "us", silentDelay: 2500 },
            lotus: { name: "The Lotus", color: "#ff9ccf", accent: "uk", silentDelay: 2500 },
            polyphemus: { name: "Polyphemus", color: "#e0a070", accent: "in", silentDelay: 2500 },
            circe: { name: "Circe", color: "#c9a0ff", accent: "uk", silentDelay: 2500 },
            athena: { name: "Athena", color: "#9fe8ff", accent: "au", silentDelay: 2500 },
        },
    }
    const log = (...a) => { if (story.debug) console.log("[story]", ...a) }
    const lerp = (a, b, t) => a + (b - a) * t

    //*********************************************************************
    // small tools
    //*********************************************************************
    story.rng = function (seed) { //seeded random, so decorations look the same every time
        let a = (seed >>> 0) || 1
        return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
    }
    story.mix = (a, b, t) => [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))]
    story.css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
    story.hex = h => { h = h.replace("#", ""); if (h.length === 3) h = [...h].map(c => c + c).join(""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)] }

    story.view = function () { //what part of the world is on screen
        let z = 1
        try { z = simulation.zoom / (simulation.edgeZoomOutSmooth || 1) } catch (e) { }
        const cx = canvas.width2 - m.transX, cy = canvas.height2 - m.transY
        const hw = canvas.width2 / z, hh = canvas.height2 / z
        return { cx, cy, hw, hh, left: cx - hw, right: cx + hw, top: cy - hh, bottom: cy + hh, W: 2 * hw, H: 2 * hh }
    }

    // a layer fixed to the screen that slides sideways as the camera moves, f = 0 is stuck to the screen, 1 moves with the world
    story.layer = function (f, draw) {
        const v = story.view()
        ctx.save()
        ctx.translate(v.left, v.top)
        draw(v.W, v.H, -v.cx * f)
        ctx.restore()
    }
    story.tile = function (shift, period, W, fn) { //calls fn(x) for each repeat of a pattern that covers the screen
        const start = ((shift % period) + period) % period - period
        for (let x = start; x < W + period; x += period) fn(x)
    }

    story.safe = function (fn, label) { //a drawing or boss function that throws is switched off after one log, so it can't freeze the game loop
        let broken = false
        return function (...args) {
            if (broken) return
            try { return fn.apply(this, args) } catch (e) { broken = true; console.error(`story: ${label} stopped after an error`, e) }
        }
    }

    //*********************************************************************
    // subtitles and title cards
    //*********************************************************************
    const style = document.createElement("style")
    style.textContent = `
    #story-sub{position:fixed;left:50%;bottom:11%;transform:translateX(-50%);max-width:min(82vw,880px);text-align:center;font:600 23px/1.38 Georgia,'Times New Roman',serif;color:#fff;text-shadow:0 2px 10px #000,0 0 3px #000;opacity:0;transition:opacity .35s;pointer-events:none;z-index:60}
    #story-sub .who{display:block;font:700 12px Arial,sans-serif;letter-spacing:.28em;text-transform:uppercase;margin-bottom:5px}
    #story-card{position:fixed;left:0;right:0;top:5%;text-align:center;pointer-events:none;opacity:0;transition:opacity .8s;z-index:59;font:700 20px Arial,sans-serif;letter-spacing:.5em;text-transform:uppercase;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.7),0 0 3px rgba(0,0,0,.6)}
    `
    document.head.appendChild(style)
    const subEl = document.createElement("div"); subEl.id = "story-sub"
    const cardEl = document.createElement("div"); cardEl.id = "story-card"
    const esc = t => String(t).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]))
    const mountUI = () => { document.body.appendChild(subEl); document.body.appendChild(cardEl) }
    if (document.body) mountUI(); else document.addEventListener("DOMContentLoaded", mountUI)

    story.card = function (book, title, sub = "", ms = 3500) { // just a small label at the top of the screen
        if (!SETTINGS.TITLE_CARDS || !book) return
        cardEl.textContent = book
        cardEl.style.opacity = 1
        clearTimeout(story.cardTimer)
        story.cardTimer = setTimeout(() => { cardEl.style.opacity = 0 }, ms)
    }
    story.hideUI = function () { story.stopDialogue(); subEl.style.opacity = 0; cardEl.style.opacity = 0; clearTimeout(story.cardTimer) }

    //*********************************************************************
    // dialogue: lines are [speaker, text, extraPauseMs]
    //*********************************************************************
    let token = 0
    story.stopDialogue = function () { token++; subEl.style.opacity = 0 }
    const stillOn = levelName => typeof m !== "undefined" && m.alive && !simulation.onTitlePage && level.levels[level.onLevel] === levelName
    function speak(sp, text) {
        if (!SETTINGS.VOICE || typeof lore === "undefined" || !lore.sayTraining) return
        try { lore.sayTraining(sp, text) } catch (e) { }
    }
    story.dialogue = function (lines, options = {}) {
        const mine = ++token
        const levelName = level.levels[level.onLevel]
        let i = 0
        const next = () => {
            if (mine !== token || !stillOn(levelName)) { if (mine === token) subEl.style.opacity = 0; return }
            if (i >= lines.length) {
                setTimeout(() => { if (mine === token) subEl.style.opacity = 0 }, 700)
                if (options.onDone) { try { options.onDone() } catch (e) { console.error(e) } }
                return
            }
            const [who, text, pause = 0] = lines[i++]
            const sp = story.speakers[who] || story.speakers.narrator
            if (SETTINGS.SUBTITLES) {
                subEl.innerHTML = `${sp.name ? `<span class="who" style="color:${sp.color}">${esc(sp.name)}</span>` : ""}<span style="color:${sp.name ? "#fff" : "#e8e8e8"}">${esc(text)}</span>`
                subEl.style.opacity = 1
            }
            speak(sp, text)
            setTimeout(next, Math.max(2400, text.length * 64) + pause)
        }
        if (options.delay) setTimeout(next, options.delay); else next()
        return mine
    }

    //*********************************************************************
    // chapters
    //*********************************************************************
    //terrain looks: each has a top color, two body colors, a speck color and a kind that decides the extra details
    story.baseTerrain = {
        sand: { kind: "sand", top: "#f3dca4", body1: "#e0bf82", body2: "#a8844f", speck: "#fff0c6", line: "#8a6a3c" },
        rock: { kind: "rock", top: "#8d8578", body1: "#6c665c", body2: "#403c37", speck: "#a79f91", line: "#2c2a26" },
        wood: { kind: "wood", top: "#c99a5b", body1: "#a8773f", body2: "#7a5229", speck: "#d9b27a", line: "#4f3318" },
        mud: { kind: "mud", top: "#6e7f58", body1: "#55634a", body2: "#38422f", speck: "#8da070", line: "#262d20" },
        marble: { kind: "marble", top: "#f4efe6", body1: "#e3dccf", body2: "#b9b0a0", speck: "#ffffff", line: "#9a917f" },
        grass: { kind: "grass", top: "#9ed06a", body1: "#6b8f45", body2: "#3f5a2b", speck: "#b9e27f", line: "#2b3f1d" },
    }

    function drawTerrainRect(r, T, v, frame) {
        if (r.x > v.right || r.x + r.w < v.left || r.y > v.bottom || r.y + r.h < v.top) return
        const x = r.x, y = r.y, w = r.w, h = r.h
        const g = ctx.createLinearGradient(0, y, 0, y + Math.min(h, 520))
        g.addColorStop(0, T.body1); g.addColorStop(1, T.body2)
        ctx.fillStyle = g
        ctx.fillRect(x, y, w, h)
        // clip to the visible part so speckles are cheap
        const x0 = Math.max(x, v.left), x1 = Math.min(x + w, v.right)
        const y0 = Math.max(y, v.top), y1 = Math.min(y + h, v.bottom)
        ctx.save()
        ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip()
        // specks
        ctx.fillStyle = T.speck
        ctx.globalAlpha = 0.28
        for (const s of r.specks) { ctx.beginPath(); ctx.arc(x + s[0] * w, y + s[1] * h, s[2], 0, 6.283); ctx.fill() }
        ctx.globalAlpha = 1
        ctx.strokeStyle = T.line
        ctx.lineWidth = 2
        if (T.kind === "rock") { // cracks and strata
            ctx.globalAlpha = 0.35
            for (const c of r.cracks) { ctx.beginPath(); ctx.moveTo(x + c[0] * w, y + c[1] * h); ctx.lineTo(x + c[0] * w + c[2], y + c[1] * h + c[3]); ctx.lineTo(x + c[0] * w + c[2] * 1.7, y + c[1] * h + c[3] * 0.6); ctx.stroke() }
            ctx.globalAlpha = 1
        } else if (T.kind === "wood") { // planks
            ctx.globalAlpha = 0.45
            for (let px = x + 70; px < x + w; px += 70) { ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke() }
            ctx.globalAlpha = 1
        } else if (T.kind === "marble") { // fluting and veins
            ctx.globalAlpha = 0.4
            for (let px = x + 46; px < x + w; px += 46) { ctx.beginPath(); ctx.moveTo(px, y + 14); ctx.lineTo(px, y + Math.min(h, 400)); ctx.stroke() }
            ctx.globalAlpha = 0.22
            for (const c of r.cracks) { ctx.beginPath(); ctx.moveTo(x + c[0] * w, y + c[1] * h); ctx.bezierCurveTo(x + c[0] * w + c[2], y + c[1] * h + 8, x + c[0] * w + c[2] * 1.5, y + c[1] * h - 10, x + c[0] * w + c[2] * 2.2, y + c[1] * h + c[3]); ctx.stroke() }
            ctx.globalAlpha = 1
        } else if (T.kind === "sand") { // dune ripples
            ctx.globalAlpha = 0.3
            for (let i = 1; i < 5 && i * 46 < h; i++) { ctx.beginPath(); for (let px = x0; px <= x1; px += 24) { const py = y + i * 46 + Math.sin(px * 0.012 + i * 1.7) * 6; px === x0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py) } ctx.stroke() }
            ctx.globalAlpha = 1
        }
        ctx.restore()
        // lit top edge and a soft dark underside edge
        ctx.fillStyle = T.top
        ctx.fillRect(x, y, w, 9)
        ctx.fillStyle = "rgba(255,255,255,0.25)"
        ctx.fillRect(x, y, w, 3)
        // top fringe
        if (T.kind === "grass") {
            ctx.fillStyle = T.top
            for (const b of r.tufts) { const bx = x + b[0] * w; if (bx < v.left - 20 || bx > v.right + 20) continue; const sway = Math.sin(frame * 0.03 + b[0] * 40) * 3; ctx.beginPath(); ctx.moveTo(bx - 4, y + 2); ctx.quadraticCurveTo(bx + sway, y - b[1], bx + 4 + sway, y + 2); ctx.fill() }
        } else if (T.kind === "sand" || T.kind === "mud") {
            ctx.fillStyle = T.top
            for (const b of r.tufts) { const bx = x + b[0] * w; if (bx < v.left - 40 || bx > v.right + 40) continue; ctx.beginPath(); ctx.ellipse(bx, y + 3, 10 + b[1] * 0.8, 3 + b[1] * 0.12, 0, Math.PI, 0); ctx.fill() }
        } else if (T.kind === "rock") {
            ctx.fillStyle = T.speck
            ctx.globalAlpha = 0.5
            for (const b of r.tufts) { const bx = x + b[0] * w; ctx.beginPath(); ctx.arc(bx, y + 2, 2 + b[1] * 0.15, Math.PI, 0); ctx.fill() }
            ctx.globalAlpha = 1
        } else if (T.kind === "marble") {
            ctx.fillStyle = "rgba(0,0,0,0.12)"
            ctx.fillRect(x, y + 9, w, 4)
        }
    }

    //*********************************************************************
    // building a chapter
    //*********************************************************************
    story.chapter = function (def) { //def: { id, book, title, sub, time, zoom, bg, map, block, terrain, build(S) }
        story.defs[def.id] = def
        if (!story.order.includes(def.id) && !def.isOptional) story.order.push(def.id)
        level.maps[def.id] = function () { story.buildChapter(def) }
    }

    story.buildChapter = function (def) {
        const levelName = level.levels[level.onLevel]
        const terrain = Object.assign({}, story.baseTerrain)
        for (const k in (def.terrain || {})) terrain[k] = Object.assign({}, terrain[k] || {}, def.terrain[k])
        const S = {
            def, levelName, terrain, rects: [], waters: [], backs: [], mids: [], fronts: [], frames: [], boss: null, frame: 0,
            rect(x, y, w, h, styleName = "sand") { //solid ground that is painted in the chapter's look
                spawn.mapRect(x, y, w, h)
                const r = story.rng(Math.abs(Math.round(x * 7 + y * 13 + w)))
                const count = Math.min(70, Math.round(w * Math.min(h, 500) / 6000))
                const specks = [], cracks = [], tufts = []
                for (let i = 0; i < count; i++) specks.push([r(), r(), 1 + r() * 3])
                for (let i = 0; i < Math.min(14, count / 3); i++) cracks.push([r(), 0.1 + r() * 0.8, (r() - 0.5) * 80, 14 + r() * 40])
                for (let i = 0; i < Math.min(80, w / 26); i++) tufts.push([r(), 5 + r() * 14])
                S.rects.push({ x, y, w, h, style: styleName, specks, cracks, tufts })
                return S.rects[S.rects.length - 1]
            },
            block(x, y, w, h, chance) { spawn.bodyRect(x, y, w, h, chance) },
            water(x, y, w, h, color = [90, 190, 200], alpha = 0.55) { S.waters.push({ x, y, w, h, color, alpha }) },
            back(fn) { S.backs.push(story.safe(fn, "backdrop")) }, // drawn behind everything, in world space
            mid(fn) { S.mids.push(story.safe(fn, "scenery")) },     // also behind mobs, for props in the world
            front(fn) { S.fronts.push(story.safe(fn, "foreground")) }, // drawn over the map, mobs and player
            onFrame(fn) { S.frames.push(story.safe(fn, "frame logic")) },
            mob(name, x, y, options = {}) { //a normal n-gon mob, recolored if you want
                if (typeof spawn[name] !== "function") { console.warn("story: no mob called " + name); return null }
                options.radius !== undefined ? spawn[name](x, y, options.radius) : spawn[name](x, y)
                const who = mob[mob.length - 1]
                if (options.fill) who.fill = options.fill
                return who
            },
            lockExit(getBoss, openMessage = "the way is open") { //the exit stays shut until the boss is gone
                level.disableExit = true
                S.exitLocked = true
                S.onFrame(() => {
                    const boss = getBoss()
                    if (S.exitLocked && boss && !boss.alive) {
                        S.exitLocked = false
                        level.disableExit = false
                        simulation.inGameConsole(`<em>${openMessage}</em>`, 300)
                        if (S.onExitOpen) S.onExitOpen()
                    }
                })
            },
            startingPowerUps(x, y) { //like the first level of a normal run: a gun, field or tech to pick up
                const goal = simulation.cycle + 10
                const tick = () => {
                    if (!stillOn(levelName)) return
                    if (simulation.cycle > goal) {
                        powerUps.spawnStartingPowerUps(x, y)
                        powerUps.spawn(x - 80, y, "heal", false)
                        powerUps.spawn(x + 80, y, "heal", false)
                        if (simulation.difficultyMode <= 2) { powerUps.spawn(x - 40, y - 60, "ammo", false); powerUps.spawn(x + 40, y - 60, "research", false) }
                        for (let i = 0; i < powerUp.length; i++) Matter.Body.setAngularVelocity(powerUp[i], 5 * (Math.random() - 0.5))
                    } else requestAnimationFrame(tick)
                }
                requestAnimationFrame(tick)
            },
            when(test, fn) { //runs fn once, the first frame test() is true
                let done = false
                S.onFrame(() => { if (!done && test()) { done = true; fn() } })
            },
            playerX() { return player.position.x }, playerY() { return player.position.y },
        }
        story.current = S

        level.defaultZoom = def.zoom || 1600
        simulation.zoomTransition(level.defaultZoom)
        document.body.style.backgroundColor = def.bg || "#cfe3ea"
        color.map = def.map || "#5b4a36"
        if (def.block) color.block = def.block
        simulation.fallHeight = def.fallHeight || 3000

        if (window.dayTime && dayTime.chapter) dayTime.chapter(def.time || "day", { scenery: false, hills: false, mapTint: 0.12, blockTint: 0.2 })

        def.build(S) // the chapter builds its geometry, mobs and scenery

        if (typeof powerUps.addResearchToLevel === "function") powerUps.addResearchToLevel()

        // everything drawn behind mobs and the player
        level.custom = story.safe(() => {
            S.frame++
            level.exit.drawAndCheck()
            level.enter.draw()
            for (const fn of S.backs) fn(S)
            for (const fn of S.mids) fn(S)
            for (const fn of S.frames) fn(S)
        }, "level.custom")
        level.customTopLayer = () => { }

        // everything drawn over the map: painted terrain, water, foreground
        simulation.ephemera.push({
            name: "story look",
            do() {
                if (level.levels[level.onLevel] !== levelName) { simulation.removeEphemera(this); return }
                story.safe(() => {
                    const v = story.view()
                    for (const r of S.rects) drawTerrainRect(r, terrain[r.style] || terrain.sand, v, S.frame)
                    for (const w of S.waters) story.drawWater(w, v, S.frame)
                    for (const fn of S.fronts) fn(S, v)
                }, "foreground")()
            },
        })

        if (def.card !== false) story.card(def.book, def.title, def.sub)
    }

    story.drawWater = function (w, v, frame) {
        if (w.x > v.right || w.x + w.w < v.left) return
        const c = w.color
        const g = ctx.createLinearGradient(0, w.y, 0, w.y + w.h)
        g.addColorStop(0, story.css(c, w.alpha * 0.8))
        g.addColorStop(1, story.css(story.mix(c, [10, 40, 70], 0.55), w.alpha))
        ctx.fillStyle = g
        ctx.fillRect(w.x, w.y, w.w, w.h)
        // moving surface
        ctx.strokeStyle = "rgba(255,255,255,0.55)"
        ctx.lineWidth = 3
        ctx.beginPath()
        const x0 = Math.max(w.x, v.left), x1 = Math.min(w.x + w.w, v.right)
        for (let x = x0; x <= x1; x += 18) { const y = w.y + Math.sin(x * 0.02 + frame * 0.05) * 3.5; x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y) }
        ctx.stroke()
        ctx.strokeStyle = "rgba(255,255,255,0.18)"
        ctx.lineWidth = 2
        for (let k = 1; k < 3; k++) {
            ctx.beginPath()
            for (let x = x0; x <= x1; x += 24) { const y = w.y + 26 * k + Math.sin(x * 0.015 + frame * 0.03 + k * 2) * 4; x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y) }
            ctx.stroke()
        }
    }

    // drifting specks (pollen, embers, fireflies...) that stay around the camera
    story.drift = function (list, frame, v, color, size, options = {}) {
        const { speedX = 0.3, speedY = -0.2, glow = true, wobble = 20 } = options
        ctx.save()
        if (options.additive) ctx.globalCompositeOperation = "lighter"
        for (const p of list) {
            const t = frame * 0.01
            const x = v.left + (((p.x + t * speedX * 10 + Math.sin(t * 2 + p.ph) * wobble / v.W) % 1) + 1) % 1 * v.W
            const y = v.top + (((p.y + t * speedY * 10) % 1) + 1) % 1 * v.H
            const a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(frame * 0.04 + p.ph * 5))) * (options.alpha || 1)
            if (glow) {
                const g = ctx.createRadialGradient(x, y, 0, x, y, size * p.s * 4)
                g.addColorStop(0, story.css(color, a)); g.addColorStop(1, story.css(color, 0))
                ctx.fillStyle = g
                ctx.fillRect(x - size * p.s * 4, y - size * p.s * 4, size * p.s * 8, size * p.s * 8)
            } else { ctx.fillStyle = story.css(color, a); ctx.beginPath(); ctx.arc(x, y, size * p.s, 0, 6.283); ctx.fill() }
        }
        ctx.restore()
    }
    story.makeDrift = function (n, seed = 5) { const r = story.rng(seed); return Array.from({ length: n }, () => ({ x: r(), y: r(), s: 0.5 + r(), ph: r() * 6.28 })) }

    //*********************************************************************
    // ending a story run
    //*********************************************************************
    story.finish = function (message = "to be continued") {
        story.stopDialogue()
        story.card("to be continued", "", "", 6000)
        level.trainingFadeOut() // the same fade the tutorial uses, then back to the title page
    }

    //*********************************************************************
    // starting a story run
    //*********************************************************************
    story.start = function () {
        story.pending = true
        simulation.startGame()
    }

    const originalStart = simulation.startGame
    simulation.startGame = function (isBuildRun, isTrainingRun) {
        story.isRun = !!(story.pending && !isTrainingRun && !isBuildRun)
        story.pending = false
        const button = document.getElementById("story-button")
        if (button) button.style.display = "none"
        if (!story.isRun && window.dayTime && dayTime.auto) dayTime.auto()
        log("startGame, story run:", story.isRun)
        return originalStart.apply(this, arguments)
    }

    const originalPopulate = level.populateLevels
    level.populateLevels = function () {
        const result = originalPopulate.apply(this, arguments)
        if (story.isRun && story.order.length) {
            level.levels = ["initial"].concat(story.order.slice(1)) // the first level of a run is always started as "initial", it is redirected to chapter 1 below
            simulation.isHorizontalFlipped = false
            log("level list:", level.levels.join(", "))
        }
        return result
    }

    const originalLoad = level.load
    level.load = function (name) {
        if (story.isRun && name === "initial" && story.order.length) name = story.order[0]
        return originalLoad.call(this, name)
    }

    const originalReturn = simulation.splashReturn
    simulation.splashReturn = function () {
        story.isRun = false
        story.pending = false
        story.hideUI()
        if (window.dayTime && dayTime.auto) dayTime.auto()
        const result = originalReturn.apply(this, arguments)
        const button = document.getElementById("story-button")
        if (button) {
            button.style.display = "inline"
            button.style.opacity = "0"
            setTimeout(() => { if (simulation.onTitlePage) button.style.opacity = "1" }, 250)
        }
        return result
    }

    if (typeof saveGame !== "undefined" && saveGame.autosave) { // a saved story run can't be resumed (it would come back as a normal run), so story runs aren't saved
        const originalAutosave = saveGame.autosave
        saveGame.autosave = function () { if (story.isRun) return; return originalAutosave.apply(this, arguments) }
    }

    //*********************************************************************
    // the title page button
    //*********************************************************************
    const holder = document.getElementById("splash-buttons")
    if (holder && !document.getElementById("story-button")) {
        holder.insertAdjacentHTML("beforeend", `<svg class="SVG-button SVG-button-splash" id="story-button" width="104" height="45" stroke='none' fill='#333' font-size="30px" font-family="Arial, sans-serif"><title>story mode: the Odyssey</title><text x="10" y="32">story</text></svg>`)
        const button = document.getElementById("story-button")
        const anchor = document.getElementById("level-editor-splash-button")
        if (anchor && anchor.nextSibling) anchor.parentNode.insertBefore(button, anchor.nextSibling) // narrowest buttons are on top
        button.addEventListener("click", event => { event.stopPropagation(); story.start() })
    }
    if (typeof titlePage !== "undefined" && titlePage.buildRoom) { // the title page player can stand on the new button, like the others
        const originalBuildRoom = titlePage.buildRoom
        titlePage.buildRoom = function () {
            const result = originalBuildRoom.apply(this, arguments)
            const button = document.getElementById("story-button")
            if (button) { const rect = button.getBoundingClientRect(); if (rect.width) titlePage.addButton(rect) }
            return result
        }
    }
})()