// story-chapters-4.js - N-Gon Re-Gonned: the last Odyssey chapters (needs story-mode.js and story-chapters 1-3 loaded first)
//   Helios' island, Calypso's island of Ogygia, and the hall of Ithaca
;(function () {
    "use strict"
    if (!window.story || !story.kit || story.chapters4Loaded) return
    story.chapters4Loaded = true
    const { makeBoss, hover, bolt, dist } = story.kit
    const rng = story.rng

    Object.assign(story.speakers, {
        helios: { name: "Helios", color: "#ffe27a", accent: "uk", silentDelay: 2500 },
        calypso: { name: "Calypso", color: "#ffb48a", accent: "uk", silentDelay: 2500 },
        antinous: { name: "Antinous", color: "#e08aa0", accent: "uk", silentDelay: 2500 },
    })
    story.complete = true // after the last chapter the ending says "the end"
    const insert = (ids, after) => { // put these chapters after another one in the story order
        const order = story.order.filter(id => !ids.includes(id)); const i = order.indexOf(after)
        order.splice(i < 0 ? order.length - 1 : i + 1, 0, ...ids.filter(id => story.defs[id])); story.order = order
    }

    //*********************************************************************
    // HELIOS: the island of the sun's cattle
    //*********************************************************************
    story.chapter({
        id: "odysseyHelios",
        book: "Book XII",
        time: "afternoon",
        zoom: 1800,
        bg: "#ffe29a",
        map: "#7a6a40",
        block: "#d8b870",
        terrain: { grass: { top: "#c8e070", body1: "#9a8a4a", body2: "#5a4a2a", speck: "#e8d890", line: "#3a3018" } },
        fallHeight: 2300,
        build(S) {
            level.setPosToSpawn(100, -40)
            level.exit.x = 6900; level.exit.y = -260
            level.enter.x = 50; level.enter.y = -20
            S.rect(-600, -1800, 300, 3600, "rock")
            for (const [x, y, w] of [[-300, 0, 1200], [900, -80, 500], [1400, -200, 600], [2000, -120, 500], [2500, -260, 600], [3100, -160, 500]]) S.rect(x, y, w, 1400 - y, "grass")
            S.rect(3600, 80, 500, 1320, "mud")             // a stream with stepping stones
            S.rect(3700, -40, 150, 36, "rock"); S.rect(3880, -40, 150, 36, "rock")
            S.rect(4100, -240, 3100, 1640, "grass")        // the sun's meadow
            S.rect(7200, -1800, 300, 3600, "rock")
            for (const [x, y, w] of [[1500, -480, 240], [2700, -540, 240], [4600, -480, 240], [5600, -640, 240], [6400, -480, 240]]) S.rect(x, y, w, 32, "wood")
            S.water(3600, 0, 500, 80, [140, 210, 220], 0.6)
            S.block(500, -60, 70, 60); S.block(2800, -320, 70, 60); S.block(5000, -300, 80, 60)

            const g = "#f0c850"
            S.mob("starter", 900, -100, { fill: g }); S.mob("hopper", 1500, -300, { fill: g }); S.mob("flutter", 1900, -500, { fill: "#ffe8a0" })
            S.mob("starter", 2200, -220, { fill: g }); S.mob("shooter", 2800, -360, { fill: "#d89a3a" }); S.mob("hopper", 3200, -260, { fill: g })
            S.mob("flutter", 3500, -460, { fill: "#ffe8a0" }); S.mob("slasher", 4400, -340, { fill: "#c8782a" }); S.mob("starter", 4800, -340, { fill: g })
            S.mob("hopper", 5200, -340, { fill: g }); S.mob("shooter", 5600, -340, { fill: "#d89a3a" }); S.mob("flutter", 5900, -700, { fill: "#ffe8a0" })
            powerUps.chooseRandomPowerUp(1600, -540); powerUps.chooseRandomPowerUp(4700, -540)
            powerUps.spawn(1500, -260, "heal", false); powerUps.spawn(3300, -220, "ammo", false); powerUps.spawn(4600, -300, "heal", false)
            S.startingPowerUps(100, -80)

            //----- boss: Helios, the sun god -----
            const home = { x: 5750, y: -980 }
            const boss = makeBoss(S, home.x, home.y, 88, "#ffe27a", 0.012, 0.15, false)
            boss.state = "float"; boss.timer = 140; boss.columns = []; boss.half = false
            boss.onDeath = function () { powerUps.spawnBossPowerUp(this.position.x, this.position.y); story.dialogue([["helios", "The sun... sets on me. Zeus will remember this."]]) }
            boss.do = story.safe(function () {
                const bp = this.position, pp = player.position, t = simulation.cycle
                this.base()
                if (!this.talked && pp.x > 4300) { this.talked = true; story.dialogue([["helios", "You ate my cattle, mortal. The sun sees everything."]]) }
                if (!this.half && this.health < 0.5) { this.half = true; story.dialogue([["helios", "Burn!"]]) }
                this.timer--
                const rage = 1 - this.health
                if (this.state === "float") {
                    hover(this, home.x + Math.sin(t * 0.015) * 700, home.y + Math.sin(t * 0.03) * 80, 0.06)
                    if (this.timer < 0) { this.state = Math.random() < 0.5 ? "beams" : "fire"; this.timer = 80; this.columns = [] }
                } else if (this.state === "beams") { // columns of light that land where you stood
                    hover(this, bp.x, bp.y, 0.02)
                    if (this.timer === 70 || this.timer === 50 || (this.half && this.timer === 30)) this.columns.push({ x: pp.x + (Math.random() - 0.5) * 120, t: 50 })
                    for (const c of this.columns) {
                        c.t--
                        if (c.t > 0) { ctx.fillStyle = `rgba(255,230,120,${0.12 + 0.2 * (1 - c.t / 50)})`; ctx.fillRect(c.x - 40, -1400, 80, 1400) }
                        else if (c.t > -14) {
                            ctx.fillStyle = "rgba(255,245,190,0.9)"; ctx.fillRect(c.x - 40, -1400, 80, 1400)
                            if (Math.abs(pp.x - c.x) < 48 && m.immuneCycle < m.cycle) m.takeDamage(0.05 * this.damageScale())
                        }
                    }
                    if (this.timer < -30) { this.state = "float"; this.timer = Math.max(70, 150 - 70 * rage) }
                } else if (this.state === "fire") { // a ring of fireballs, plus a rain of sparks from above
                    hover(this, bp.x, bp.y, 0.02)
                    if (this.timer === 30) {
                        const n = this.half ? 12 : 8
                        for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.2; bolt(bp.x, bp.y, Math.cos(a) * 7.5, Math.sin(a) * 7.5, 16, 8, "#ffb040", 0.03, 260, 0.0006) }
                    }
                    if (this.half && this.timer % 14 === 0 && this.timer > 0) bolt(pp.x + (Math.random() - 0.5) * 500, bp.y, 0, 6, 14, 6, "#ff8030", 0.03, 260, 0.0008)
                    if (this.timer < -30) { this.state = "float"; this.timer = Math.max(70, 140 - 70 * rage) }
                }
                // draw: a radiant figure in a crown of rays
                ctx.save(); ctx.translate(bp.x, bp.y)
                const gl = ctx.createRadialGradient(0, 0, 10, 0, 0, 340); gl.addColorStop(0, "rgba(255,240,150,0.6)"); gl.addColorStop(1, "rgba(255,240,150,0)"); ctx.fillStyle = gl; ctx.fillRect(-340, -340, 680, 680)
                ctx.fillStyle = "#ffd24a"
                for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + t * 0.01, l = 150 + (i % 2) * 40 + Math.sin(t * 0.1 + i) * 8; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.09) * 90, Math.sin(a - 0.09) * 90); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.lineTo(Math.cos(a + 0.09) * 90, Math.sin(a + 0.09) * 90); ctx.fill() }
                ctx.fillStyle = "#ffe27a"; ctx.beginPath(); ctx.arc(0, 0, 90, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#fff4c0"; ctx.beginPath(); ctx.arc(0, 0, 70, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#e8b84a"; ctx.beginPath(); ctx.ellipse(0, 10, 54, 62, 0, 0, 6.283); ctx.fill() // face
                ctx.strokeStyle = "#7a4a10"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-34, -14); ctx.lineTo(-10, -8); ctx.moveTo(34, -14); ctx.lineTo(10, -8); ctx.stroke()
                ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(-20, 0, 9, 6, 0, 0, 6.283); ctx.ellipse(20, 0, 9, 6, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#c84a10"; ctx.beginPath(); ctx.arc(-20, 0, 4, 0, 6.283); ctx.arc(20, 0, 4, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#7a3a10"; ctx.beginPath(); ctx.ellipse(0, 36, 16, 6 + (this.state !== "float" ? 6 : 0), 0, 0, 6.283); ctx.fill()
                ctx.restore()
            }, "helios")
            S.lockExit(() => boss, "the sun goes dim. the way is open")

            //----- scenery -----
            const rr = rng(1212)
            const cows = [[1100, -80], [1700, -200], [2250, -120], [2900, -260], [3350, -160], [4500, -240], [5300, -240], [6100, -240], [6700, -240]]
            const motes = story.makeDrift(50, 71)
            const cow = (x, y, ph, t) => { // a sleek golden cow of the sun
                const b = Math.sin(t * 0.04 + ph) * 1.5
                ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.beginPath(); ctx.ellipse(x, y, 54, 7, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#f6e6c0"; ctx.beginPath(); ctx.ellipse(x, y - 40 + b, 48, 28, 0, 0, 6.283); ctx.fill()
                ctx.fillRect(x - 36, y - 20, 9, 20); ctx.fillRect(x - 12, y - 20, 9, 20); ctx.fillRect(x + 16, y - 20, 9, 20); ctx.fillRect(x + 34, y - 20, 9, 20)
                ctx.beginPath(); ctx.ellipse(x + 52, y - 54 + b, 18, 15, 0.2, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#c89a50"; ctx.beginPath(); ctx.ellipse(x - 14, y - 46 + b, 16, 12, 0, 0, 6.283); ctx.fill()
                ctx.strokeStyle = "#8a6a30"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 52, y - 66 + b); ctx.quadraticCurveTo(x + 46, y - 84, x + 38, y - 78); ctx.moveTo(x + 58, y - 66 + b); ctx.quadraticCurveTo(x + 68, y - 82, x + 76, y - 74); ctx.stroke()
                ctx.fillStyle = "#2a1a10"; ctx.beginPath(); ctx.arc(x + 58, y - 56 + b, 2.4, 0, 6.283); ctx.fill()
                ctx.strokeStyle = "#f6e6c0"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 48, y - 46 + b); ctx.quadraticCurveTo(x - 62, y - 30, x - 56, y - 16); ctx.stroke()
            }
            S.back(() => {
                story.layer(0, (W, H) => { // the sun, huge and low
                    const g2 = ctx.createRadialGradient(W * 0.72, H * 0.3, 0, W * 0.72, H * 0.3, H * 0.9); g2.addColorStop(0, "rgba(255,250,200,0.95)"); g2.addColorStop(0.15, "rgba(255,230,140,0.55)"); g2.addColorStop(1, "rgba(255,200,100,0)"); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H)
                    ctx.fillStyle = "rgba(255,255,230,0.95)"; ctx.beginPath(); ctx.arc(W * 0.72, H * 0.3, H * 0.07, 0, 6.283); ctx.fill()
                })
                story.layer(0.05, (W, H, sx) => { ctx.fillStyle = "rgba(200,170,90,0.45)"; story.tile(sx, 1500, W, x => { ctx.beginPath(); ctx.moveTo(x, H * 0.7); ctx.quadraticCurveTo(x + 340, H * 0.45, x + 760, H * 0.7); ctx.fill() }) })
                story.layer(0.16, (W, H, sx) => { ctx.fillStyle = "rgba(160,170,70,0.55)"; story.tile(sx, 1100, W, x => { ctx.beginPath(); ctx.moveTo(x, H * 0.85); ctx.quadraticCurveTo(x + 260, H * 0.6, x + 560, H * 0.85); ctx.fill() }); story.tile(sx * 1.2, 620, W, x => { ctx.fillStyle = "rgba(90,110,50,0.55)"; ctx.beginPath(); ctx.moveTo(x, H * 0.84); ctx.lineTo(x + 16, H * 0.74); ctx.lineTo(x + 32, H * 0.84); ctx.fill() }) })
            })
            S.mid(() => {
                const v = story.view()
                for (const [i, [x, y]] of cows.entries()) if (x > v.left - 100 && x < v.right + 100) cow(x, y, i, S.frame)
                // olive trees and a stone altar
                for (const [x, y] of [[300, 0], [1000, -80], [2300, -120], [3250, -160], [4300, -240], [6000, -240]]) { ctx.strokeStyle = "#5a4630"; ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 10, y - 60, x + 8, y - 110); ctx.stroke(); ctx.fillStyle = "#7a9a58"; for (const [dx, dy, r] of [[8, -130, 40], [-26, -112, 30], [40, -116, 32]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 6.283); ctx.fill() } }
                ctx.fillStyle = "#d8cfae"; ctx.fillRect(5100, -270, 120, 30); ctx.fillRect(5116, -300, 88, 30); ctx.fillStyle = "#ffb040"; ctx.beginPath(); ctx.moveTo(5140, -300); ctx.quadraticCurveTo(5160, -350 + Math.sin(S.frame * 0.2) * 4, 5180, -300); ctx.fill()
                // the wrecked ship of Odysseus' crew on the strand at the start
                ctx.fillStyle = "#4a3224"; ctx.beginPath(); ctx.moveTo(600, 0); ctx.quadraticCurveTo(680, -60, 800, -20); ctx.lineTo(780, 0); ctx.closePath(); ctx.fill()
            })
            S.front(() => {
                const v = story.view()
                story.drift(motes, S.frame, v, [255, 235, 150], 4, { speedX: 0.2, speedY: -0.2, glow: true, additive: true, alpha: 0.8 })
                story.layer(0, (W, H) => { const gg = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H); gg.addColorStop(0, "rgba(255,200,80,0)"); gg.addColorStop(1, "rgba(255,170,60,0.2)"); ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H) })
            })
        },
    })

    //*********************************************************************
    // CALYPSO: Ogygia, the island where Odysseus was kept for seven years
    //*********************************************************************
    story.chapter({
        id: "odysseyCalypso",
        book: "Book V",
        time: "evening",
        zoom: 1750,
        bg: "#f0a878",
        map: "#6a5a4a",
        block: "#d8b890",
        terrain: { grass: { top: "#a8d870", body1: "#7a6a4a", body2: "#4a3c2c", speck: "#c8b890", line: "#2e261a" }, rock: { top: "#c8b8a0", body1: "#8a7660", body2: "#4e4234", speck: "#b8a890", line: "#2a2218" } },
        fallHeight: 2300,
        build(S) {
            level.setPosToSpawn(100, -40)
            level.exit.x = 6500; level.exit.y = -220
            level.enter.x = 50; level.enter.y = -20
            S.rect(-600, -1800, 300, 3600, "rock")
            for (const [x, y, w] of [[-300, 0, 1000], [700, -100, 500], [1300, -220, 500], [1900, -340, 500], [2500, -220, 500], [3100, -100, 500]]) S.rect(x, y, w, 1400 - y, "grass")
            S.rect(3600, 100, 500, 1300, "mud"); S.rect(3700, -20, 150, 34, "rock"); S.rect(3880, -20, 150, 34, "rock"); S.water(3600, 10, 500, 90, [130, 210, 210], 0.6)
            S.rect(4100, -200, 2600, 1600, "rock")       // the grotto
            S.rect(6700, -1800, 300, 3600, "rock")
            S.rect(-300, -1300, 7000, 400, "rock")       // the cave roof
            for (const [x, y, w] of [[1400, -520, 240], [2000, -640, 240], [4600, -440, 240], [5300, -600, 240], [6000, -440, 240]]) S.rect(x, y, w, 32, "wood")
            S.block(500, -60, 70, 60); S.block(2700, -280, 70, 60); S.block(4400, -260, 80, 60)

            const f = "#e898b8"
            S.mob("starter", 900, -180, { fill: f }); S.mob("flutter", 1500, -600, { fill: "#ffc8a0" }); S.mob("hopper", 1450, -300, { fill: "#a8d880" })
            S.mob("shooter", 2050, -420, { fill: "#d87a98" }); S.mob("starter", 2600, -300, { fill: f }); S.mob("flutter", 2900, -560, { fill: "#ffc8a0" })
            S.mob("slasher", 3250, -180, { fill: "#c8685a" }); S.mob("hopper", 4400, -300, { fill: "#a8d880" }); S.mob("flutter", 4800, -640, { fill: "#ffc8a0" })
            S.mob("starter", 5000, -300, { fill: f }); S.mob("shooter", 5500, -300, { fill: "#d87a98" })
            powerUps.chooseRandomPowerUp(2050, -700); powerUps.chooseRandomPowerUp(4700, -500)
            powerUps.spawn(1400, -280, "heal", false); powerUps.spawn(3200, -160, "ammo", false); powerUps.spawn(4300, -260, "heal", false)
            S.startingPowerUps(100, -80)

            //----- boss: Calypso, who would keep him forever -----
            const home = { x: 5900, y: -430 }
            const boss = makeBoss(S, home.x, home.y, 60, "#ffb48a", 0.010, 0.1, false)
            boss.state = "idle"; boss.timer = 130; boss.snares = []; boss.half = false; boss.charm = 0; boss.flash = 0
            boss.onDeath = function () { powerUps.spawnBossPowerUp(this.position.x, this.position.y); story.dialogue([["calypso", "...Go, then. I will not keep a man who weeps for another shore."]]) }
            boss.do = story.safe(function () {
                const bp = this.position, pp = player.position, t = simulation.cycle
                this.base()
                hover(this, home.x + Math.sin(t * 0.02) * 220, home.y + Math.sin(t * 0.05) * 14, 0.05)
                if (!this.talked && pp.x > 4300) { this.talked = true; story.dialogue([["calypso", "Seven years, Odysseus, and still you look at the sea. Stay. I can make you a god, ageless, forever."]]) }
                if (!this.half && this.health < 0.5) { this.half = true; story.dialogue([["calypso", "Why do you cling to a mortal wife when I am offering you eternity?"]]) }
                this.timer--
                const rage = 1 - this.health
                if (this.state === "idle" && this.timer < 0) { this.state = ["snare", "petals", "charm"][Math.floor(Math.random() * 3)]; this.timer = this.state === "snare" ? 90 : this.state === "petals" ? 40 : 100; this.snares = [] }
                else if (this.state === "snare") { // vines burst from the floor under where you stand
                    if (this.timer === 85 || this.timer === 60 || (this.half && this.timer === 35)) this.snares.push({ x: pp.x + (Math.random() - 0.5) * 80, t: 55 })
                    for (const s of this.snares) {
                        s.t--
                        const gy = -200
                        if (s.t > 0) { ctx.strokeStyle = `rgba(120,200,90,${0.25 + 0.4 * (1 - s.t / 55)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(s.x, gy, 70, 12, 0, 0, 6.283); ctx.stroke() }
                        else if (s.t > -26) {
                            ctx.strokeStyle = "#4a9a3a"; ctx.lineWidth = 14; ctx.lineCap = "round"
                            for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(s.x + k * 24, gy); ctx.bezierCurveTo(s.x + k * 24 + Math.sin(t * 0.2 + k) * 20, gy - 100, s.x + k * 24 - 16, gy - 190, s.x + k * 30, gy - 280); ctx.stroke() }
                            if (Math.abs(pp.x - s.x) < 90 && pp.y > gy - 320 && m.immuneCycle < m.cycle) { m.takeDamage(0.045 * this.damageScale()); Matter.Body.setVelocity(player, { x: player.velocity.x * 0.3, y: player.velocity.y }) }
                        }
                    }
                    if (this.timer < -40) { this.state = "idle"; this.timer = Math.max(70, 140 - 60 * rage) }
                } else if (this.state === "petals") { // a fan of blossoms
                    if (this.timer === 0) {
                        const n = this.half ? 6 : 4
                        for (let i = 0; i < n; i++) { const a = Math.atan2(pp.y - bp.y, pp.x - bp.x) + (i - (n - 1) / 2) * 0.28; bolt(bp.x, bp.y, Math.cos(a) * 8, Math.sin(a) * 8, 15, 6, i % 2 ? "#ff9ac0" : "#ffd0a0", 0.025, 280, 0) }
                    }
                    if (this.timer < -30) { this.state = "idle"; this.timer = Math.max(60, 120 - 60 * rage) }
                } else if (this.state === "charm") { // a warm, heavy pull: everything slows inside the ring
                    const R = 620, c = Math.min(1, (100 - Math.max(0, this.timer)) / 20)
                    if (this.timer > -60) {
                        ctx.strokeStyle = `rgba(255,170,200,${0.35 * c})`; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(bp.x, bp.y, R, 0, 6.283); ctx.stroke()
                        ctx.fillStyle = `rgba(255,170,200,${0.07 * c})`; ctx.beginPath(); ctx.arc(bp.x, bp.y, R, 0, 6.283); ctx.fill()
                        if (this.timer < 0 && dist(bp, pp) < R) {
                            Matter.Body.setVelocity(player, { x: player.velocity.x * 0.88, y: player.velocity.y })
                            if (t % 20 === 0 && m.immuneCycle < m.cycle) m.takeDamage(0.006 * this.damageScale())
                        }
                    }
                    if (this.timer < -60) { this.state = "idle"; this.timer = Math.max(70, 150 - 60 * rage) }
                }
                // draw: a warm goddess with braided hair, flowers and a flowing gown
                const face = pp.x < bp.x ? -1 : 1, sw = Math.sin(t * 0.05), sw2 = Math.sin(t * 0.05 + 1.2)
                ctx.save(); ctx.translate(bp.x, bp.y)
                const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, 200); gl.addColorStop(0, "rgba(255,190,150,0.35)"); gl.addColorStop(1, "rgba(255,190,150,0)"); ctx.fillStyle = gl; ctx.fillRect(-200, -200, 400, 400)
                ctx.scale(face, 1)
                ctx.fillStyle = "#3a1c14"; ctx.beginPath(); ctx.moveTo(-10, -68); ctx.bezierCurveTo(-56 + sw * 5, -40, -60 + sw2 * 8, 40, -34 + sw * 10, 110); ctx.bezierCurveTo(-24, 70, -8, 30, 4, -14); ctx.closePath(); ctx.fill() // long braid
                ctx.strokeStyle = "rgba(255,170,110,0.4)"; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-34 + sw * 6, 20 + i * 15); ctx.lineTo(-24 + sw2 * 6, 28 + i * 15); ctx.stroke() }
                const rg = ctx.createLinearGradient(0, -30, 0, 120); rg.addColorStop(0, "#f0a060"); rg.addColorStop(1, "#c84a58")
                ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(-22, -26); ctx.quadraticCurveTo(-56, 40, -46, 112 + sw * 3); ctx.quadraticCurveTo(0, 126, 48, 108 + sw2 * 3); ctx.quadraticCurveTo(56, 40, 22, -26); ctx.closePath(); ctx.fill()
                ctx.strokeStyle = "rgba(120,30,40,0.3)"; ctx.lineWidth = 2; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 6, 20); ctx.quadraticCurveTo(i * 9, 70, i * 13, 112); ctx.stroke() }
                ctx.strokeStyle = "#f6d070"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-22, -22); ctx.quadraticCurveTo(0, 4, 22, -22); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-24, 34); ctx.quadraticCurveTo(0, 46, 26, 34); ctx.stroke()
                ctx.fillStyle = "#e8b890"; ctx.beginPath(); ctx.moveTo(-8, -34); ctx.lineTo(10, -34); ctx.lineTo(14, -22); ctx.quadraticCurveTo(0, -12, -14, -22); ctx.fill()
                ctx.fillStyle = "#f0c8a0"; ctx.beginPath(); ctx.moveTo(-18, -62); ctx.quadraticCurveTo(-20, -38, -4, -30); ctx.quadraticCurveTo(14, -32, 20, -52); ctx.quadraticCurveTo(22, -76, 0, -80); ctx.quadraticCurveTo(-18, -80, -18, -62); ctx.fill()
                ctx.fillStyle = "#3a1c14"; ctx.beginPath(); ctx.moveTo(-22, -58); ctx.quadraticCurveTo(-26, -92, 2, -90); ctx.quadraticCurveTo(26, -86, 22, -62); ctx.quadraticCurveTo(14, -74, -4, -72); ctx.quadraticCurveTo(-14, -70, -22, -58); ctx.fill()
                ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(10, -56, 6, 3.2, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = "#6a4a2a"; ctx.beginPath(); ctx.arc(11.5, -56, 2.6, 0, 6.283); ctx.fill()
                ctx.strokeStyle = "#2a160e"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(4, -57); ctx.quadraticCurveTo(10, -61, 16, -57); ctx.stroke(); ctx.beginPath(); ctx.moveTo(4, -64); ctx.quadraticCurveTo(10, -67, 17, -62); ctx.stroke()
                ctx.fillStyle = "#c2506a"; ctx.beginPath(); ctx.ellipse(10, -38, 4.5, 2, 0.1, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#ff9ac0"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-12 + i * 8, -78 + Math.abs(i - 2) * 3, 5, 0, 6.283); ctx.fill() }
                ctx.fillStyle = "#fff0a0"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-12 + i * 8, -78 + Math.abs(i - 2) * 3, 1.8, 0, 6.283); ctx.fill() }
                const open = this.state === "snare" || this.state === "charm" ? -14 : 0 // arms reach out as she casts
                ctx.strokeStyle = "#f0c8a0"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(14, -16); ctx.quadraticCurveTo(40, -2 + open, 54, 6 + open * 1.5); ctx.stroke()
                const hg = ctx.createRadialGradient(56, 6 + open * 1.5, 0, 56, 6 + open * 1.5, 40); hg.addColorStop(0, "rgba(255,200,150,0.9)"); hg.addColorStop(1, "rgba(255,200,150,0)"); ctx.fillStyle = hg; ctx.fillRect(16, -34 + open * 1.5, 80, 80)
                ctx.restore()
            }, "calypso")
            S.lockExit(() => boss, "the grotto quiets. the way is open")

            //----- scenery -----
            const fire = story.makeDrift(34, 81), pet = story.makeDrift(26, 82)
            S.back(() => {
                story.layer(0, (W, H) => { const gg = ctx.createRadialGradient(W * 0.3, H * 0.62, 0, W * 0.3, H * 0.62, H * 0.9); gg.addColorStop(0, "rgba(255,190,130,0.55)"); gg.addColorStop(1, "rgba(255,190,130,0)"); ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H); const sea = ctx.createLinearGradient(0, H * 0.62, 0, H * 0.82); sea.addColorStop(0, "rgba(255,170,130,0.7)"); sea.addColorStop(1, "rgba(120,100,160,0.85)"); ctx.fillStyle = sea; ctx.fillRect(0, H * 0.62, W, H * 0.2) })
                story.layer(0.1, (W, H, sx) => { ctx.fillStyle = "rgba(110,90,120,0.45)"; story.tile(sx, 1300, W, x => { ctx.beginPath(); ctx.moveTo(x, H * 0.66); ctx.quadraticCurveTo(x + 260, H * 0.48, x + 520, H * 0.66); ctx.fill() }) })
                story.layer(0.3, (W, H, sx) => { story.tile(sx, 460, W, x => { ctx.strokeStyle = "rgba(60,90,50,0.6)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, H * 0.86); ctx.quadraticCurveTo(x + 14, H * 0.7, x + 52, H * 0.6); ctx.stroke(); ctx.fillStyle = "rgba(70,120,60,0.55)"; for (const [dx, dy] of [[52, -0.6], [74, -0.58], [30, -0.58]]) { ctx.beginPath(); ctx.arc(x + dx, H * 0.6 + 6, 26, 0, 6.283); ctx.fill() } }) })
            })
            S.mid(() => {
                const v = story.view()
                // the four springs, alders and cypresses, and grapevines (Homer's description of the island)
                for (const [x, y] of [[300, 0], [900, -100], [1500, -220], [2150, -340], [2700, -220], [3300, -100]]) { ctx.strokeStyle = "#4a3828"; ctx.lineWidth = 11; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 130); ctx.stroke(); ctx.fillStyle = "#5a9a58"; for (const [dx, dy, r] of [[6, -150, 44], [-30, -126, 30], [42, -128, 32]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 6.283); ctx.fill() }; ctx.strokeStyle = "#78ba5c"; ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + k * 12 - 10, y - 110); ctx.quadraticCurveTo(x + k * 12 + Math.sin(S.frame * 0.04 + k) * 6, y - 70, x + k * 12 - 4, y - 36); ctx.stroke(); ctx.fillStyle = "#9a4aa8"; ctx.beginPath(); ctx.arc(x + k * 12 - 4, y - 34, 5, 0, 6.283); ctx.fill() } }
                for (const [x, y] of [[560, 0], [1040, -100], [1700, -220]]) { ctx.fillStyle = "#e8b8c8"; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + k * 14, y - 10 - (k % 2) * 6, 7, 0, 6.283); ctx.fill() } }
                // a loom by the grotto door and Odysseus' empty seat facing the sea
                ctx.strokeStyle = "#6a4a2a"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(4150, -200); ctx.lineTo(4150, -420); ctx.moveTo(4320, -200); ctx.lineTo(4320, -420); ctx.moveTo(4140, -410); ctx.lineTo(4330, -410); ctx.stroke(); ctx.strokeStyle = "rgba(255,230,200,0.7)"; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(4165 + i * 18, -406); ctx.lineTo(4165 + i * 18, -250); ctx.stroke() }
                ctx.fillStyle = "#8a6a4a"; ctx.fillRect(5100, -250, 50, 50); ctx.fillRect(5100, -300, 10, 50)
                // hanging vines and glowing crystals in the grotto roof
                for (let x = 4150; x < 6650; x += 120) { ctx.strokeStyle = "#4a8a3a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, -900); ctx.quadraticCurveTo(x + Math.sin(S.frame * 0.02 + x) * 10, -780, x + 6, -640 - (x % 240)); ctx.stroke() }
                for (const x of [4400, 5000, 5700, 6300]) { const gg = ctx.createRadialGradient(x, -880, 0, x, -880, 120); gg.addColorStop(0, "rgba(255,200,160,0.5)"); gg.addColorStop(1, "rgba(255,200,160,0)"); ctx.fillStyle = gg; ctx.fillRect(x - 120, -1000, 240, 240); ctx.fillStyle = "#ffd8b0"; ctx.beginPath(); ctx.moveTo(x - 10, -900); ctx.lineTo(x, -850); ctx.lineTo(x + 10, -900); ctx.fill() }
            })
            S.front(() => {
                const v = story.view()
                story.drift(pet, S.frame, v, [255, 170, 200], 6, { speedX: 0.2, speedY: 0.1, glow: false, alpha: 0.9 })
                story.drift(fire, S.frame, v, [255, 210, 150], 4, { speedX: 0.1, speedY: -0.15, glow: true, additive: true, alpha: 0.8 })
                story.layer(0, (W, H) => { const gg = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H); gg.addColorStop(0, "rgba(120,40,40,0)"); gg.addColorStop(1, "rgba(120,40,40,0.22)"); ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H) })
            })
        },
    })

    //*********************************************************************
    // ITHACA: the hall, and the suitors
    //*********************************************************************
    story.chapter({
        id: "odysseyIthaca",
        book: "Book XXII",
        time: "evening",
        zoom: 1700,
        bg: "#c88a60",
        map: "#6a5444",
        block: "#c8a070",
        terrain: { marble: { top: "#f0e0c8", body1: "#d8c4a4", body2: "#9a8468", speck: "#fff4e0", line: "#7a6448" }, wood: { top: "#c89a5a", body1: "#a8743c", body2: "#6e4a28", speck: "#d8b078", line: "#3e2810" } },
        fallHeight: 2300,
        build(S) {
            level.setPosToSpawn(100, -40)
            level.exit.x = 6600; level.exit.y = -320
            level.enter.x = 50; level.enter.y = -20
            S.rect(-600, -1800, 300, 3600, "rock")
            S.rect(-300, 0, 1200, 1400, "sand")             // the road up from the harbor
            S.rect(900, -80, 400, 1480, "rock"); S.rect(1300, -160, 400, 1560, "rock"); S.rect(1700, -240, 400, 1640, "rock") // steps to the gate
            S.rect(2100, -300, 4600, 1700, "marble")         // the great hall
            S.rect(6700, -1800, 300, 3600, "rock")
            S.rect(1900, -1500, 4800, 300, "wood")           // roof beams
            for (const [x, y, w] of [[2700, -580, 260], [3500, -720, 260], [4300, -580, 260], [5100, -720, 260]]) S.rect(x, y, w, 32, "wood") // the balcony
            for (const x of [3000, 3900, 4800]) S.rect(x, -430, 220, 34, "wood") // banquet tables you can jump on
            S.block(1100, -140, 70, 60); S.block(2500, -360, 90, 60)

            const s = "#d87a8a"
            S.mob("starter", 1000, -140, { fill: s }); S.mob("slasher", 1500, -220, { fill: "#a85a6a" })
            S.mob("starter", 2400, -360, { fill: s }); S.mob("hopper", 2700, -380, { fill: s }); S.mob("shooter", 3000, -520, { fill: "#a85a6a" })
            S.mob("slasher", 3300, -380, { fill: "#a85a6a" }); S.mob("flutter", 3600, -800, { fill: "#f0b0b8" }); S.mob("starter", 3800, -380, { fill: s })
            S.mob("shooter", 4300, -700, { fill: "#a85a6a" }); S.mob("hopper", 4500, -380, { fill: s }); S.mob("slasher", 4900, -380, { fill: "#a85a6a" }); S.mob("starter", 5200, -380, { fill: s })
            powerUps.chooseRandomPowerUp(2750, -640); powerUps.chooseRandomPowerUp(3550, -780); powerUps.chooseRandomPowerUp(5150, -780)
            powerUps.spawn(1500, -220, "heal", false); powerUps.spawn(3200, -360, "ammo", false); powerUps.spawn(4600, -360, "heal", false); powerUps.spawn(5600, -360, "heal", false)
            S.startingPowerUps(100, -80)

            //----- boss: Antinous, the boldest of the suitors -----
            const floor = -300
            const boss = makeBoss(S, 6000, floor - 70, 62, "#e08aa0", 0.012, 0.15, false)
            boss.state = "idle"; boss.timer = 100; boss.dashX = 0; boss.half = false; boss.stoodUp = 0
            boss.onDeath = function () { powerUps.spawnBossPowerUp(this.position.x, this.position.y); story.dialogue([["antinous", "Odysseus... it was you all along."]]) }
            boss.do = story.safe(function () {
                const bp = this.position, pp = player.position, t = simulation.cycle
                this.base()
                if (!this.talked && pp.x > 4400) { this.talked = true; story.dialogue([["antinous", "A beggar in the hall of kings? Take him!"]]) }
                if (!this.half && this.health < 0.5) { this.half = true; story.dialogue([["antinous", "Stand, all of you! Kill him!"]]) }
                this.timer--
                const rage = 1 - this.health
                const gy = floor - 62
                if (this.state === "idle") {
                    hover(this, Math.max(5200, Math.min(6500, bp.x + (pp.x > bp.x ? 3 : -3) * 0.5)), gy, 0.2)
                    if (this.timer < 0) { this.state = Math.random() < 0.55 ? "arrows" : "rush"; this.timer = this.state === "arrows" ? 55 : 45; this.dashX = Math.max(5100, Math.min(6500, pp.x)) }
                } else if (this.state === "arrows") { // he draws the great bow
                    hover(this, bp.x, gy, 0.2)
                    const hand = { x: bp.x + (pp.x > bp.x ? 50 : -50), y: bp.y - 20 }
                    const a0 = Math.atan2(pp.y - hand.y, pp.x - hand.x)
                    if (this.timer > 0) { ctx.strokeStyle = "rgba(255,220,180,0.4)"; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.lineTo(hand.x + Math.cos(a0) * 1800, hand.y + Math.sin(a0) * 1800); ctx.stroke(); ctx.setLineDash([]) }
                    if (this.timer === 0) { const n = this.half ? 3 : 1; for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.16; bolt(hand.x, hand.y, Math.cos(a) * 26, Math.sin(a) * 26, 9, 3, "#e8e0d0", 0.06, 120, 0) } }
                    if (this.timer < -22) { this.state = "idle"; this.timer = Math.max(60, 130 - 60 * rage) }
                } else if (this.state === "rush") { // he charges with a shield
                    if (this.timer > 0) hover(this, bp.x, gy, 0.2)
                    else { hover(this, this.dashX, gy, 0.12); if (Math.abs(bp.x - this.dashX) < 30 || this.timer < -40) { this.state = "idle"; this.timer = Math.max(60, 130 - 60 * rage) } }
                }
                // draw: a rich suitor in purple with a gold circlet, bow and round shield
                const face = pp.x < bp.x ? -1 : 1, bounce = this.state === "rush" && this.timer < 0 ? Math.sin(t * 0.7) * 4 : 0
                ctx.save(); ctx.translate(bp.x, bp.y + bounce); ctx.scale(face, 1)
                ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.beginPath(); ctx.ellipse(0, 70, 44, 8, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#4a3028"; ctx.fillRect(-20, 40, 15, 30); ctx.fillRect(6, 40, 15, 30)
                ctx.fillStyle = "#7a2a5a"; ctx.beginPath(); ctx.moveTo(-30, -26); ctx.quadraticCurveTo(-40, 30, -34, 52); ctx.lineTo(34, 52); ctx.quadraticCurveTo(40, 30, 30, -26); ctx.closePath(); ctx.fill()
                ctx.fillStyle = "#f0c850"; ctx.fillRect(-34, 46, 68, 7); ctx.fillRect(-28, 8, 56, 6)
                ctx.fillStyle = "#e0b890"; ctx.beginPath(); ctx.ellipse(0, -48, 22, 26, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#2a1a14"; ctx.beginPath(); ctx.ellipse(-2, -62, 26, 16, 0, Math.PI, 0); ctx.fill()
                ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(10, -52, 5, 3, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(11, -52, 2, 0, 6.283); ctx.fill()
                ctx.strokeStyle = "#2a1a14"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(2, -60); ctx.lineTo(16, -56); ctx.stroke()
                ctx.strokeStyle = "#f0c850"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-2, -64, 21, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke()
                ctx.fillStyle = "#b8562a"; ctx.beginPath(); ctx.arc(-34, 8, 34, 0, 6.283); ctx.fill(); ctx.fillStyle = "#f0c850"; ctx.beginPath(); ctx.arc(-34, 8, 10, 0, 6.283); ctx.fill(); ctx.strokeStyle = "#f0c850"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-34, 8, 30, 0, 6.283); ctx.stroke()
                const draw = this.state === "arrows" ? 1 - Math.max(0, this.timer) / 55 : 0
                ctx.strokeStyle = "#5a3820"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(44, -4, 50, -1.1, 1.1); ctx.stroke()
                ctx.strokeStyle = "#ddd"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(44 + Math.cos(-1.1) * 50, -4 + Math.sin(-1.1) * 50); ctx.lineTo(44 - draw * 30, -4); ctx.lineTo(44 + Math.cos(1.1) * 50, -4 + Math.sin(1.1) * 50); ctx.stroke()
                ctx.strokeStyle = "#e0b890"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(24, -14); ctx.lineTo(44 - draw * 30, -4); ctx.stroke()
                ctx.restore()
            }, "antinous")
            S.lockExit(() => boss, "the hall is yours again. the way is open")

            //----- scenery -----
            const embers = story.makeDrift(30, 91)
            const wall = (W, H, sx) => { // far wall with painted frieze
                ctx.fillStyle = "rgba(190,130,90,0.7)"; ctx.fillRect(0, 0, W, H)
                ctx.fillStyle = "rgba(120,70,50,0.35)"; ctx.fillRect(0, H * 0.18, W, 18); ctx.fillRect(0, H * 0.7, W, 14)
                story.tile(sx, 220, W, x => { ctx.fillStyle = "rgba(120,60,40,0.4)"; ctx.beginPath(); ctx.arc(x + 40, H * 0.18 + 40, 18, 0, 6.283); ctx.fill(); ctx.fillRect(x + 20, H * 0.18 + 62, 40, 8) })
            }
            S.back(() => {
                story.layer(0.12, (W, H, sx) => wall(W, H, sx))
                story.layer(0.25, (W, H, sx) => { story.tile(sx, 520, W, x => { ctx.fillStyle = "rgba(235,215,185,0.75)"; ctx.fillRect(x, 0, 44, H); ctx.fillStyle = "rgba(120,80,60,0.2)"; for (let i = 1; i < 4; i++) ctx.fillRect(x + i * 11, 0, 3, H) }) })
            })
            S.mid(() => {
                const v = story.view()
                // the road: olive trees and the harbor gate
                for (const [x, y] of [[300, 0], [700, 0]]) { ctx.strokeStyle = "#5a4630"; ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 10, y - 70, x + 8, y - 120); ctx.stroke(); ctx.fillStyle = "#7a9a58"; for (const [dx, dy, r] of [[8, -140, 42], [-28, -120, 30], [42, -124, 32]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 6.283); ctx.fill() } }
                // columns and braziers along the great hall
                for (const x of [2400, 3250, 4100, 4950, 5800, 6450]) { ctx.fillStyle = "#f3e8d8"; ctx.fillRect(x, -1200, 60, 900); ctx.fillStyle = "rgba(120,100,90,0.25)"; for (let i = 1; i < 5; i++) ctx.fillRect(x + i * 11, -1200, 3, 900); ctx.fillStyle = "#e0d0b8"; ctx.fillRect(x - 8, -1214, 76, 14); ctx.fillRect(x - 8, -314, 76, 14) }
                for (const x of [2850, 3700, 4550, 5400, 6250]) { ctx.fillStyle = "#6a5a3e"; ctx.fillRect(x - 4, -380, 8, 80); ctx.beginPath(); ctx.moveTo(x - 26, -386); ctx.lineTo(x + 26, -386); ctx.lineTo(x + 16, -366); ctx.lineTo(x - 16, -366); ctx.fill(); const f = Math.sin(S.frame * 0.22 + x) * 4; ctx.fillStyle = "#ff9a2e"; ctx.beginPath(); ctx.moveTo(x - 14, -386); ctx.quadraticCurveTo(x - 8 + f, -426, x + f, -446); ctx.quadraticCurveTo(x + 10, -420, x + 14, -386); ctx.fill(); const gg = ctx.createRadialGradient(x, -410, 0, x, -410, 200); gg.addColorStop(0, "rgba(255,170,80,0.4)"); gg.addColorStop(1, "rgba(255,170,80,0)"); ctx.fillStyle = gg; ctx.fillRect(x - 200, -610, 400, 400) }
                // the feast: long tables with cups, platters and toppled stools
                ctx.fillStyle = "#8a5a32"; for (const x of [3000, 3900, 4800]) { ctx.fillRect(x - 10, -440, 240, 12); ctx.fillRect(x, -428, 12, 128); ctx.fillRect(x + 208, -428, 12, 128); ctx.fillStyle = "#e8d08a"; ctx.beginPath(); ctx.ellipse(x + 60, -446, 28, 7, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = "#c04a4a"; ctx.beginPath(); ctx.arc(x + 130, -452, 8, 0, 6.283); ctx.fill(); ctx.fillStyle = "#9a4a8a"; ctx.fillRect(x + 170, -470, 12, 28); ctx.fillStyle = "#8a5a32" }
                // the bow of Odysseus hung on the wall, and a shield rack
                ctx.strokeStyle = "#5a3820"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(5600, -700, 90, -1.2, 1.2); ctx.stroke(); ctx.strokeStyle = "#ddd"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(5600 + Math.cos(-1.2) * 90, -700 + Math.sin(-1.2) * 90); ctx.lineTo(5600 + Math.cos(1.2) * 90, -700 + Math.sin(1.2) * 90); ctx.stroke()
                if (S.exitLocked) { ctx.fillStyle = "#6a4a30"; ctx.fillRect(6540, -480, 120, 180); ctx.strokeStyle = "#f0d070"; ctx.lineWidth = 4; ctx.strokeRect(6540, -480, 120, 180); ctx.beginPath(); ctx.moveTo(6600, -480); ctx.lineTo(6600, -300); ctx.stroke() }
            })
            S.front(() => {
                const v = story.view()
                story.drift(embers, S.frame, v, [255, 190, 110], 3, { speedX: 0.05, speedY: -0.3, glow: true, additive: true, alpha: 0.8 })
                story.layer(0, (W, H) => { const gg = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H); gg.addColorStop(0, "rgba(80,30,10,0)"); gg.addColorStop(1, "rgba(80,30,10,0.3)"); ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H) })
            })
        },
    })

    // Helios, Calypso and Ithaca come after Scylla and before the ending
    insert(["odysseyHelios", "odysseyCalypso", "odysseyIthaca"], "odysseyScylla")
})()
