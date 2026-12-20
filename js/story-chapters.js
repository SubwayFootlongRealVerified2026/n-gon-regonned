// story-chapters.js - N-Gon Re-Gonned: The Odyssey chapters (needs story-mode.js loaded first)
//   1. The Land of the Lotus-Eaters  (boss: the Lotus Bloom)
//   end. a short quiet "to be continued" level
;(function () {
    "use strict"
    if (!window.story || story.chaptersLoaded) return
    story.chaptersLoaded = true
    const rng = story.rng, css = story.css, hex = story.hex

    //*********************************************************************
    // drawing helpers for the scenery
    //*********************************************************************
    function palm(x, y, h, lean, seed, frame, tone) { // a curved trunk with a crown of swaying fronds
        const r = rng(seed)
        const tx = x + lean, ty = y - h
        ctx.strokeStyle = tone.trunk; ctx.lineWidth = Math.max(5, h * 0.05); ctx.lineCap = "round"
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 0.1, y - h * 0.55, tx, ty); ctx.stroke()
        ctx.strokeStyle = tone.ring; ctx.lineWidth = 2
        for (let i = 1; i < 8; i++) { const t = i / 8, px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * (x + lean * 0.1) + t * t * tx, py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y - h * 0.55) + t * t * ty; ctx.beginPath(); ctx.moveTo(px - 4, py); ctx.lineTo(px + 4, py + 2); ctx.stroke() }
        const n = 8
        for (let i = 0; i < n; i++) {
            const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.5 + (r() - 0.5) * 0.2
            const len = h * (0.34 + r() * 0.1)
            const sway = Math.sin(frame * 0.02 + seed + i) * 0.06
            const ex = tx + Math.cos(a + sway) * len, ey = ty + Math.sin(a + sway) * len * 0.55 + len * 0.45
            const cx = tx + Math.cos(a + sway) * len * 0.55, cy = ty + Math.sin(a + sway) * len * 0.8 - len * 0.18
            ctx.fillStyle = i % 2 ? tone.frond : tone.frond2
            ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(cx, cy - 6, ex, ey); ctx.quadraticCurveTo(cx, cy + 10, tx, ty + 3); ctx.fill()
        }
        ctx.fillStyle = tone.coconut
        ctx.beginPath(); ctx.arc(tx - 6, ty + 8, 6, 0, 6.283); ctx.arc(tx + 7, ty + 10, 6, 0, 6.283); ctx.fill()
    }

    function lotus(x, y, s, frame, seed, glow) { // a pink lotus flower sitting on its pad
        ctx.fillStyle = "rgba(60,120,70,0.9)"
        ctx.beginPath(); ctx.ellipse(x, y + 2, 34 * s, 8 * s, 0, 0, 6.283); ctx.fill()
        ctx.fillStyle = "rgba(100,170,90,0.9)"
        ctx.beginPath(); ctx.ellipse(x, y, 32 * s, 6 * s, 0, 0, 6.283); ctx.fill()
        const pulse = 1 + Math.sin(frame * 0.03 + seed) * 0.04
        for (const [da, col, len] of [[-0.9, "#e9729f", 30], [0.9, "#e9729f", 30], [-0.45, "#f48fb8", 38], [0.45, "#f48fb8", 38], [0, "#ffc1da", 44]]) {
            ctx.fillStyle = col
            ctx.beginPath(); ctx.moveTo(x, y)
            ctx.quadraticCurveTo(x + Math.sin(da) * len * s * 0.9 - 10 * s, y - len * s * 0.6 * pulse, x + Math.sin(da) * len * s * 0.75, y - Math.cos(da) * len * s * pulse)
            ctx.quadraticCurveTo(x + Math.sin(da) * len * s * 0.9 + 10 * s, y - len * s * 0.5, x, y)
            ctx.fill()
        }
        if (glow) { const g = ctx.createRadialGradient(x, y - 18 * s, 0, x, y - 18 * s, 70 * s); g.addColorStop(0, "rgba(255,170,220,0.35)"); g.addColorStop(1, "rgba(255,170,220,0)"); ctx.fillStyle = g; ctx.fillRect(x - 70 * s, y - 90 * s, 140 * s, 140 * s) }
    }

    function sleeper(x, y, frame, seed, tint) { // a dozing sailor, lying down, with a little "z"
        ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(x, y, 44, 6, 0, 0, 6.283); ctx.fill()
        ctx.fillStyle = tint.tunic; ctx.beginPath(); ctx.ellipse(x - 4, y - 9, 30, 11, 0, 0, 6.283); ctx.fill()
        ctx.fillStyle = tint.skin; ctx.beginPath(); ctx.arc(x + 34, y - 11, 10, 0, 6.283); ctx.fill()
        ctx.fillStyle = tint.hair; ctx.beginPath(); ctx.arc(x + 36, y - 15, 10, Math.PI, 0); ctx.fill()
        ctx.strokeStyle = tint.skin; ctx.lineWidth = 6; ctx.lineCap = "round"
        ctx.beginPath(); ctx.moveTo(x - 30, y - 6); ctx.lineTo(x - 48, y - 2); ctx.stroke()
        const t = (frame * 0.02 + seed) % 3
        ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - t / 3)})`; ctx.font = `bold ${14 + t * 5}px Georgia`
        ctx.fillText("z", x + 44 + t * 9, y - 26 - t * 18)
    }

    function amphora(x, y, s, col) {
        ctx.fillStyle = col
        ctx.beginPath(); ctx.moveTo(x - 6 * s, y - 44 * s); ctx.quadraticCurveTo(x - 20 * s, y - 24 * s, x - 11 * s, y); ctx.lineTo(x + 11 * s, y); ctx.quadraticCurveTo(x + 20 * s, y - 24 * s, x + 6 * s, y - 44 * s); ctx.closePath(); ctx.fill()
        ctx.fillRect(x - 8 * s, y - 52 * s, 16 * s, 9 * s)
        ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 3
        ctx.beginPath(); ctx.moveTo(x - 6 * s, y - 52 * s); ctx.quadraticCurveTo(x - 22 * s, y - 50 * s, x - 15 * s, y - 28 * s); ctx.stroke()
        ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.fillRect(x - 14 * s, y - 28 * s, 28 * s, 4 * s)
    }

    function ruin(x, y, frame, seed, col) { // a broken column and a block
        ctx.fillStyle = col
        ctx.fillRect(x, y - 150, 44, 150)
        ctx.fillStyle = "rgba(0,0,0,0.12)"
        for (let i = 1; i < 4; i++) ctx.fillRect(x + i * 11, y - 150, 3, 150)
        ctx.fillStyle = col
        ctx.fillRect(x - 6, y - 160, 56, 12); ctx.fillRect(x - 6, y - 12, 56, 12)
        ctx.beginPath(); ctx.moveTo(x, y - 150); ctx.lineTo(x + 14, y - 168); ctx.lineTo(x + 30, y - 150); ctx.fill()
        ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(x, y - 150, 6, 150)
    }

    function ship(x, y, s, frame) { // a distant trireme riding the swell
        const bob = Math.sin(frame * 0.02) * 4 * s
        ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s)
        ctx.fillStyle = "#3a2a22"
        ctx.beginPath(); ctx.moveTo(-90, -16); ctx.quadraticCurveTo(-70, 18, -10, 20); ctx.lineTo(70, 18); ctx.quadraticCurveTo(100, 6, 112, -30); ctx.lineTo(96, -22); ctx.lineTo(-90, -16); ctx.fill()
        ctx.fillStyle = "#c04a3a"; ctx.fillRect(-82, -16, 170, 5)
        ctx.strokeStyle = "#2a1e18"; ctx.lineWidth = 4
        ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, -120); ctx.stroke()
        ctx.fillStyle = "#f1e6cf"; ctx.beginPath(); ctx.moveTo(0, -116); ctx.quadraticCurveTo(46 + Math.sin(frame * 0.03) * 4, -86, 0, -44); ctx.closePath(); ctx.fill()
        ctx.strokeStyle = "#c04a3a"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -80); ctx.quadraticCurveTo(26, -76, 0, -70); ctx.stroke()
        ctx.strokeStyle = "rgba(60,40,30,0.8)"; ctx.lineWidth = 3
        for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-60 + i * 30, -6); ctx.lineTo(-70 + i * 30, 26 + Math.sin(frame * 0.05 + i) * 4); ctx.stroke() }
        ctx.restore()
    }

    //*********************************************************************
    // CHAPTER 1: the Lotus-Eaters
    //*********************************************************************
    story.chapter({
        id: "odysseyLotus",
        book: "Book IX",
        title: "The Land of the Lotus-Eaters",
        sub: "Whoever tastes the sweet flower forgets the road home.",
        time: "afternoon",
        zoom: 1700,
        bg: "#f3d9a8",
        map: "#6a5a44",
        block: "#c9a36a",
        terrain: { sand: { top: "#fbe7b0", body1: "#e8c98e", body2: "#b98f58" } },
        fallHeight: 2300,
        build(S) {
            const def = story.defs.odysseyLotus
            level.setPosToSpawn(100, -40)
            const D = 2600 // length of the extra grove between the second pond and the arena
            level.exit.x = 6150 + D; level.exit.y = -260
            level.enter.x = 50; level.enter.y = -20

            //----- ground -----
            S.rect(-600, -1800, 300, 3600, "rock")      // left cliff
            S.rect(-300, 0, 1700, 1400, "sand")         // landing beach
            S.rect(1400, 260, 700, 1140, "mud")         // lotus pond 1 floor
            S.rect(1550, 10, 150, 40, "marble")         // pads you can hop on
            S.rect(1830, 10, 150, 40, "marble")
            S.rect(2100, -120, 1000, 1520, "sand")      // first dune
            S.rect(2300, -360, 260, 36, "wood")
            S.rect(2650, -520, 260, 36, "wood")
            S.rect(3100, 100, 600, 1300, "mud")         // lotus pond 2 floor
            S.rect(3230, 0, 150, 40, "marble")
            S.rect(3560, 0, 150, 40, "marble")
            // the grove: a long stretch of dunes, a dry pit and a climb before the arena
            S.rect(3700, -240, 700, 1640, "sand")
            S.rect(3950, -470, 260, 36, "wood")
            S.rect(4400, 40, 520, 1360, "mud")          // dry pit, cross it on the wooden stepping boards
            S.rect(4500, -200, 170, 34, "wood")
            S.rect(4740, -270, 170, 34, "wood")
            S.rect(4920, -300, 900, 1700, "sand")       // raised dune
            S.rect(5120, -560, 260, 36, "wood")
            S.rect(5470, -730, 260, 36, "wood")
            S.rect(5820, -240, 6400 + D - 5820, 1640, "sand") // down into the lotus arena
            S.rect(4000 + D, -470, 260, 36, "wood")
            S.rect(4350 + D, -640, 260, 36, "wood")
            S.rect(4900 + D, -420, 200, 30, "marble")
            S.rect(5900 + D, -420, 200, 30, "marble")
            S.rect(6400 + D, -1800, 300, 3600, "rock")  // right cliff
            S.water(1400, 20, 700, 240, [120, 215, 205], 0.6)
            S.water(3100, 20, 600, 80, [120, 215, 205], 0.6)

            //----- physical props -----
            S.block(700, -60, 80, 60)
            S.block(2400, -180, 60, 60)
            S.block(4200, -300, 80, 60)
            S.block(5100, -360, 70, 60)
            S.block(5400 + D, -300, 90, 60)

            //----- mobs: sleepy, pink and teal versions of normal n-gon mobs -----
            S.mob("starter", 900, -80, { fill: "#f09ac0" })
            S.mob("starter", 1100, -80, { fill: "#f09ac0" })
            S.mob("hopper", 2500, -240, { fill: "#6fd0c4" })
            S.mob("flutter", 2900, -380, { fill: "#ffb3d1" })
            S.mob("starter", 3000, -200, { fill: "#f09ac0" })
            S.mob("hopper", 3900, -340, { fill: "#6fd0c4" })
            S.mob("starter", 4100, -340, { fill: "#f09ac0" })
            S.mob("flutter", 4600, -520, { fill: "#ffb3d1" })
            S.mob("slasher", 5100, -400, { fill: "#e8a070" })
            S.mob("shooter", 5300, -400, { fill: "#d8a2e8" })
            S.mob("hopper", 5500, -400, { fill: "#6fd0c4" })
            S.mob("flutter", 5600, -820, { fill: "#ffb3d1" })
            S.mob("starter", 5900, -340, { fill: "#f09ac0" })
            S.mob("hopper", 4200 + D, -330, { fill: "#6fd0c4" })
            S.mob("flutter", 4700 + D, -560, { fill: "#ffb3d1" })
            S.mob("shooter", 5200 + D, -330, { fill: "#d8a2e8" })
            S.mob("slasher", 4500 + D, -330, { fill: "#e8a070" })
            powerUps.chooseRandomPowerUp(2300, -400)
            powerUps.chooseRandomPowerUp(4000, -520)
            powerUps.chooseRandomPowerUp(5200, -620)
            powerUps.spawn(5000, -360, "heal", false)
            powerUps.spawn(4000 + D, -300, "heal", false)
            powerUps.spawn(1500, -60, "heal", false)
            powerUps.spawn(3400, -100, "ammo", false)
            S.startingPowerUps(100, -80)

            //----- the boss: the Lotus Bloom -----
            const bx = 5500 + D, by = -340
            let boss = null
            mobs.spawn(bx, by, 6, 85, "#f27ab0")
            boss = mob[mob.length - 1]
            S.boss = boss
            boss.isBoss = true
            boss.damageReduction = 0.2
            boss.stroke = "transparent"
            boss.fill = "transparent" // drawn by hand below
            boss.leaveBody = false
            Matter.Body.setDensity(boss, 0.012 + 0.0005 * (simulation.difficultyMode || 1))
            boss.isDropPowerUp = false
            boss.seeAtDistance2 = 9e9
            boss.petals = []
            boss.sporeCycle = 160
            boss.talked = false
            spawn.fixInPlace(boss, 1, 1, 30)
            const makePetals = () => {
                boss.petals = boss.petals.filter(p => p.alive)
                if (!boss.alive) return
                const have = boss.petals.length
                for (let i = have; i < 6; i++) {
                    const before = mob.length
                    spawn.orbital(boss, 190, i / 6 * 6.283 + simulation.cycle * 0.01, 0.014)
                    const p = mob[mob.length - 1]
                    if (mob.length > before) {
                        p.fill = "#ffc1da"; p.stroke = "#e9729f"
                        boss.petals.push(p)
                    }
                }
            }
            makePetals()
            boss.onDeath = function () {
                powerUps.spawnBossPowerUp(this.position.x, this.position.y)
                for (const p of this.petals) if (p.alive) p.death()
                story.dialogue([["lotus", "...oh. You woke. No one wakes."]])
            }
            boss.do = story.safe(function () {
                this.checkStatus()
                this.seePlayer.recall = 1; this.seePlayer.position = { x: player.position.x, y: player.position.y }; this.seePlayer.yes = true
                this.healthBar1 && this.healthBar1()
                if (simulation.cycle % 90 === 0) makePetals()
                // spore bullets: drift toward you, sap energy
                this.sporeCycle--
                if (this.sporeCycle < 0) {
                    this.sporeCycle = Math.max(70, 150 - 40 * (1 - this.health))
                    const count = this.health < 0.5 ? 5 : 3
                    for (let i = 0; i < count; i++) {
                        const a = Math.atan2(player.position.y - this.position.y, player.position.x - this.position.x) + (i - (count - 1) / 2) * 0.28
                        spawn.bullet(this.position.x, this.position.y, 1, 16, 8)
                        const b = mob[mob.length - 1]
                        b.fill = "#ff9ccf"
                        b.timeLeft = 300
                        b.g = 0
                        Matter.Body.setVelocity(b, { x: Math.cos(a) * 7, y: Math.sin(a) * 7 })
                        b.onHit = function () {
                            m.energy = Math.max(0, m.energy - 0.12)
                            m.takeDamage(0.012 * this.damageScale())
                            this.death()
                        }
                    }
                    simulation.drawList.push({ x: this.position.x, y: this.position.y, radius: 90, color: "rgba(255,150,210,0.35)", time: 14 })
                }
                // the lotus calls to you once
                if (!this.talked && Math.abs(player.position.x - this.position.x) < 1500) {
                    this.talked = true
                    story.dialogue([["lotus", "Stay, wanderer. Rest. Forget the sea, forget the war..."]])
                }
                // hand-drawn flower
                const t = simulation.cycle * 0.02
                const x = this.position.x, y = this.position.y
                ctx.save(); ctx.translate(x, y)
                const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 260); g.addColorStop(0, "rgba(255,150,210,0.30)"); g.addColorStop(1, "rgba(255,150,210,0)")
                ctx.fillStyle = g; ctx.fillRect(-260, -260, 520, 520)
                for (let ring = 0; ring < 2; ring++) {
                    const n = ring ? 8 : 10, len = ring ? 120 : 95, off = ring ? 0.3 : 0
                    for (let i = 0; i < n; i++) {
                        const a = i / n * 6.283 + off + Math.sin(t + i) * 0.04
                        ctx.fillStyle = ring ? "#f48fb8" : "#e9729f"
                        ctx.save(); ctx.rotate(a)
                        ctx.beginPath(); ctx.moveTo(20, 0); ctx.quadraticCurveTo(len * 0.55, -34, len * 1.5, 0); ctx.quadraticCurveTo(len * 0.55, 34, 20, 0); ctx.fill()
                        ctx.restore()
                    }
                }
                ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.arc(0, 0, 36 + Math.sin(t * 3) * 3, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#f2a64a"; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + t; ctx.beginPath(); ctx.arc(Math.cos(a) * 20, Math.sin(a) * 20, 5, 0, 6.283); ctx.fill() }
                ctx.restore()
            }, "boss")
            S.lockExit(() => boss, "the lotus withers. the way is open")

            //----- scenery -----
            const groundAt = x => x < -300 || x > 6400 + D ? null : x < 1400 ? 0 : x < 2100 ? 260 : x < 3100 ? -120 : x < 3700 ? 100 : x < 4400 ? -240 : x < 4920 ? 40 : x < 5820 ? -300 : -240 // null = no ground here
            const rr = rng(77)
            const palms = Array.from({ length: 34 }, (_, i) => ({ x: -200 + i * 300 + rr() * 140, h: 230 + rr() * 220, lean: (rr() - 0.5) * 140, s: Math.floor(rr() * 999), far: i % 2 }))
            const lotuses = [[1480, 22, 1], [1630, 22, 1.2], [1780, 22, 0.9], [2000, 22, 1.1], [3160, 22, 1], [3420, 22, 1.2], [3510, 22, 0.9]]
            const sleepers = [[200, 0], [520, 0], [880, 0], [2780, -120], [4150, -240], [5300, -300], [5650, -300], [4300 + D, -240], [5600 + D, -240], [6050 + D, -240]]
            const motes = story.makeDrift(70, 11), fireflies = story.makeDrift(26, 23)
            const stars = story.makeDrift(40, 9)
            const tone = { trunk: "#6b4a2d", ring: "rgba(40,25,10,0.45)", frond: "#4f9a58", frond2: "#6bb86c", coconut: "#4a3320" }
            const farTone = { trunk: "#9e8a66", ring: "rgba(60,50,30,0.2)", frond: "#8fb28a", frond2: "#a5c49a", coconut: "#6d5d45" }

            S.back(() => {
                const v = story.view()
                // sky glow and sun are drawn by the page sky, add a warm haze + sea band here
                story.layer(0, (W, H) => {
                    const sea = ctx.createLinearGradient(0, H * 0.58, 0, H * 0.74)
                    sea.addColorStop(0, "rgba(255,225,170,0)"); sea.addColorStop(0.2, "rgba(120,200,215,0.75)"); sea.addColorStop(1, "rgba(60,140,175,0.9)")
                    ctx.fillStyle = sea; ctx.fillRect(0, H * 0.58, W, H * 0.16)
                    ctx.fillStyle = "rgba(255,244,200,0.55)"
                    for (let i = 0; i < 26; i++) { const x = (i * 197 + S.frame * 0.4 * (1 + (i % 3) * 0.3)) % (W + 80) - 40, y = H * 0.6 + (i * 53 % 100) / 100 * H * 0.12; ctx.fillRect(x, y, 40 + (i % 4) * 14, 2) }
                })
                // far island silhouettes
                story.layer(0.04, (W, H, sx) => {
                    ctx.fillStyle = "rgba(120,140,150,0.55)"
                    story.tile(sx, 1500, W, x => { ctx.beginPath(); ctx.moveTo(x, H * 0.6); ctx.quadraticCurveTo(x + 150, H * 0.43, x + 340, H * 0.57); ctx.quadraticCurveTo(x + 470, H * 0.48, x + 640, H * 0.6); ctx.fill() })
                    ctx.fillStyle = "rgba(95,125,125,0.6)"
                    story.tile(sx * 1.4 + 500, 1900, W, x => { ctx.beginPath(); ctx.moveTo(x, H * 0.62); ctx.quadraticCurveTo(x + 220, H * 0.5, x + 460, H * 0.62); ctx.fill() })
                })
                ship(v.cx - v.hw * 0.45 + (v.cx * -0.05 % 400), v.top + v.H * 0.59, Math.max(0.6, v.H / 2200), S.frame)
                // pale far palms
                story.layer(0.18, (W, H, sx) => {
                    ctx.save(); ctx.translate(sx, 0)
                    const v0 = story.view()
                    for (const p of palms) if (p.far) palm(p.x * 0.7, H * 0.8, p.h * 0.8, p.lean, p.s, S.frame, farTone)
                    ctx.restore()
                })
                // haze before the mid-ground
                story.layer(0, (W, H) => { const g = ctx.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, "rgba(255,230,180,0)"); g.addColorStop(1, "rgba(255,210,150,0.35)"); ctx.fillStyle = g; ctx.fillRect(0, H * 0.55, W, H * 0.45) })
            })
            S.mid(() => {
                const v = story.view()
                // world-space props, drawn behind the map fill that covers them lightly
                for (const p of palms) if (!p.far && p.x > v.left - 300 && p.x < v.right + 300) {
                    const gy = groundAt(p.x)
                    if (gy === null || gy === 260 || gy === 100 || gy === 40 || p.x < -150 || p.x > 6250 + D) continue
                    palm(p.x, gy + 6, p.h, p.lean, p.s, S.frame, tone)
                }
                ruin(1180, 0, S.frame, 1, "#d7c4a1"); ruin(2800, -120, S.frame, 2, "#d7c4a1"); ruin(5750 + D, -240, S.frame, 3, "#e6d7b8"); ruin(4250 + D, -240, S.frame, 4, "#e6d7b8"); ruin(3980, -240, S.frame, 5, "#d7c4a1"); ruin(5600, -300, S.frame, 6, "#d7c4a1")
                amphora(650, 0, 1, "#b8613c"); amphora(730, 0, 0.8, "#a4502e"); amphora(2950, -120, 1.1, "#b8613c"); amphora(5200 + D, -240, 1, "#c98a4a"); amphora(4100, -240, 1, "#b8613c"); amphora(5000, -300, 0.9, "#a4502e")
                for (const [x, y] of sleepers) if (x > v.left - 100 && x < v.right + 100) sleeper(x, y, S.frame, x, { tunic: "#9bbbd8", skin: "#e0b48a", hair: "#4a3326" })
                // lotus lights over the pond water
                for (const [x, y, s] of lotuses) if (x > v.left - 100 && x < v.right + 100) lotus(x, y, s, S.frame, x, true)
                // a faint pink bloom around the arena
                const g = ctx.createRadialGradient(5500 + D, -330, 0, 5500 + D, -330, 800); g.addColorStop(0, "rgba(255,150,210,0.22)"); g.addColorStop(1, "rgba(255,150,210,0)")
                ctx.fillStyle = g; ctx.fillRect(4700 + D, -1130, 1600, 1600)
            })
            S.front(() => {
                const v = story.view()
                story.drift(motes, S.frame, v, [255, 200, 230], 5, { speedX: 0.35, speedY: -0.2, glow: true, alpha: 0.9 })
                // foreground reeds (drawn over the map)
                ctx.strokeStyle = "rgba(70,120,70,0.8)"; ctx.lineWidth = 3; ctx.lineCap = "round"
                for (let x = Math.floor(v.left / 90) * 90; x < v.right; x += 90) {
                    const y = groundAt(x)
                    if (y === null || y === 260 || y === 100 || y === 40 || x < -250 || x > 6350 + D) continue
                    const sw = Math.sin(S.frame * 0.03 + x) * 5
                    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + k * 6, y + 2); ctx.quadraticCurveTo(x + k * 6 + sw, y - 24 - k * 6, x + k * 8 + sw * 1.6, y - 40 - k * 8); ctx.stroke() }
                }
                // a warm vignette
                story.layer(0, (W, H) => { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95); g.addColorStop(0, "rgba(120,50,70,0)"); g.addColorStop(1, "rgba(120,50,70,0.22)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })
                // seal over the exit while the boss lives
                if (S.exitLocked) { ctx.fillStyle = "rgba(255,150,210,0.55)"; ctx.fillRect(level.exit.x - 30, level.exit.y - 130, 100, 150); ctx.strokeStyle = "rgba(255,230,245,0.9)"; ctx.lineWidth = 3; ctx.strokeRect(level.exit.x - 30, level.exit.y - 130, 100, 150) }
            })
        },
    })

    //*********************************************************************
    // end of the slice
    //*********************************************************************
    story.chapter({
        id: "odysseyEnd",
        book: "",
        title: "to be continued",
        sub: "the sea is still wide",
        time: "dusk",
        zoom: 1500,
        bg: "#3a2a4a",
        map: "#4a3d44",
        terrain: { sand: { top: "#e9c9a0", body1: "#b08a6a", body2: "#6e5260" } },
        fallHeight: 2000,
        build(S) {
            level.setPosToSpawn(0, -40)
            level.exit.x = 1700; level.exit.y = -20 // not used, the level ends by walking to the sea
            level.enter.x = -50; level.enter.y = -20
            level.disableExit = true
            S.rect(-500, -1500, 300, 3000, "rock")
            S.rect(-200, 0, 2000, 800, "sand")
            S.rect(1800, -1500, 300, 3000, "rock")
            powerUps.spawn(300, -60, "heal", false)
            S.back(() => {
                story.layer(0, (W, H) => { ctx.fillStyle = "rgba(255,200,140,0.35)"; ctx.fillRect(0, H * 0.58, W, 2); const g = ctx.createLinearGradient(0, H * 0.6, 0, H * 0.8); g.addColorStop(0, "rgba(90,70,130,0.8)"); g.addColorStop(1, "rgba(40,30,80,0.9)"); ctx.fillStyle = g; ctx.fillRect(0, H * 0.6, W, H * 0.2) })
                ship(story.view().cx + 300, story.view().top + story.view().H * 0.6, 1.1, S.frame)
            })
            setTimeout(() => { if (level.levels[level.onLevel] === 'odysseyEnd') story.finish(story.complete ? 'the end' : 'to be continued') }, 6500)
        },
    })
})()