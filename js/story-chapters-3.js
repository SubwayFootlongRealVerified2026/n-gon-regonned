// story-chapters-3.js - N-Gon Re-Gonned: more Odyssey chapters (needs story-mode.js, story-chapters.js and story-chapters-2.js loaded first)
//   Aeolus' winds, the Laestrygonians, the Underworld, the Sirens, Scylla and Charybdis
;(function () {
    "use strict"
    if (!window.story || story.chapters3Loaded) return
    story.chapters3Loaded = true
    const rng = story.rng

    Object.assign(story.speakers, {
        aeolus: { name: "The Unbound Winds", color: "#bfe8ff", accent: "uk", silentDelay: 2500 },
        antiphates: { name: "Antiphates", color: "#ff9a70", accent: "in", silentDelay: 2500 },
        gorgon: { name: "The Gorgon", color: "#9ff0a0", accent: "uk", silentDelay: 2500 },
        sirens: { name: "The Sirens", color: "#ffc4e8", accent: "uk", silentDelay: 2500 },
    })

    story.order = ["odysseyLotus", "odysseyCyclops", "odysseyAeolus", "odysseyLaestry", "odysseyCirce", "odysseyUnder", "odysseySirens", "odysseyScylla", "odysseyEnd"]
    const fixOrder = () => { story.order = story.order.filter(id => story.defs[id]) }

    //*********************************************************************
    // shared boss helpers
    //*********************************************************************
    function makeBoss(S, x, y, radius, fillColor, density, reduction, pin) {
        mobs.spawn(x, y, 8, radius, fillColor)
        const b = mob[mob.length - 1]
        S.boss = b
        b.isBoss = true
        b.damageReduction = reduction
        b.fill = "transparent"; b.stroke = "transparent"
        b.leaveBody = false; b.isDropPowerUp = false
        b.seeAtDistance2 = 9e9
        Matter.Body.setDensity(b, density + 0.0005 * (simulation.difficultyMode || 1))
        if (pin) spawn.fixInPlace(b, 1, 1, 30)
        b.talked = false
        b.base = () => {
            b.checkStatus()
            if (b.healthBar1) b.healthBar1()
            b.seePlayer.recall = 1; b.seePlayer.position = { x: player.position.x, y: player.position.y }; b.seePlayer.yes = true
        }
        return b
    }
    function hover(b, tx, ty, k = 0.15) { // glide to a point, ignoring physics
        Matter.Body.setPosition(b, { x: b.position.x + (tx - b.position.x) * k, y: b.position.y + (ty - b.position.y) * k })
        Matter.Body.setVelocity(b, { x: 0, y: 0 })
    }
    function bolt(x, y, vx, vy, r, sides, fillColor, dmg, life, g, push) { // a mob bullet that hurts (and maybe shoves) the player
        spawn.bullet(x, y, 1, r, sides)
        const b = mob[mob.length - 1]
        b.fill = fillColor; b.timeLeft = life || 260; b.g = g || 0
        Matter.Body.setVelocity(b, { x: vx, y: vy })
        b.onHit = function () {
            m.takeDamage(dmg * this.damageScale())
            if (push) { const sp = Math.hypot(this.velocity.x, this.velocity.y) || 1; Matter.Body.setVelocity(player, { x: player.velocity.x + this.velocity.x / sp * push, y: player.velocity.y + this.velocity.y / sp * push * 0.6 }) }
            this.death()
        }
        return b
    }
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
    const onceRects = (S, list, styleName) => { for (const r of list) S.rect(r[0], r[1], r[2], r[3], r[4] || styleName) }

    // art
    function cloud(x, y, s, a) {
        ctx.fillStyle = `rgba(255,255,255,${a})`
        for (const [dx, dy, r] of [[0, 0, 60], [55, -20, 70], [120, 0, 58], [60, 18, 62], [-40, 14, 40], [160, 16, 40]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 6.283); ctx.fill() }
    }
    function giantSpear(x, y, ang, len) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang)
        ctx.strokeStyle = "#6a4a2a"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-len * 0.4, 0); ctx.lineTo(len * 0.6, 0); ctx.stroke()
        ctx.fillStyle = "#cfd4da"; ctx.beginPath(); ctx.moveTo(len * 0.6, -16); ctx.lineTo(len * 0.8, 0); ctx.lineTo(len * 0.6, 16); ctx.fill()
        ctx.restore()
    }
    function wisp(x, y, s, frame, seed, a) { // a drifting ghost
        const b = Math.sin(frame * 0.03 + seed) * 8
        ctx.fillStyle = `rgba(190,215,255,${a})`
        ctx.beginPath(); ctx.arc(x, y + b - 30 * s, 22 * s, Math.PI, 0); ctx.lineTo(x + 22 * s, y + b + 20 * s); for (let i = 3; i >= 0; i--) ctx.lineTo(x + (i * 11 - 22 + 11) * s * 0.9, y + b + (i % 2 ? 6 : 24) * s); ctx.closePath(); ctx.fill()
        ctx.fillStyle = `rgba(20,30,60,${a})`; ctx.beginPath(); ctx.arc(x - 8 * s, y + b - 30 * s, 3.5 * s, 0, 6.283); ctx.arc(x + 8 * s, y + b - 30 * s, 3.5 * s, 0, 6.283); ctx.fill()
    }

    //*********************************************************************
    // AEOLUS: the floating isle of the winds
    //*********************************************************************
    story.chapter({
        id: "odysseyAeolus",
        book: "Book X",
        time: "morning",
        zoom: 1800,
        bg: "#bfe3f5",
        map: "#7d8a9c",
        block: "#d9e4ee",
        terrain: { grass: { top: "#b4e08a", body1: "#8d7a62", body2: "#5a4a3c", speck: "#cbb89a", line: "#3c3026" } },
        fallHeight: 1700,
        build(S) {
            level.setPosToSpawn(100, -40)
            level.exit.x = 7650; level.exit.y = -260
            level.enter.x = 50; level.enter.y = -20
            const isles = [[-300, 0, 1000], [900, -80, 500], [1600, -200, 450], [2250, -100, 500], [2950, -260, 420], [3570, -150, 550], [4320, -300, 450], [4970, -180, 500]]
            S.rect(-600, -1800, 300, 3600, "rock")
            for (const [x, y, w] of isles) S.rect(x, y, w, 420, "grass")
            S.rect(5670, -240, 2300, 420, "grass")      // the arena isle
            S.rect(7970, -1800, 300, 3600, "rock")
            for (const [x, y, w, h] of [[2400, -380, 240, 34], [4450, -560, 220, 34], [6000, -520, 240, 34], [6800, -680, 240, 34], [7500, -520, 240, 34]]) S.rect(x, y, w, h, "marble")
            S.block(500, -60, 70, 60); S.block(3100, -320, 70, 60); S.block(6400, -300, 80, 60)

            for (const [x, y, c] of [[1100, -200, "#e6f1ff"], [1800, -300, "#e6f1ff"], [2500, -480, "#e6f1ff"], [3100, -360, "#e6f1ff"], [3800, -260, "#e6f1ff"], [4550, -660, "#e6f1ff"], [5200, -300, "#e6f1ff"]]) S.mob("flutter", x, y, { fill: c })
            S.mob("hopper", 1150, -180, { fill: "#dfe9f5" }); S.mob("starter", 2350, -200, { fill: "#cfe0f5" }); S.mob("hopper", 3700, -260, { fill: "#dfe9f5" })
            S.mob("shooter", 4100, -300, { fill: "#a8c8e8" }); S.mob("slasher", 5100, -300, { fill: "#8aa8c8" }); S.mob("flutter", 6200, -700, { fill: "#e6f1ff" })
            powerUps.chooseRandomPowerUp(2480, -440); powerUps.chooseRandomPowerUp(4530, -620)
            powerUps.spawn(1700, -260, "heal", false); powerUps.spawn(3700, -210, "ammo", false); powerUps.spawn(5700, -300, "heal", false)
            S.startingPowerUps(100, -80)

            //----- boss: the Unbound Winds -----
            const home = { x: 6850, y: -780 }
            const boss = makeBoss(S, home.x, home.y, 78, "#bfe8ff", 0.012, 0.15, false)
            boss.state = "float"; boss.timer = 150; boss.aim = 0; boss.orbs = []; boss.dashTo = null; boss.half = false
            const orbs = () => {
                boss.orbs = boss.orbs.filter(o => o.alive)
                for (let i = boss.orbs.length; i < 4 && boss.alive; i++) {
                    spawn.orbital(boss, 230, i * 1.571 + simulation.cycle * 0.012, 0.016)
                    const o = mob[mob.length - 1]; o.fill = "#e8f6ff"; o.stroke = "#8fc8ee"; boss.orbs.push(o)
                }
            }
            orbs()
            boss.onDeath = function () {
                powerUps.spawnBossPowerUp(this.position.x, this.position.y)
                for (const o of this.orbs) if (o.alive) o.death()
                story.dialogue([["aeolus", "Fine. Go. The winds will not carry you again."]])
            }
            boss.do = story.safe(function () {
                const bp = this.position, pp = player.position
                this.base()
                if (simulation.cycle % 100 === 0) orbs()
                if (!this.talked && pp.x > 5400) { this.talked = true; story.dialogue([["aeolus", "I gave you a gentle wind home, and your men tore it open. Now feel the storm."]]) }
                if (!this.half && this.health < 0.5) { this.half = true; story.dialogue([["aeolus", "North! South! East! West! Together!"]]) }
                this.timer--
                const rage = 1 - this.health
                if (this.state === "float") {
                    hover(this, home.x + Math.cos(simulation.cycle * 0.02) * 520, home.y + Math.sin(simulation.cycle * 0.037) * 150 - rage * 60, 0.08)
                    if (this.timer < 0) { this.state = Math.random() < 0.5 ? "gust" : "dash"; this.timer = this.state === "gust" ? 70 : 60; this.dashTo = null }
                } else if (this.state === "gust") {
                    hover(this, bp.x, bp.y, 0.02)
                    this.aim = Math.atan2(pp.y - bp.y, pp.x - bp.x)
                    if (this.timer > 0) { ctx.strokeStyle = `rgba(200,235,255,${0.2 + 0.4 * (1 - this.timer / 70)})`; ctx.lineWidth = 6; ctx.setLineDash([16, 12]); ctx.beginPath(); ctx.moveTo(bp.x, bp.y); ctx.lineTo(bp.x + Math.cos(this.aim) * 1600, bp.y + Math.sin(this.aim) * 1600); ctx.stroke(); ctx.setLineDash([]) }
                    if (this.timer === 0) {
                        const n = this.health < 0.5 ? 3 : 1
                        for (let i = 0; i < n; i++) { const a = this.aim + (i - (n - 1) / 2) * 0.3; bolt(bp.x, bp.y, Math.cos(a) * 15, Math.sin(a) * 15, 28, 6, "#dff3ff", 0.03, 200, 0, 22) }
                    }
                    if (this.timer < -30) { this.state = "float"; this.timer = Math.max(70, 150 - 70 * rage) }
                } else if (this.state === "dash") { // the wind rushes at where you stood
                    if (!this.dashTo && this.timer <= 0) this.dashTo = { x: pp.x, y: pp.y }
                    if (this.dashTo) {
                        hover(this, this.dashTo.x, this.dashTo.y, 0.14)
                        if (Math.hypot(bp.x - this.dashTo.x, bp.y - this.dashTo.y) < 40 || this.timer < -50) { this.state = "float"; this.timer = Math.max(80, 160 - 70 * rage) }
                    } else { ctx.strokeStyle = "rgba(200,235,255,0.5)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bp.x, bp.y, 100 + this.timer, 0, 6.283); ctx.stroke() }
                }
                // draw: a cloud-bodied wind spirit with a stern face and swirling hair
                const t = simulation.cycle
                ctx.save(); ctx.translate(bp.x, bp.y)
                const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 240); g.addColorStop(0, "rgba(220,243,255,0.45)"); g.addColorStop(1, "rgba(220,243,255,0)"); ctx.fillStyle = g; ctx.fillRect(-240, -240, 480, 480)
                ctx.strokeStyle = "rgba(235,248,255,0.85)"; ctx.lineWidth = 7; ctx.lineCap = "round"
                for (let i = 0; i < 6; i++) { const a = i * 1.047 + t * 0.03; ctx.beginPath(); for (let k = 0; k <= 14; k++) { const r = 70 + k * 9, aa = a + k * 0.17; k ? ctx.lineTo(Math.cos(aa) * r, Math.sin(aa) * r) : ctx.moveTo(Math.cos(aa) * r, Math.sin(aa) * r) } ctx.stroke() }
                cloud(-82, 6, 1.0, 0.95)
                ctx.fillStyle = "#f4fbff"; ctx.beginPath(); ctx.arc(0, 0, 72, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#cfe6f5"; ctx.beginPath(); ctx.arc(0, 36, 40, 0, Math.PI); ctx.fill()
                ctx.strokeStyle = "#5d7fa0"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-42, -26); ctx.lineTo(-12, -14); ctx.moveTo(42, -26); ctx.lineTo(12, -14); ctx.stroke()
                ctx.fillStyle = "#4a6e92"; ctx.beginPath(); ctx.ellipse(-24, -6, 9, 6, 0, 0, 6.283); ctx.ellipse(24, -6, 9, 6, 0, 0, 6.283); ctx.fill()
                const blow = this.state === "gust" ? Math.max(0, 1 - this.timer / 70) : 0
                ctx.fillStyle = "#3a587a"; ctx.beginPath(); ctx.ellipse(0, 28, 14 + blow * 10, 9 + blow * 12, 0, 0, 6.283); ctx.fill()
                ctx.restore()
            }, "winds")
            S.lockExit(() => boss, "the winds die down. the way is open")

            //----- scenery -----
            const rr = rng(404)
            const cl = Array.from({ length: 16 }, () => ({ x: rr() * 3000, y: 0.1 + rr() * 0.7, s: 0.6 + rr() * 1.1, a: 0.5 + rr() * 0.4 }))
            const isl = Array.from({ length: 8 }, (_, i) => ({ x: i * 700 + rr() * 200, y: 0.25 + rr() * 0.45, w: 160 + rr() * 220 }))
            const streaks = story.makeDrift(40, 31)
            S.back(() => {
                story.layer(0.05, (W, H, sx) => { for (const i of isl) story.tile(sx + i.x, 5600, W, x => { ctx.fillStyle = "rgba(120,140,170,0.4)"; ctx.beginPath(); ctx.moveTo(x, H * i.y); ctx.lineTo(x + i.w, H * i.y); ctx.lineTo(x + i.w * 0.55, H * i.y + 120); ctx.fill(); ctx.fillStyle = "rgba(150,190,130,0.45)"; ctx.fillRect(x, H * i.y - 8, i.w, 10) }) })
                story.layer(0.1, (W, H, sx) => { for (const c of cl) story.tile(sx + c.x, 3200, W, x => cloud(x, H * c.y, c.s, c.a * 0.55)) })
                story.layer(0.25, (W, H, sx) => { story.tile(sx, 1100, W, x => cloud(x, H * 0.86, 2.2, 0.75)) })
            })
            S.mid(() => {
                const v = story.view()
                for (const [x, y, w] of isles.concat([[5670, -240, 2300]])) { // rock hanging under each isle, with roots
                    if (x > v.right || x + w < v.left) continue
                    ctx.fillStyle = "#6b5b4b"; ctx.beginPath(); ctx.moveTo(x + 20, y + 410); ctx.lineTo(x + w - 20, y + 410); ctx.lineTo(x + w * 0.5 + 40, y + 410 + 260 + (w % 90)); ctx.lineTo(x + w * 0.45, y + 410 + 300); ctx.closePath(); ctx.fill()
                    ctx.strokeStyle = "rgba(70,110,60,0.8)"; ctx.lineWidth = 4; for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x + w * k / 5, y + 410); ctx.quadraticCurveTo(x + w * k / 5 + 12, y + 460, x + w * k / 5 - 6, y + 520 + k * 8); ctx.stroke() }
                }
                // standing stones and a wind-bent tree on a few isles
                for (const [x, y] of [[600, 0], [1300, -80], [3200, -260], [4900, -180]]) { ctx.fillStyle = "#cdd6df"; ctx.fillRect(x, y - 120, 26, 120); ctx.fillRect(x - 6, y - 128, 38, 10) }
                for (const [x, y] of [[300, 0], [2000, -200], [3900, -150], [6300, -240], [7300, -240]]) { ctx.strokeStyle = "#5a4430"; ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10, y - 90, x + 60, y - 150); ctx.stroke(); ctx.fillStyle = "#6faa5a"; for (const [dx, dy] of [[60, -160], [90, -140], [40, -140], [75, -175]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 28, 0, 6.283); ctx.fill() } }
            })
            S.front(() => {
                const v = story.view()
                ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 2
                for (const p of streaks) { const x = v.left + (((p.x + S.frame * 0.004 * (1 + p.s)) % 1) * v.W), y = v.top + p.y * v.H; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 40, y - 6, x + 70, y + 6, x + 110 * p.s, y); ctx.stroke() }
            })
        },
    })

    //*********************************************************************
    // LAESTRYGONIANS: the burning harbor
    //*********************************************************************
    story.chapter({
        id: "odysseyLaestry",
        book: "Book X",
        time: "dusk",
        zoom: 1750,
        bg: "#c96a50",
        map: "#6a4a42",
        block: "#a88060",
        terrain: { rock: { top: "#b89a84", body1: "#7a5a4c", body2: "#42302a", speck: "#a88a76", line: "#2a1c18" } },
        fallHeight: 2200,
        build(S) {
            level.setPosToSpawn(100, -40)
            level.exit.x = 7350; level.exit.y = -20
            level.enter.x = 50; level.enter.y = -20
            S.rect(-600, -1800, 300, 3600, "rock")
            S.rect(-300, 0, 1000, 1400, "wood")             // the dock
            S.rect(700, -60, 700, 1460, "sand")
            S.rect(1400, -200, 500, 1600, "rock")
            S.rect(1900, -340, 500, 1740, "rock")
            S.rect(2400, -480, 700, 1880, "rock")
            S.rect(3100, -340, 500, 1740, "rock")
            S.rect(3600, -200, 500, 1600, "rock")
            S.rect(4100, -60, 500, 1460, "rock")
            S.rect(4600, 0, 2800, 1400, "rock")             // the bowl where the giant waits
            for (const [x, y, w] of [[2600, -760, 240], [5000, -300, 240], [5600, -440, 240], [6200, -300, 240]]) S.rect(x, y, w, 34, "wood")
            S.rect(7400, -1800, 300, 3600, "rock")
            S.block(500, -60, 70, 60); S.block(2700, -540, 70, 60); S.block(5300, -60, 90, 60)

            S.mob("starter", 1000, -140, { fill: "#d88a5a" }); S.mob("starter", 1250, -140, { fill: "#d88a5a" })
            S.mob("slasher", 1600, -260, { fill: "#c25a3a" }); S.mob("flutter", 2100, -520, { fill: "#f0a050" })
            S.mob("hopper", 2600, -560, { fill: "#d88a5a" }); S.mob("shooter", 2900, -560, { fill: "#c25a3a" })
            S.mob("slasher", 3300, -420, { fill: "#c25a3a" }); S.mob("flutter", 3700, -420, { fill: "#f0a050" })
            S.mob("starter", 3900, -300, { fill: "#d88a5a" }); S.mob("hopper", 4300, -140, { fill: "#d88a5a" }); S.mob("shooter", 4900, -100, { fill: "#c25a3a" })
            powerUps.chooseRandomPowerUp(2650, -820); powerUps.chooseRandomPowerUp(5650, -500)
            powerUps.spawn(1500, -260, "heal", false); powerUps.spawn(3200, -400, "ammo", false); powerUps.spawn(4700, -60, "heal", false)
            S.startingPowerUps(100, -80)

            //----- boss: Antiphates, king of the giants -----
            const boss = makeBoss(S, 6850, -150, 150, "#d08a60", 0.014, 0.15, true)
            boss.state = "idle"; boss.timer = 120; boss.talked = false; boss.sailors = []; boss.phase = 0; boss.lift = 0
            boss.onDeath = function () {
                powerUps.spawnBossPowerUp(this.position.x, this.position.y)
                for (const s of this.sailors) if (s.alive) s.death()
                story.dialogue([["antiphates", "My harbor... my feast... gone."]])
            }
            boss.do = story.safe(function () {
                const bp = this.position, pp = player.position
                this.base()
                if (!this.talked && pp.x > 5200) { this.talked = true; story.dialogue([["antiphates", "More little sailors! Come to the table, there is room in my belly!"]]) }
                if (this.phase === 0 && this.health < 0.5) {
                    this.phase = 1
                    story.dialogue([["antiphates", "Brothers! The ships! Sink them all!"]])
                    for (let k = 0; k < 3; k++) { spawn.slasher(bp.x - 500 - k * 120, bp.y - 100); const s = mob[mob.length - 1]; s.fill = "#c25a3a"; this.sailors.push(s) }
                }
                this.timer--
                const rage = 1 - this.health
                this.lift = 0
                if (this.state === "idle" && this.timer < 0) { this.state = Math.random() < 0.5 ? "stomp" : "spear"; this.timer = this.state === "stomp" ? 60 : 45 }
                else if (this.state === "stomp") {
                    this.lift = Math.max(0, Math.min(1, this.timer / 60))
                    if (this.timer > 0) { ctx.strokeStyle = "rgba(255,120,70,0.5)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(bp.x - 160, 4); ctx.lineTo(pp.x, 4); ctx.stroke() }
                    if (this.timer === 0) {
                        simulation.drawList.push({ x: bp.x - 130, y: -2, radius: 140, color: "rgba(255,180,100,0.5)", time: 14 })
                        for (const dy of this.health < 0.5 ? [-34, -90] : [-34]) { const w = bolt(bp.x - 180, dy, -11, 0, 30, 4, "#ffb070", 0.05, 220, 0); w.friction = 0; w.frictionAir = 0 }
                    }
                    if (this.timer < -25) { this.state = "idle"; this.timer = Math.max(70, 140 - 60 * rage) }
                } else if (this.state === "spear") {
                    const hand = { x: bp.x - 120, y: bp.y - 70 }
                    this.aim = Math.atan2(pp.y - hand.y, pp.x - hand.x)
                    if (this.timer > 0) { ctx.strokeStyle = "rgba(255,200,150,0.35)"; ctx.lineWidth = 3; ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.lineTo(hand.x + Math.cos(this.aim) * 1800, hand.y + Math.sin(this.aim) * 1800); ctx.stroke(); ctx.setLineDash([]) }
                    if (this.timer === 0) { const n = this.health < 0.5 ? 2 : 1; for (let i = 0; i < n; i++) { const a = this.aim + (i - (n - 1) / 2) * 0.2; bolt(hand.x, hand.y, Math.cos(a) * 24, Math.sin(a) * 24, 12, 3, "#e8e0d0", 0.06, 120, 0) } }
                    if (this.timer < -20) { this.state = "idle"; this.timer = Math.max(60, 130 - 60 * rage) }
                }
                // draw the giant: bronze helm, scarred face, spear
                const x = bp.x, y = bp.y, t = simulation.cycle
                ctx.save(); ctx.translate(x, y)
                ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(0, 148, 190, 20, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#8a5a42"; ctx.fillRect(-110, 60, 70, 90 - this.lift * 40); ctx.fillRect(40, 60, 70, 90)
                ctx.fillStyle = "#4a3028"; ctx.fillRect(-120, 130 - this.lift * 40, 90, 20); ctx.fillRect(30, 130, 90, 20)
                ctx.fillStyle = "#d08a60"; ctx.beginPath(); ctx.ellipse(0, 0, 125, 140, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#6e3a2a"; ctx.beginPath(); ctx.moveTo(-118, -20); ctx.quadraticCurveTo(0, 10, 118, -20); ctx.lineTo(125, 100); ctx.lineTo(-125, 100); ctx.fill()
                ctx.fillStyle = "#d0a050"; for (let i = 0; i < 6; i++) ctx.fillRect(-100 + i * 36, 70, 22, 20)
                ctx.strokeStyle = "#d08a60"; ctx.lineWidth = 46; ctx.lineCap = "round"
                ctx.beginPath(); ctx.moveTo(100, -50); ctx.quadraticCurveTo(160, 20, 130, 100); ctx.stroke()
                const lift = this.state === "spear" ? -50 * Math.min(1, (45 - Math.max(0, this.timer)) / 45) : 0
                ctx.beginPath(); ctx.moveTo(-100, -50); ctx.quadraticCurveTo(-170, 10 + lift, -150, -40 + lift); ctx.stroke()
                giantSpear(-150, -40 + lift, this.state === "spear" ? this.aim + Math.PI : -1.2, 320)
                ctx.fillStyle = "#d08a60"; ctx.beginPath(); ctx.ellipse(0, -112, 66, 62, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#b8864a"; ctx.beginPath(); ctx.ellipse(0, -130, 70, 50, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-70, -134, 140, 14); ctx.fillRect(-8, -134, 16, 60)
                ctx.fillStyle = "#c04a3a"; ctx.beginPath(); ctx.moveTo(0, -190); ctx.quadraticCurveTo(30, -230, 10, -250); ctx.quadraticCurveTo(-10, -220, 0, -190); ctx.fill()
                ctx.fillStyle = "#f7ecd8"; ctx.beginPath(); ctx.ellipse(-26, -108, 14, 10, 0, 0, 6.283); ctx.ellipse(26, -108, 14, 10, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#6a2a1a"; ctx.beginPath(); ctx.arc(-24, -107, 5, 0, 6.283); ctx.arc(28, -107, 5, 0, 6.283); ctx.fill()
                ctx.strokeStyle = "#2f1f14"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-46, -128); ctx.lineTo(-8, -116); ctx.moveTo(46, -128); ctx.lineTo(8, -116); ctx.stroke()
                ctx.strokeStyle = "#a84a3a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-40, -118); ctx.lineTo(-20, -84); ctx.stroke()
                ctx.fillStyle = "#2a1410"; ctx.beginPath(); ctx.ellipse(0, -72, 28, 12 + (this.state === "stomp" ? 8 : 0), 0, 0, 6.283); ctx.fill()
                ctx.restore()
            }, "antiphates")
            S.lockExit(() => boss, "the giants fall silent. the way is open")

            //----- scenery -----
            const sparks = story.makeDrift(60, 21), smoke = story.makeDrift(18, 2)
            const burning = (x, y, s) => { // a wrecked, burning ship
                ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
                ctx.fillStyle = "#2a1a16"; ctx.beginPath(); ctx.moveTo(-120, -10); ctx.quadraticCurveTo(-80, 30, 0, 30); ctx.lineTo(90, 26); ctx.quadraticCurveTo(130, 10, 150, -36); ctx.lineTo(120, -18); ctx.closePath(); ctx.fill()
                ctx.strokeStyle = "#1a100c"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(10, -10); ctx.lineTo(30, -110); ctx.stroke()
                for (let i = 0; i < 4; i++) { const f = Math.sin(S.frame * 0.2 + i * 2) * 5; ctx.fillStyle = ["#e8501e", "#ff9a2e", "#ffe27a"][i % 3]; ctx.beginPath(); ctx.moveTo(-70 + i * 40, -8); ctx.quadraticCurveTo(-76 + i * 40 + f, -60, -60 + i * 40 + f, -90 + i * 8); ctx.quadraticCurveTo(-40 + i * 40, -50, -46 + i * 40, -8); ctx.fill() }
                ctx.restore()
            }
            S.back(() => {
                story.layer(0, (W, H) => { const g = ctx.createRadialGradient(W * 0.25, H * 0.66, 0, W * 0.25, H * 0.66, H * 0.8); g.addColorStop(0, "rgba(255,130,50,0.6)"); g.addColorStop(1, "rgba(255,130,50,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })
                story.layer(0.07, (W, H, sx) => { ctx.fillStyle = "rgba(80,40,50,0.6)"; story.tile(sx, 1100, W, x => { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 180, H * 0.3); ctx.lineTo(x + 260, H * 0.45); ctx.lineTo(x + 420, H * 0.18); ctx.lineTo(x + 640, H); ctx.fill() }) })
                story.layer(0.22, (W, H, sx) => { story.tile(sx, 1700, W, x => burning(x + 200, H * 0.8, 0.9)) })
                story.layer(0.4, (W, H, sx) => { ctx.fillStyle = "rgba(60,32,36,0.8)"; story.tile(sx, 800, W, x => { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 60, H * 0.55); ctx.lineTo(x + 180, H * 0.6); ctx.lineTo(x + 330, H * 0.3); ctx.lineTo(x + 520, H); ctx.fill() }) })
            })
            S.mid(() => {
                const v = story.view()
                // crates, barrels and a broken mast on the dock; spears stuck in the cliffs
                ctx.fillStyle = "#7a5430"; ctx.fillRect(100, -50, 60, 50); ctx.fillRect(180, -36, 40, 36); ctx.strokeStyle = "#3a2410"; ctx.lineWidth = 3; ctx.strokeRect(100, -50, 60, 50)
                ctx.fillStyle = "#8a6038"; ctx.beginPath(); ctx.ellipse(330, -34, 24, 34, 0, 0, 6.283); ctx.fill()
                ctx.strokeStyle = "#3a2410"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(500, 0); ctx.lineTo(560, -160); ctx.stroke()
                for (const [x, y, a] of [[1800, -200, -0.6], [3000, -340, -2.2], [4400, -60, -1], [5200, 0, -0.4]]) if (x > v.left - 200 && x < v.right + 200) giantSpear(x, y, a, 200)
                if (S.frame >= 0) for (const [x, y] of [[1000, -60], [2000, -340], [2700, -480], [3300, -340], [5000, 0], [6200, 0]]) { // torches left by the giants
                    ctx.fillStyle = "#3a2a20"; ctx.fillRect(x - 5, y - 90, 10, 90); const f = Math.sin(S.frame * 0.25 + x) * 4; ctx.fillStyle = "#ff9a2e"; ctx.beginPath(); ctx.moveTo(x - 12, y - 90); ctx.quadraticCurveTo(x - 8 + f, y - 126, x + f, y - 140); ctx.quadraticCurveTo(x + 10, y - 120, x + 12, y - 90); ctx.fill()
                    const g = ctx.createRadialGradient(x, y - 110, 0, x, y - 110, 160); g.addColorStop(0, "rgba(255,160,70,0.35)"); g.addColorStop(1, "rgba(255,160,70,0)"); ctx.fillStyle = g; ctx.fillRect(x - 160, y - 270, 320, 320)
                }
            })
            S.front(() => {
                const v = story.view()
                story.drift(sparks, S.frame, v, [255, 170, 80], 4, { speedX: 0.5, speedY: -0.4, glow: true, additive: true, alpha: 0.9 })
                story.drift(smoke, S.frame, v, [70, 50, 50], 60, { speedX: 0.25, speedY: -0.12, glow: true, alpha: 0.25 })
                story.layer(0, (W, H) => { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H); g.addColorStop(0, "rgba(60,10,0,0)"); g.addColorStop(1, "rgba(60,10,0,0.35)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })
            })
        },
    })

    //*********************************************************************
    // THE UNDERWORLD: the shore of the dead and the Gorgon
    //*********************************************************************
    story.chapter({
        id: "odysseyUnder",
        book: "Book XI",
        time: "midnight",
        zoom: 1800,
        bg: "#0a0d1c",
        map: "#3a4058",
        block: "#7a84a8",
        terrain: { rock: { top: "#8a92b0", body1: "#4a5272", body2: "#232842", speck: "#7a84a8", line: "#141830" }, marble: { top: "#c8d0e8", body1: "#9aa4c4", body2: "#5a6488", speck: "#e0e6ff", line: "#3a4064" } },
        fallHeight: 2200,
        build(S) {
            level.setPosToSpawn(100, -40)
            level.exit.x = 7050; level.exit.y = -120
            level.enter.x = 50; level.enter.y = -20
            S.rect(-600, -1800, 300, 3600, "rock")
            const isles = [[-300, 0, 1000], [1000, -60, 420], [1620, -140, 380], [2200, -60, 480], [2880, -200, 400], [3480, -100, 450], [4080, -220, 420]]
            for (const [x, y, w] of isles) S.rect(x, y, w, 500, "rock")
            S.rect(700, 240, 4000, 1200, "rock")        // the river bed, shallow enough to climb back out
            S.rect(4700, -100, 2500, 1500, "marble")    // the hall of the dead
            for (const x of [5300, 5900, 6500]) S.rect(x, -690, 90, 590, "marble") // pillars to hide behind from the gaze
            S.rect(7200, -1800, 300, 3600, "rock")
            S.rect(-300, -1500, 7500, 300, "rock")
            for (const [x, y, w] of [[1100, -340, 220], [2300, -340, 220], [3000, -480, 220], [4150, -500, 220]]) S.rect(x, y, w, 30, "marble")
            S.block(500, -60, 70, 60); S.block(3600, -160, 70, 60)

            const gh = "#cfd8ff"
            S.mob("flutter", 1200, -400, { fill: gh }); S.mob("starter", 1750, -200, { fill: gh }); S.mob("flutter", 2400, -450, { fill: gh })
            S.mob("hopper", 2350, -140, { fill: gh }); S.mob("shooter", 3050, -280, { fill: "#a8b4e8" }); S.mob("flutter", 3600, -420, { fill: gh })
            S.mob("slasher", 3650, -200, { fill: "#8a96d0" }); S.mob("starter", 4200, -300, { fill: gh }); S.mob("flutter", 4900, -500, { fill: gh })
            S.mob("hopper", 5100, -200, { fill: gh }); S.mob("shooter", 5600, -200, { fill: "#a8b4e8" })
            powerUps.chooseRandomPowerUp(1200, -400); powerUps.chooseRandomPowerUp(3050, -540)
            powerUps.spawn(1700, -200, "heal", false); powerUps.spawn(3500, -160, "ammo", false); powerUps.spawn(4800, -160, "heal", false)
            S.startingPowerUps(100, -80)

            //----- boss: the Gorgon's head (Persephone sends it at the end of the visit) -----
            const home = { x: 6550, y: -520 }
            const boss = makeBoss(S, home.x, home.y, 80, "#7ad08a", 0.012, 0.15, false)
            boss.state = "float"; boss.timer = 140; boss.snakes = 0; boss.talked = false; boss.half = false; boss.stoned = 0
            boss.onDeath = function () { powerUps.spawnBossPowerUp(this.position.x, this.position.y); story.dialogue([["gorgon", "Hsssss... you... are not... stone..."]]) }
            const seen = () => { // is there open air between her and you?
                try { return Matter.Query.ray(map, boss.position, player.position).length === 0 } catch (e) { return true }
            }
            boss.do = story.safe(function () {
                const bp = this.position, pp = player.position
                this.base()
                if (!this.talked && pp.x > 4900) { this.talked = true; story.dialogue([["gorgon", "Look at me, hero. Look... and be still forever."]]) }
                if (!this.half && this.health < 0.5) { this.half = true; story.dialogue([["gorgon", "My snakes are hungry!"]]) }
                this.timer--
                const rage = 1 - this.health
                if (this.state === "float") {
                    hover(this, home.x + Math.sin(simulation.cycle * 0.015) * 560, home.y + Math.sin(simulation.cycle * 0.03) * 120, 0.06)
                    if (this.timer < 0) { this.state = Math.random() < 0.55 ? "gaze" : "snakes"; this.timer = this.state === "gaze" ? 110 : 40 }
                } else if (this.state === "gaze") {
                    hover(this, bp.x, bp.y, 0.02)
                    const c = 1 - Math.max(0, this.timer) / 110
                    if (this.timer > 0) { const sees = seen(); ctx.strokeStyle = sees ? `rgba(140,255,150,${0.15 + 0.5 * c})` : "rgba(140,255,150,0.08)"; ctx.lineWidth = 2 + c * 8; ctx.beginPath(); ctx.moveTo(bp.x, bp.y); ctx.lineTo(pp.x, pp.y); ctx.stroke() }
                    if (this.timer === 0) {
                        simulation.drawList.push({ x: bp.x, y: bp.y, radius: 300, color: "rgba(150,255,160,0.5)", time: 18 })
                        if (seen() && dist(bp, pp) < 2400) { m.takeDamage(0.09 * this.damageScale()); m.energy = Math.max(0, m.energy - 0.35); this.stoned = 40 }
                    }
                    if (this.timer < -30) { this.state = "float"; this.timer = Math.max(70, 150 - 60 * rage) }
                } else if (this.state === "snakes") {
                    hover(this, bp.x, bp.y, 0.02)
                    if (this.timer === 0) {
                        const n = this.health < 0.5 ? 4 : 2
                        for (let i = 0; i < n; i++) {
                            const a = i / n * 6.283 + simulation.cycle * 0.1
                            const s = bolt(bp.x, bp.y, Math.cos(a) * 6, Math.sin(a) * 6, 12, 6, "#6ec86a", 0.03, 320, 0)
                            s.do = function () { const d = dist(this.position, player.position) || 1; Matter.Body.setVelocity(this, { x: this.velocity.x * 0.96 + (player.position.x - this.position.x) / d * 0.4, y: this.velocity.y * 0.96 + (player.position.y - this.position.y) / d * 0.4 }); this.timeLimit() }
                        }
                    }
                    if (this.timer < -30) { this.state = "float"; this.timer = Math.max(70, 140 - 60 * rage) }
                }
                // draw: a pale green face with a crown of snakes and glowing eyes
                const t = simulation.cycle
                ctx.save(); ctx.translate(bp.x, bp.y)
                const c = this.state === "gaze" ? 1 - Math.max(0, this.timer) / 110 : 0
                const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 220); g.addColorStop(0, `rgba(120,255,150,${0.2 + c * 0.3})`); g.addColorStop(1, "rgba(120,255,150,0)"); ctx.fillStyle = g; ctx.fillRect(-220, -220, 440, 440)
                for (let i = 0; i < 11; i++) {
                    const a = -Math.PI + (i / 10) * Math.PI * 1.0 - 0.0, base = { x: Math.cos(a) * 50, y: Math.sin(a) * 50 - 6 }
                    ctx.strokeStyle = i % 2 ? "#3f8a48" : "#58b062"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(base.x, base.y)
                    const len = 100 + (i % 3) * 18, w = Math.sin(t * 0.07 + i) * 24
                    ctx.bezierCurveTo(base.x * 1.5 + w, base.y * 1.6, base.x * 1.9 - w, base.y * 2.1, base.x * 2.2 + Math.sin(t * 0.09 + i) * 14, base.y * 2.3 - 10); ctx.stroke()
                    ctx.fillStyle = "#2a5a30"; ctx.beginPath(); ctx.arc(base.x * 2.2 + Math.sin(t * 0.09 + i) * 14, base.y * 2.3 - 10, 7, 0, 6.283); ctx.fill()
                }
                ctx.fillStyle = "#b9e0b4"; ctx.beginPath(); ctx.ellipse(0, 0, 64, 74, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "rgba(60,120,70,0.25)"; ctx.beginPath(); ctx.ellipse(0, 20, 50, 46, 0, 0, Math.PI); ctx.fill()
                ctx.fillStyle = "#101810"; ctx.beginPath(); ctx.ellipse(-24, -10, 15, 10, 0, 0, 6.283); ctx.ellipse(24, -10, 15, 10, 0, 0, 6.283); ctx.fill()
                const eg = this.state === "gaze" ? c : 0.15
                ctx.fillStyle = `rgba(160,255,150,${0.6 + 0.4 * eg})`; ctx.beginPath(); ctx.arc(-24, -10, 6 + eg * 6, 0, 6.283); ctx.arc(24, -10, 6 + eg * 6, 0, 6.283); ctx.fill()
                ctx.strokeStyle = "#2a4a30"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-44, -32); ctx.lineTo(-10, -22); ctx.moveTo(44, -32); ctx.lineTo(10, -22); ctx.stroke()
                ctx.fillStyle = "#3a1a24"; ctx.beginPath(); ctx.moveTo(-26, 34); ctx.quadraticCurveTo(0, 56, 26, 34); ctx.quadraticCurveTo(0, 44, -26, 34); ctx.fill()
                ctx.fillStyle = "#fff"; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 9 - 3, 38); ctx.lineTo(i * 9 + 3, 38); ctx.lineTo(i * 9, 48); ctx.fill() }
                ctx.restore()
            }, "gorgon")
            S.lockExit(() => boss, "the dead let you pass. the way is open")

            //----- scenery -----
            const rr = rng(606)
            const souls = Array.from({ length: 22 }, () => ({ x: rr() * 7000, y: 0.15 + rr() * 0.65, s: 0.5 + rr() * 0.8, ph: rr() * 6 }))
            const motes = story.makeDrift(50, 41)
            S.back(() => {
                story.layer(0, (W, H) => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(10,12,40,0.9)"); g.addColorStop(0.7, "rgba(40,60,90,0.5)"); g.addColorStop(1, "rgba(30,90,80,0.6)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })
                story.layer(0.06, (W, H, sx) => { ctx.fillStyle = "rgba(20,26,52,0.9)"; story.tile(sx, 1300, W, x => { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 140, H * 0.4); ctx.lineTo(x + 200, H * 0.5); ctx.lineTo(x + 380, H * 0.22); ctx.lineTo(x + 640, H); ctx.fill() }) })
                story.layer(0.2, (W, H, sx) => { for (const s of souls) story.tile(sx + s.x, 7200, W, x => wisp(x, H * s.y, s.s * 1.3, S.frame, s.ph, 0.28)) })
            })
            S.mid(() => {
                const v = story.view()
                // the river Styx under the stone islets
                const grad = ctx.createLinearGradient(0, 180, 0, 400); grad.addColorStop(0, "rgba(40,170,150,0.65)"); grad.addColorStop(1, "rgba(10,40,60,0.9)")
                ctx.fillStyle = grad; ctx.fillRect(Math.max(v.left, 700), 180, Math.min(v.right, 4700) - Math.max(v.left, 700), 220)
                ctx.strokeStyle = "rgba(160,255,230,0.35)"; ctx.lineWidth = 2
                for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let x = v.left; x <= v.right; x += 30) { const y = 190 + k * 30 + Math.sin(x * 0.01 + S.frame * 0.03 + k) * 5; x === v.left ? ctx.moveTo(x, y) : ctx.lineTo(x, y) } ctx.stroke() }
                // dead trees, cypress and bone arches
                for (const [x, y] of [[700, 0], [1200, -60], [3100, -200], [3600, -100], [4300, -220]]) { ctx.strokeStyle = "#1a1e36"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 120); ctx.moveTo(x + 4, y - 80); ctx.lineTo(x - 36, y - 140); ctx.moveTo(x + 6, y - 110); ctx.lineTo(x + 44, y - 160); ctx.stroke() }
                for (const [x, y] of [[2000, -140], [4800, -100], [6900, -100]]) { ctx.strokeStyle = "#b0b8d0"; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(x, y, 90, Math.PI, 0); ctx.stroke() }
                for (const [x, y] of [[1800, -140], [2500, -60], [3250, -200], [5600, -100]]) { ctx.fillStyle = "#c8cde0"; ctx.beginPath(); ctx.arc(x, y - 12, 12, 0, 6.283); ctx.fill(); ctx.fillRect(x - 6, y - 4, 12, 6) }
                // green funeral braziers in the hall
                for (const x of [4900, 5600, 6200, 6800]) { ctx.fillStyle = "#3a4058"; ctx.fillRect(x - 4, -170, 8, 70); ctx.fillRect(x - 18, -104, 36, 6); const f = Math.sin(S.frame * 0.2 + x) * 4; ctx.fillStyle = "#6ef0a0"; ctx.beginPath(); ctx.moveTo(x - 14, -170); ctx.quadraticCurveTo(x - 8 + f, -210, x + f, -226); ctx.quadraticCurveTo(x + 10, -200, x + 14, -170); ctx.fill(); const g = ctx.createRadialGradient(x, -190, 0, x, -190, 180); g.addColorStop(0, "rgba(110,240,160,0.3)"); g.addColorStop(1, "rgba(110,240,160,0)"); ctx.fillStyle = g; ctx.fillRect(x - 180, -370, 360, 360) }
                for (const s of souls.slice(0, 6)) if (s.x > v.left && s.x < v.right) wisp(s.x, 300, 1.1, S.frame, s.ph, 0.5)
            })
            S.front(() => {
                const v = story.view()
                story.drift(motes, S.frame, v, [150, 255, 200], 3, { speedX: 0.05, speedY: -0.15, glow: true, additive: true, alpha: 0.8 })
                story.layer(0, (W, H) => { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H); g.addColorStop(0, "rgba(0,0,10,0)"); g.addColorStop(1, "rgba(0,0,20,0.55)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })
            })
        },
    })

    //*********************************************************************
    // THE SIRENS: the singing reef
    //*********************************************************************
    story.chapter({
        id: "odysseySirens",
        book: "Book XII",
        time: "sunrise",
        zoom: 1800,
        bg: "#f4b69a",
        map: "#7a6a70",
        block: "#d6b8a0",
        terrain: { rock: { top: "#e6c8b0", body1: "#a8847a", body2: "#5e4850", speck: "#d0b0a0", line: "#3a2a30" } },
        fallHeight: 2200,
        build(S) {
            level.setPosToSpawn(100, -40)
            level.exit.x = 6850; level.exit.y = -220
            level.enter.x = 50; level.enter.y = -20
            S.rect(-600, -1800, 300, 3600, "rock")
            S.rect(-300, 0, 1100, 1400, "sand")
            for (const [x, y, w] of [[1000, -80, 420], [1620, -180, 400], [2220, -100, 500], [2920, -240, 380], [3500, -160, 460], [4160, -280, 420]]) S.rect(x, y, w, 1400, "rock")
            S.rect(4800, -200, 2200, 1600, "rock")
            S.rect(7000, -1800, 300, 3600, "rock")
            for (const [x, y, w] of [[2380, -400, 230], [3050, -520, 220], [5300, -440, 230], [5900, -620, 230], [6500, -440, 230]]) S.rect(x, y, w, 32, "wood")
            S.rect(800, 220, 4000, 1200, "rock")        // the seabed under the reefs, shallow enough to climb out
            S.block(400, -60, 70, 60); S.block(5100, -260, 80, 60)

            S.mob("flutter", 1200, -300, { fill: "#fff0d8" }); S.mob("starter", 1800, -280, { fill: "#e8b8c8" }); S.mob("hopper", 2400, -200, { fill: "#a8d0e0" })
            S.mob("flutter", 2500, -520, { fill: "#fff0d8" }); S.mob("shooter", 3100, -340, { fill: "#d890b8" }); S.mob("slasher", 3650, -260, { fill: "#a8d0e0" })
            S.mob("flutter", 4000, -420, { fill: "#fff0d8" }); S.mob("starter", 4300, -380, { fill: "#e8b8c8" }); S.mob("hopper", 5000, -300, { fill: "#a8d0e0" }); S.mob("shooter", 5600, -300, { fill: "#d890b8" })
            powerUps.chooseRandomPowerUp(2450, -460); powerUps.chooseRandomPowerUp(5950, -680)
            powerUps.spawn(1700, -240, "heal", false); powerUps.spawn(3600, -220, "ammo", false); powerUps.spawn(4900, -260, "heal", false)
            S.startingPowerUps(100, -80)

            //----- boss: the Sirens -----
            const perch = { x: 6350, y: -760 }
            const boss = makeBoss(S, perch.x, perch.y, 80, "#ffc4e8", 0.011, 0.1, false)
            boss.state = "sing"; boss.timer = 160; boss.rings = []; boss.pull = 0; boss.talked = false; boss.half = false
            boss.onDeath = function () { powerUps.spawnBossPowerUp(this.position.x, this.position.y); story.dialogue([["sirens", "Our song... fails. No one has ever... passed us..."]]) }
            boss.do = story.safe(function () {
                const bp = this.position, pp = player.position
                this.base()
                hover(this, perch.x + Math.sin(simulation.cycle * 0.02) * 260, perch.y + Math.sin(simulation.cycle * 0.05) * 50, 0.05)
                if (!this.talked && pp.x > 4800) { this.talked = true; story.dialogue([["sirens", "Come closer, famous Odysseus. We know everything that was done at Troy."]]) }
                if (!this.half && this.health < 0.5) { this.half = true; story.dialogue([["sirens", "Listen... only listen..."]]) }
                this.timer--
                const rage = 1 - this.health
                if (this.state === "sing") { // a ring of sound every so often
                    if (this.timer < 0) { this.state = "pull"; this.timer = 140; this.rings.push({ r: 20, hit: false }) }
                } else if (this.state === "pull") { // the song drags you toward them
                    const dx = bp.x - pp.x, dy = bp.y - pp.y, d = Math.hypot(dx, dy) || 1
                    if (this.timer > 0 && d < 2600) {
                        const vx = player.velocity.x + dx / d * (0.2 + 0.12 * rage)
                        Matter.Body.setVelocity(player, { x: Math.max(-12, Math.min(12, vx)), y: player.velocity.y })
                        if (simulation.cycle % 30 === 0) this.rings.push({ r: 20, hit: false })
                    }
                    if (this.timer < -20) { this.state = "sing"; this.timer = Math.max(110, 240 - 100 * rage) }
                }
                if (this.state === "pull" && this.timer === 70) { // a volley of notes
                    const n = this.health < 0.5 ? 5 : 3
                    for (let i = 0; i < n; i++) { const a = Math.atan2(pp.y - bp.y, pp.x - bp.x) + (i - (n - 1) / 2) * 0.3; bolt(bp.x, bp.y, Math.cos(a) * 9, Math.sin(a) * 9, 14, 6, "#ffb8e0", 0.02, 280, 0) }
                }
                for (const r of this.rings) { // sound waves that hurt once if you touch the front
                    r.r += 7
                    ctx.strokeStyle = `rgba(255,190,235,${Math.max(0, 0.6 - r.r / 2400)})`; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(bp.x, bp.y, r.r, 0, 6.283); ctx.stroke()
                    if (!r.hit && Math.abs(dist(bp, pp) - r.r) < 28 && m.immuneCycle < m.cycle) { r.hit = true; m.takeDamage(0.025 * this.damageScale()) }
                }
                this.rings = this.rings.filter(r => r.r < 2400)
                // draw two bird-women with feathered wings
                const t = simulation.cycle
                const siren = (ox, face, ph) => {
                    ctx.save(); ctx.translate(bp.x + ox, bp.y + Math.sin(t * 0.06 + ph) * 8); ctx.scale(face, 1)
                    const flap = Math.sin(t * 0.12 + ph) * 0.35
                    for (const side of [-1, 1]) { // wings
                        ctx.fillStyle = side < 0 ? "#e8c8e0" : "#d8a8c8"; ctx.save(); ctx.translate(-8, -10); ctx.rotate(-0.5 + flap * side - 0.4 * (side < 0 ? 0 : 1))
                        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-60, -80 - 10 * side, -150, -60); ctx.quadraticCurveTo(-110, -30, -130, 0); ctx.quadraticCurveTo(-60, 10, 0, 14); ctx.fill()
                        ctx.strokeStyle = "rgba(120,70,110,0.4)"; ctx.lineWidth = 3; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-20 * i, -4); ctx.lineTo(-28 * i - 20, -40 + i * 6); ctx.stroke() } ctx.restore()
                    }
                    ctx.fillStyle = "#b89090"; ctx.beginPath(); ctx.ellipse(0, 52, 26, 38, 0.1, 0, 6.283); ctx.fill() // feathered body
                    ctx.fillStyle = "#e8c8e0"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-12 + i * 6, 76 + (i % 2) * 6, 7, 16, 0, 0, 6.283); ctx.fill() }
                    ctx.strokeStyle = "#c8a070"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-8, 86); ctx.lineTo(-12, 112); ctx.moveTo(8, 86); ctx.lineTo(12, 112); ctx.stroke()
                    ctx.fillStyle = "#f3d6b8"; ctx.beginPath(); ctx.ellipse(4, -22, 8, 14, 0, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -2, 22, 30, 0, 0, 6.283); ctx.fill() // chest/neck
                    ctx.beginPath(); ctx.ellipse(2, -44, 20, 23, 0, 0, 6.283); ctx.fill()
                    ctx.fillStyle = "#e8b04a"; ctx.beginPath(); ctx.ellipse(-4, -54, 26, 20, 0, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(-24, -54); ctx.bezierCurveTo(-52, -20, -40, 30, -30, 54); ctx.lineTo(-14, -50); ctx.fill()
                    ctx.fillStyle = "#6a2a4a"; ctx.beginPath(); ctx.ellipse(12, -34, 6, 4 + (this.state === "pull" ? 5 : 1), 0, 0, 6.283); ctx.fill()
                    ctx.fillStyle = "#2a1a30"; ctx.beginPath(); ctx.arc(12, -48, 2.4, 0, 6.283); ctx.fill()
                    ctx.restore()
                }
                siren(-70, 1, 0); siren(70, -1, 2)
                if (this.state === "pull" && this.timer > 0) { ctx.fillStyle = "rgba(255,210,240,0.85)"; ctx.font = "bold 36px Georgia"; for (let i = 0; i < 3; i++) ctx.fillText(["\u266A", "\u266B", "\u266A"][i], bp.x - 60 + i * 60, bp.y - 130 - ((t * 1.2 + i * 30) % 90)) }
            }, "sirens")
            S.lockExit(() => boss, "the song falls silent. the way is open")

            //----- scenery -----
            const rr = rng(808)
            const gulls = Array.from({ length: 10 }, () => ({ x: rr() * 3000, y: 0.1 + rr() * 0.3, s: 0.6 + rr() * 0.6, ph: rr() * 6 }))
            const spray = story.makeDrift(40, 51)
            S.back(() => {
                story.layer(0, (W, H) => { const sea = ctx.createLinearGradient(0, H * 0.55, 0, H); sea.addColorStop(0, "rgba(255,200,170,0.8)"); sea.addColorStop(0.3, "rgba(110,170,200,0.85)"); sea.addColorStop(1, "rgba(50,100,150,0.95)"); ctx.fillStyle = sea; ctx.fillRect(0, H * 0.55, W, H * 0.45); ctx.fillStyle = "rgba(255,240,210,0.55)"; for (let i = 0; i < 22; i++) ctx.fillRect((i * 173 + S.frame * 0.4) % (W + 60) - 30, H * 0.57 + (i * 41 % 100) / 100 * H * 0.28, 40 + (i % 3) * 18, 2) })
                story.layer(0.05, (W, H, sx) => { ctx.fillStyle = "rgba(140,110,140,0.5)"; story.tile(sx, 1500, W, x => { ctx.beginPath(); ctx.moveTo(x, H * 0.58); ctx.lineTo(x + 130, H * 0.4); ctx.lineTo(x + 260, H * 0.55); ctx.lineTo(x + 420, H * 0.34); ctx.lineTo(x + 640, H * 0.58); ctx.fill() }) })
                story.layer(0.15, (W, H, sx) => { ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3; for (const g of gulls) story.tile(sx + g.x, 3000, W, x => { const f = Math.sin(S.frame * 0.1 + g.ph) * 6 * g.s; ctx.beginPath(); ctx.moveTo(x - 14 * g.s, H * g.y + f); ctx.quadraticCurveTo(x - 6 * g.s, H * g.y - 8 * g.s, x, H * g.y); ctx.quadraticCurveTo(x + 6 * g.s, H * g.y - 8 * g.s, x + 14 * g.s, H * g.y + f); ctx.stroke() }) })
            })
            S.mid(() => {
                const v = story.view()
                story.drawWater({ x: 800, y: 60, w: 4000, h: 160, color: [90, 170, 200], alpha: 0.6 }, v, S.frame)
                // sea stacks, a wrecked hull and tall pale shells of the sirens' rock
                ctx.fillStyle = "#9a7a78"; for (const [x, y, h] of [[1150, -80, 120], [2330, -100, 160], [3120, -240, 120], [4260, -280, 140]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20, y - h); ctx.lineTo(x + 50, y - h + 30); ctx.lineTo(x + 70, y); ctx.fill() }
                ctx.fillStyle = "#4a3028"; ctx.beginPath(); ctx.moveTo(1700, -180); ctx.quadraticCurveTo(1760, -130, 1850, -180); ctx.lineTo(1800, -250); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#2a1a14"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(1790, -190); ctx.lineTo(1830, -300); ctx.stroke()
                for (const [x, y] of [[560, 0], [3700, -160], [5000, -200], [6200, -200]]) { ctx.fillStyle = "#f4dcc8"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 24, y - 30, x, y - 60); ctx.quadraticCurveTo(x + 24, y - 30, x, y); ctx.fill() }
                // wax-sealed jars from Circe's advice
                for (const x of [150, 250]) { ctx.fillStyle = "#c8a070"; ctx.fillRect(x, -40, 30, 40); ctx.fillStyle = "#e8d8a0"; ctx.fillRect(x - 3, -46, 36, 8) }
                // the perch rock, where the sirens sing from
                ctx.fillStyle = "#8a6a6a"; ctx.beginPath(); ctx.moveTo(6000, -200); ctx.lineTo(6150, -520); ctx.lineTo(6560, -520); ctx.lineTo(6700, -200); ctx.fill()
            })
            S.front(() => {
                const v = story.view()
                story.drift(spray, S.frame, v, [255, 240, 230], 3, { speedX: 0.4, speedY: -0.05, glow: false, alpha: 0.6 })
                story.layer(0, (W, H) => { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H); g.addColorStop(0, "rgba(255,150,170,0)"); g.addColorStop(1, "rgba(255,150,170,0.18)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })
            })
        },
    })

    //*********************************************************************
    // SCYLLA AND CHARYBDIS: the strait
    //*********************************************************************
    story.chapter({
        id: "odysseyScylla",
        book: "Book XII",
        time: "day",
        zoom: 1850,
        bg: "#7ea8b8",
        map: "#4a5560",
        block: "#8a98a0",
        terrain: { rock: { top: "#a8b4b8", body1: "#66727a", body2: "#323c44", speck: "#8a98a0", line: "#1c242a" } },
        fallHeight: 2600,
        build(S) {
            level.setPosToSpawn(100, -40)
            level.exit.x = 7050; level.exit.y = -620
            level.enter.x = 50; level.enter.y = -20
            S.rect(-600, -2000, 300, 4000, "rock")
            S.rect(-300, 0, 1600, 1400, "rock")
            S.rect(1300, -100, 500, 1500, "rock")
            S.rect(1800, 160, 1100, 1240, "mud")         // the whirlpool basin
            for (const [x, y, w] of [[1960, -40, 150], [2260, -100, 160], [2560, -40, 150]]) S.rect(x, y, w, 40, "rock")
            S.rect(2900, -150, 600, 1550, "rock")
            S.rect(3500, -300, 450, 1700, "rock")
            S.rect(4000, -450, 450, 1850, "rock")
            S.rect(4500, -600, 2900, 2000, "rock")       // the cliff top and Scylla's cave
            S.rect(7400, -2000, 300, 4000, "rock")
            for (const [x, y, w] of [[2100, -380, 230], [5500, -860, 230], [6200, -1000, 230]]) S.rect(x, y, w, 32, "wood")
            S.block(600, -60, 70, 60); S.block(3200, -210, 70, 60); S.block(5200, -660, 80, 60)
            S.water(1800, 0, 1100, 160, [70, 130, 160], 0.6)

            S.mob("flutter", 1100, -300, { fill: "#b8d8e0" }); S.mob("starter", 900, -80, { fill: "#8aa8b8" }); S.mob("hopper", 1500, -180, { fill: "#8aa8b8" })
            S.mob("shooter", 3100, -260, { fill: "#6a8898" }); S.mob("flutter", 3700, -460, { fill: "#b8d8e0" }); S.mob("slasher", 4200, -520, { fill: "#6a8898" })
            S.mob("starter", 4900, -700, { fill: "#8aa8b8" }); S.mob("hopper", 5300, -700, { fill: "#8aa8b8" }); S.mob("flutter", 5700, -1000, { fill: "#b8d8e0" })
            powerUps.chooseRandomPowerUp(2150, -440); powerUps.chooseRandomPowerUp(5550, -920)
            powerUps.spawn(1300, -160, "heal", false); powerUps.spawn(3000, -210, "ammo", false); powerUps.spawn(4800, -660, "heal", false)
            S.startingPowerUps(100, -80)

            //----- Charybdis: the whirlpool pulls and hurts anyone near the middle -----
            const pool = { x: 2350, y: 60 }
            S.onFrame(() => {
                const pp = player.position, d = dist(pp, pool)
                if (d < 750 && pp.y > -250) {
                    const k = 0.24 * (1 - d / 750)
                    Matter.Body.setVelocity(player, { x: player.velocity.x + (pool.x - pp.x) / (d || 1) * k, y: player.velocity.y + (pool.y - pp.y) / (d || 1) * k * 0.5 })
                    if (d < 160 && m.immuneCycle < m.cycle) m.takeDamage(0.004)
                }
            })

            //----- boss: Scylla, six heads on long necks -----
            const bossPos = { x: 6950, y: -760 }
            const boss = makeBoss(S, bossPos.x, bossPos.y, 95, "#5a3a50", 0.014, 0.2, true)
            boss.talked = false; boss.half = false; boss.turn = 0; boss.cool = 90
            boss.heads = Array.from({ length: 6 }, (_, i) => ({ a: Math.PI + 0.3 + i * 0.22, rest: 330 + (i % 2) * 70, x: 0, y: 0, state: "rest", t: 0, tx: 0, ty: 0, ph: i }))
            for (const h of boss.heads) { h.x = bossPos.x + Math.cos(h.a) * h.rest; h.y = bossPos.y + Math.sin(h.a) * h.rest * 0.6 - 40 }
            boss.onDeath = function () { powerUps.spawnBossPowerUp(this.position.x, this.position.y); story.dialogue([["narrator", "Scylla sinks back into her cave. The strait is quiet."]]) }
            boss.do = story.safe(function () {
                const bp = this.position, pp = player.position, t = simulation.cycle
                this.base()
                if (!this.half && this.health < 0.5) this.half = true
                this.cool--
                if (this.cool < 0) { // one head strikes at a time (two when she is hurt)
                    const ready = this.heads.filter(h => h.state === "rest")
                    for (let k = 0; k < (this.half ? 2 : 1) && ready.length; k++) { const h = ready.splice(Math.floor(Math.random() * ready.length), 1)[0]; h.state = "aim"; h.t = 50; h.tx = pp.x; h.ty = pp.y }
                    this.cool = this.half ? 55 : 80
                }
                for (const h of this.heads) {
                    const rx = bp.x + Math.cos(h.a + Math.sin(t * 0.02 + h.ph) * 0.12) * h.rest, ry = bp.y + Math.sin(h.a + Math.sin(t * 0.02 + h.ph) * 0.12) * h.rest * 0.6 - 40
                    if (h.state === "rest") { h.x += (rx - h.x) * 0.1; h.y += (ry - h.y) * 0.1 }
                    else if (h.state === "aim") {
                        h.t--; h.x += (rx - h.x) * 0.1; h.y += (ry - h.y) * 0.1
                        ctx.strokeStyle = "rgba(255,90,90,0.4)"; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.tx, h.ty); ctx.stroke(); ctx.setLineDash([])
                        if (h.t <= 0) { h.state = "lunge"; h.t = 22 }
                    } else if (h.state === "lunge") {
                        h.t--; h.x += (h.tx - h.x) * 0.3; h.y += (h.ty - h.y) * 0.3
                        if (dist(h, pp) < 70 && m.immuneCycle < m.cycle) { m.immuneCycle = m.cycle + m.collisionImmuneCycles; m.takeDamage(0.04 * this.damageScale()) }
                        if (h.t <= 0) { h.state = "back"; h.t = 40 }
                    } else if (h.state === "back") { h.t--; h.x += (rx - h.x) * 0.12; h.y += (ry - h.y) * 0.12; if (h.t <= 0) h.state = "rest" }
                }
                // draw the necks first, then the dark body, then the heads
                ctx.save()
                ctx.fillStyle = "#1a1018"; ctx.beginPath(); ctx.ellipse(bp.x, bp.y + 30, 200, 160, 0, Math.PI, 0); ctx.fill()
                ctx.fillStyle = "#4a2e44"; ctx.beginPath(); ctx.ellipse(bp.x, bp.y + 40, 130, 100, 0, 0, 6.283); ctx.fill()
                for (const h of this.heads) {
                    const mx = (bp.x + h.x) / 2, my = (bp.y + h.y) / 2 + 80 + Math.sin(t * 0.05 + h.ph) * 20
                    ctx.strokeStyle = "#6a4260"; ctx.lineWidth = 34; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bp.x, bp.y + 30); ctx.quadraticCurveTo(mx, my, h.x, h.y); ctx.stroke()
                    ctx.strokeStyle = "#8a5a80"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(bp.x, bp.y + 22); ctx.quadraticCurveTo(mx, my - 14, h.x, h.y - 8); ctx.stroke()
                }
                for (const h of this.heads) {
                    const ang = Math.atan2(pp.y - h.y, pp.x - h.x), open = h.state === "aim" || h.state === "lunge" ? 0.5 : 0.12
                    ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(ang)
                    ctx.fillStyle = "#7a4a70"; ctx.beginPath(); ctx.ellipse(0, 0, 46, 30, 0, 0, 6.283); ctx.fill()
                    ctx.fillStyle = "#5a3252"; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(70, -8 - open * 30); ctx.lineTo(70, -2); ctx.fill(); ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(70, 8 + open * 30); ctx.lineTo(70, 2); ctx.fill()
                    ctx.fillStyle = "#fff"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(24 + i * 11, -6 - open * 10); ctx.lineTo(28 + i * 11, 2); ctx.lineTo(32 + i * 11, -6 - open * 10); ctx.fill(); ctx.beginPath(); ctx.moveTo(24 + i * 11, 8 + open * 10); ctx.lineTo(28 + i * 11, 0); ctx.lineTo(32 + i * 11, 8 + open * 10); ctx.fill() }
                    ctx.fillStyle = "#ffd24a"; ctx.beginPath(); ctx.arc(-4, -10, 8, 0, 6.283); ctx.fill(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(-2, -10, 3.5, 0, 6.283); ctx.fill()
                    ctx.restore()
                }
                ctx.restore()
            }, "scylla")
            S.lockExit(() => boss, "scylla falls back into her cave. the way is open")

            //----- scenery -----
            const rr = rng(1010)
            const foam = story.makeDrift(50, 61), mist = story.makeDrift(14, 8)
            S.back(() => {
                story.layer(0, (W, H) => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(90,120,130,0.55)"); g.addColorStop(1, "rgba(40,70,90,0.5)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })
                story.layer(0.06, (W, H, sx) => { ctx.fillStyle = "rgba(70,90,100,0.6)"; story.tile(sx, 1200, W, x => { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 100, H * 0.4); ctx.lineTo(x + 180, H * 0.5); ctx.lineTo(x + 330, H * 0.2); ctx.lineTo(x + 560, H); ctx.fill() }) })
                story.layer(0.2, (W, H, sx) => { for (let k = 0; k < 4; k++) { ctx.fillStyle = `rgba(210,225,230,${0.18 - k * 0.03})`; story.tile(sx * (1 + k * 0.1) + k * 400, 2000, W, x => { ctx.beginPath(); ctx.ellipse(x, H * (0.3 + k * 0.1), 420, 60, 0, 0, 6.283); ctx.fill() }) } })
            })
            S.mid(() => {
                const v = story.view()
                // the whirlpool: turning rings of foam around a dark eye
                const t = S.frame
                if (pool.x + 800 > v.left && pool.x - 800 < v.right) {
                    ctx.save(); ctx.beginPath(); ctx.rect(1800, 0, 1100, 160); ctx.clip()
                    const g = ctx.createRadialGradient(pool.x, pool.y, 0, pool.x, pool.y, 520); g.addColorStop(0, "rgba(5,20,30,0.95)"); g.addColorStop(0.5, "rgba(30,80,110,0.5)"); g.addColorStop(1, "rgba(80,150,180,0)")
                    ctx.fillStyle = g; ctx.fillRect(1800, 0, 1100, 160)
                    ctx.strokeStyle = "rgba(235,250,255,0.6)"; ctx.lineWidth = 4
                    for (let k = 0; k < 5; k++) { ctx.beginPath(); for (let a = 0; a < 9; a += 0.2) { const r = 30 + a * 28 + k * 4, aa = a + t * 0.04 + k * 1.2; const px = pool.x + Math.cos(aa) * r * 1.3, py = pool.y + Math.sin(aa) * r * 0.12; a ? ctx.lineTo(px, py) : ctx.moveTo(px, py) } ctx.stroke() }
                    ctx.restore()
                }
                // rocks, a broken ship's rib, seaweed and a high cave mouth
                for (const [x, y] of [[300, 0], [900, 0], [3050, -150], [3650, -300], [4150, -450]]) { ctx.fillStyle = "#59666e"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20, y - 90); ctx.lineTo(x + 70, y - 50); ctx.lineTo(x + 100, y); ctx.fill() }
                ctx.strokeStyle = "#6a5240"; ctx.lineWidth = 12; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(1550 + i * 32, 130, 80, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke() }
                ctx.fillStyle = "#0e0a12"; ctx.beginPath(); ctx.moveTo(6600, -600); ctx.quadraticCurveTo(6620, -1000, 6950, -1040); ctx.quadraticCurveTo(7300, -1000, 7300, -600); ctx.fill()
                ctx.fillStyle = "#55646c"; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(6620 + i * 100, -1030 + Math.abs(3 - i) * 28); ctx.lineTo(6660 + i * 100, -940 + Math.abs(3 - i) * 20); ctx.lineTo(6700 + i * 100, -1030 + Math.abs(3 - i) * 28); ctx.fill() }
            })
            S.front(() => {
                const v = story.view()
                story.drift(foam, S.frame, v, [240, 250, 255], 3, { speedX: 0.3, speedY: -0.04, glow: false, alpha: 0.7 })
                story.drift(mist, S.frame, v, [220, 235, 240], 70, { speedX: 0.1, speedY: 0, glow: true, alpha: 0.14 })
                story.layer(0, (W, H) => { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H); g.addColorStop(0, "rgba(10,30,40,0)"); g.addColorStop(1, "rgba(10,30,40,0.3)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })
            })
        },
    })

    story.kit = { makeBoss, hover, bolt, dist, cloud, wisp }
    fixOrder()
})()