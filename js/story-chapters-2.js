// story-chapters-2.js - N-Gon Re-Gonned: more Odyssey chapters (needs story-mode.js and story-chapters.js loaded first)
//   2. The Cave of Polyphemus (boss: the Cyclops)
//   3. Circe's Palace (boss: Circe)
;(function () {
    "use strict"
    if (!window.story || story.chapters2Loaded) return
    story.chapters2Loaded = true
    const rng = story.rng
    const dist2 = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)

    // puts the chapters in story order, whatever order the files registered them in
    const fixOrder = () => { story.order = ["odysseyLotus", "odysseyCyclops", "odysseyCirce", "odysseyEnd"].filter(id => story.defs[id]) }

    //*********************************************************************
    // art helpers
    //*********************************************************************
    function flame(x, y, s, frame, seed) {
        const g = ctx.createRadialGradient(x, y - 30 * s, 0, x, y - 30 * s, 220 * s)
        g.addColorStop(0, "rgba(255,170,70,0.45)"); g.addColorStop(1, "rgba(255,120,40,0)")
        ctx.fillStyle = g; ctx.fillRect(x - 220 * s, y - 250 * s, 440 * s, 440 * s)
        for (let i = 0; i < 3; i++) {
            const f = Math.sin(frame * 0.2 + seed + i * 2) * 4 * s, h = (46 - i * 12) * s
            ctx.fillStyle = ["#e8501e", "#ff9a2e", "#ffe27a"][i]
            ctx.beginPath(); ctx.moveTo(x - (20 - i * 5) * s, y); ctx.quadraticCurveTo(x - 10 * s + f, y - h * 0.6, x + f, y - h); ctx.quadraticCurveTo(x + 10 * s + f, y - h * 0.6, x + (20 - i * 5) * s, y); ctx.fill()
        }
    }
    function torch(x, y, frame, seed) {
        ctx.fillStyle = "#4a3320"; ctx.fillRect(x - 5, y, 10, 60)
        ctx.fillStyle = "#2a1c10"; ctx.fillRect(x - 11, y - 4, 22, 8)
        flame(x, y - 4, 0.6, frame, seed)
    }
    function stalactite(x, y, w, h) { // hangs down from y
        ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w * 0.1, y + h); ctx.lineTo(x + w / 2, y); ctx.fill()
    }
    function column(x, y, h, w, col, shade) { // a fluted marble column standing on y
        ctx.fillStyle = col; ctx.fillRect(x, y - h, w, h)
        ctx.fillStyle = shade
        for (let i = 1; i < 5; i++) ctx.fillRect(x + (w / 5) * i - 1.5, y - h, 3, h)
        ctx.fillStyle = col
        ctx.fillRect(x - 8, y - h - 14, w + 16, 14); ctx.fillRect(x - 8, y - 14, w + 16, 14)
        ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(x, y - h, 6, h)
    }
    function pig(x, y, frame, seed) { // a plump pink pig, standing around
        const b = Math.sin(frame * 0.05 + seed) * 1.5
        ctx.fillStyle = "rgba(0,0,0,0.15)"; ctx.beginPath(); ctx.ellipse(x, y, 34, 6, 0, 0, 6.283); ctx.fill()
        ctx.fillStyle = "#f3a2b4"; ctx.beginPath(); ctx.ellipse(x, y - 22 + b, 30, 20, 0, 0, 6.283); ctx.fill()
        ctx.fillRect(x - 22, y - 12, 8, 12); ctx.fillRect(x + 14, y - 12, 8, 12)
        ctx.beginPath(); ctx.ellipse(x + 30, y - 26 + b, 15, 13, 0, 0, 6.283); ctx.fill()
        ctx.fillStyle = "#e8849a"; ctx.beginPath(); ctx.ellipse(x + 42, y - 24 + b, 7, 6, 0, 0, 6.283); ctx.fill()
        ctx.beginPath(); ctx.moveTo(x + 24, y - 36 + b); ctx.lineTo(x + 28, y - 48 + b); ctx.lineTo(x + 34, y - 36 + b); ctx.fill()
        ctx.fillStyle = "#2a1a20"; ctx.beginPath(); ctx.arc(x + 33, y - 29 + b, 2, 0, 6.283); ctx.fill()
        ctx.strokeStyle = "#e8849a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 30, y - 28 + b); ctx.quadraticCurveTo(x - 40, y - 34 + b, x - 36, y - 22 + b); ctx.stroke()
    }
    function cypress(x, y, h, w, col) {
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - w, y - h * 0.45, x, y - h); ctx.quadraticCurveTo(x + w, y - h * 0.45, x, y); ctx.fill()
    }
    function brazier(x, y, frame, seed) {
        ctx.fillStyle = "#6b5a3e"; ctx.fillRect(x - 5, y - 60, 10, 60); ctx.fillRect(x - 24, y - 6, 48, 6)
        ctx.beginPath(); ctx.moveTo(x - 26, y - 66); ctx.lineTo(x + 26, y - 66); ctx.lineTo(x + 16, y - 46); ctx.lineTo(x - 16, y - 46); ctx.fill()
        flame(x, y - 66, 0.7, frame, seed)
    }

    //*********************************************************************
    // CHAPTER 2: the Cave of Polyphemus
    //*********************************************************************
    story.chapter({
        id: "odysseyCyclops",
        book: "Book IX",
        title: "The Cave of Polyphemus",
        time: "night",
        zoom: 1750,
        bg: "#1a120e",
        map: "#4a3a2e",
        block: "#7a5a3a",
        terrain: { rock: { top: "#9a8470", body1: "#5c4a3c", body2: "#2e2420", speck: "#8a7460", line: "#1c1410" } },
        fallHeight: 2200,
        build(S) {
            level.setPosToSpawn(100, -40)
            const D = 2400 // the extra tunnels and chasm before the Cyclops' cavern
            level.exit.x = 4950 + D; level.exit.y = -220
            level.enter.x = 50; level.enter.y = -20

            //----- cave -----
            S.rect(-600, -1800, 300, 3600, "rock")
            S.rect(-300, 0, 1500, 1400, "rock")         // entrance floor
            S.rect(1200, -150, 800, 1550, "rock")       // raised ledge, the sheep pen
            S.rect(1400, -380, 240, 36, "wood")
            S.rect(1750, -560, 240, 36, "wood")
            S.rect(2000, 60, 500, 1340, "rock")         // a dip with the fire pit
            S.rect(2150, -120, 160, 30, "wood")         // hop over the pit
            S.rect(2500, -200, 1000, 1600, "rock")      // a second chamber
            S.rect(2700, -440, 240, 36, "wood")
            S.rect(3050, -620, 240, 36, "wood")
            S.rect(3500, 100, 600, 1300, "rock")        // a chasm, cross it on the boards
            S.rect(3580, -80, 160, 34, "wood")
            S.rect(3830, -150, 160, 34, "wood")
            S.rect(4100, -200, 5100 + D - 4100, 1600, "rock") // the long tunnel into the Cyclops' cavern
            S.rect(4300, -440, 240, 36, "wood")
            S.rect(4650, -620, 240, 36, "wood")
            S.rect(5100, -430, 200, 30, "wood")
            S.rect(3000 + D, -440, 240, 36, "wood")
            S.rect(3450 + D, -620, 240, 36, "wood")
            S.rect(3900 + D, -440, 240, 36, "wood")
            S.rect(5100 + D, -1800, 300, 3600, "rock")
            S.rect(-300, -1250, 5400 + D, 450, "rock")  // ceiling

            S.block(500, -60, 80, 60)
            S.block(1600, -210, 70, 60)
            S.block(2900, -260, 90, 60)
            S.block(4500, -260, 80, 60)
            S.block(2900 + D, -260, 90, 60)

            //----- sheep and bats -----
            S.mob("hopper", 1500, -260, { fill: "#f1ece0" })
            S.mob("hopper", 1800, -260, { fill: "#f1ece0" })
            S.mob("starter", 800, -80, { fill: "#b08a6a" })
            S.mob("starter", 1000, -80, { fill: "#b08a6a" })
            S.mob("flutter", 2200, -420, { fill: "#6a4a7a" })
            S.mob("flutter", 3200, -700, { fill: "#6a4a7a" })
            S.mob("slasher", 2900, -300, { fill: "#a05a3a" })
            S.mob("hopper", 3200, -300, { fill: "#f1ece0" })
            S.mob("flutter", 3800, -500, { fill: "#6a4a7a" })
            S.mob("shooter", 4400, -300, { fill: "#a07a3a" })
            S.mob("starter", 4600, -300, { fill: "#b08a6a" })
            S.mob("hopper", 5000, -300, { fill: "#f1ece0" })
            S.mob("slasher", 5300, -300, { fill: "#a05a3a" })
            S.mob("flutter", 5600, -520, { fill: "#6a4a7a" })
            S.mob("shooter", 3700 + D, -300, { fill: "#a07a3a" })
            powerUps.chooseRandomPowerUp(1500, -440)
            powerUps.chooseRandomPowerUp(3500, -680)
            powerUps.chooseRandomPowerUp(4700, -680)
            powerUps.spawn(4000, -260, "heal", false)
            powerUps.spawn(4000 + D, -260, "heal", false)
            powerUps.spawn(5000, -260, "ammo", false)
            powerUps.spawn(1300, -210, "heal", false)
            powerUps.spawn(2700, -260, "ammo", false)
            S.startingPowerUps(100, -80)

            //----- the boss: Polyphemus -----
            let boss = null
            mobs.spawn(4400 + D, -340, 8, 130, "#c98a5a")
            boss = mob[mob.length - 1]
            S.boss = boss
            boss.isBoss = true
            boss.damageReduction = 0.15
            boss.fill = "transparent"; boss.stroke = "transparent"
            boss.leaveBody = false
            boss.isDropPowerUp = false
            Matter.Body.setDensity(boss, 0.014 + 0.0005 * (simulation.difficultyMode || 1))
            boss.seeAtDistance2 = 9e9
            spawn.fixInPlace(boss, 1, 1, 30)
            boss.state = "idle"; boss.timer = 130; boss.aim = 0; boss.talked = false; boss.phase = 0; boss.sheep = []
            boss.onDeath = function () {
                powerUps.spawnBossPowerUp(this.position.x, this.position.y)
                for (const s of this.sheep) if (s.alive) s.death()
                story.dialogue([["polyphemus", "Nobody... Nobody has beaten me... argh."]])
            }
            const eyePos = () => ({ x: boss.position.x - 14, y: boss.position.y - 98 })
            boss.do = story.safe(function () {
                const bp = this.position, pp = player.position
                this.checkStatus()
                this.healthBar1 && this.healthBar1()
                this.seePlayer.recall = 1; this.seePlayer.position = { x: pp.x, y: pp.y }; this.seePlayer.yes = true
                if (!this.talked && pp.x > 4700) {
                    this.talked = true
                    story.dialogue([["polyphemus", "Who comes into my cave? Little men taste so good with wine."]])
                }
                // phases at half and a quarter health: the sheep come to help, and he gets angrier
                const calls = [[0.5, "NOBODY is hurting me! Nobody! Sheep, to me!", 3], [0.25, "I will crush you, little man!", 2]]
                for (let i = this.phase; i < calls.length; i++) if (this.health < calls[i][0] && this.phase === i) {
                    this.phase++
                    story.dialogue([["polyphemus", calls[i][1]]])
                    for (let k = 0; k < calls[i][2]; k++) { spawn.hopper(bp.x - 400 - k * 90, bp.y - 150); const sh = mob[mob.length - 1]; sh.fill = "#f1ece0"; this.sheep.push(sh) }
                }
                this.timer--
                const rage = 1 - this.health
                if (this.state === "idle" && this.timer < 0) {
                    this.state = Math.random() < 0.55 ? "throw" : "beam"
                    this.timer = this.state === "throw" ? 40 : 80
                } else if (this.state === "throw") {
                    if (this.timer === 0) {
                        const hand = { x: bp.x - 90, y: bp.y - 60 }
                        const n = this.health < 0.5 ? 2 : 1
                        for (let i = 0; i < n; i++) {
                            const a = Math.atan2(pp.y - hand.y - 80, pp.x - hand.x) + (i - (n - 1) / 2) * 0.22
                            spawn.bullet(hand.x, hand.y, 2, 42, 7)
                            const b = mob[mob.length - 1]
                            b.fill = "#8a7a68"; b.timeLeft = 260; b.g = 0.0009; b.restitution = 0.2
                            Matter.Body.setDensity(b, 0.0007)
                            Matter.Body.setVelocity(b, { x: Math.cos(a) * 17, y: Math.sin(a) * 17 - 4 })
                            b.onHit = function () { m.takeDamage(0.07 * this.damageScale()); this.death() }
                        }
                    }
                    if (this.timer < -20) { this.state = "idle"; this.timer = Math.max(70, 150 - 70 * rage) }
                } else if (this.state === "beam") {
                    const eye = eyePos()
                    if (this.timer > 0) { // charging, the line follows you
                        this.aim = Math.atan2(pp.y - eye.y, pp.x - eye.x)
                        ctx.strokeStyle = `rgba(255,${80 + (80 - this.timer) * 2},60,${0.25 + 0.3 * (1 - this.timer / 80)})`
                        ctx.lineWidth = 3 + (80 - this.timer) * 0.1
                        ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.moveTo(eye.x, eye.y); ctx.lineTo(eye.x + Math.cos(this.aim) * 2400, eye.y + Math.sin(this.aim) * 2400); ctx.stroke(); ctx.setLineDash([])
                    } else if (this.timer > -40) { // firing
                        const dx = Math.cos(this.aim), dy = Math.sin(this.aim)
                        ctx.strokeStyle = "rgba(255,220,150,0.95)"; ctx.lineWidth = 16; ctx.lineCap = "round"
                        ctx.beginPath(); ctx.moveTo(eye.x, eye.y); ctx.lineTo(eye.x + dx * 2400, eye.y + dy * 2400); ctx.stroke()
                        ctx.strokeStyle = "rgba(255,90,40,0.7)"; ctx.lineWidth = 34; ctx.stroke()
                        const rx = pp.x - eye.x, ry = pp.y - eye.y, along = rx * dx + ry * dy, off = Math.abs(rx * dy - ry * dx)
                        if (along > 0 && off < 34 && m.immuneCycle < m.cycle) m.takeDamage(0.012 * this.damageScale())
                    } else { this.state = "idle"; this.timer = Math.max(60, 140 - 70 * rage) }
                }
                // draw the giant sitting at the back of his cave
                const t = simulation.cycle
                const x = bp.x, y = bp.y
                ctx.save(); ctx.translate(x, y)
                ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(0, 150, 200, 22, 0, 0, 6.283); ctx.fill()
                // legs
                ctx.fillStyle = "#b8794a"; ctx.beginPath(); ctx.ellipse(-70, 112, 105, 38, 0, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.ellipse(70, 118, 100, 36, 0, 0, 6.283); ctx.fill()
                // torso with a rough hide tunic
                const breathe = Math.sin(t * 0.04) * 4
                ctx.fillStyle = "#c98a5a"; ctx.beginPath(); ctx.ellipse(0, 0 + breathe * 0.3, 120, 140, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#6e4e34"; ctx.beginPath(); ctx.moveTo(-110, -36); ctx.quadraticCurveTo(0, -10 + breathe, 110, -36); ctx.lineTo(120, 100); ctx.lineTo(-120, 100); ctx.fill()
                ctx.strokeStyle = "#4a321f"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-90, 30); ctx.lineTo(60, 80); ctx.moveTo(-70, 60); ctx.lineTo(80, 40); ctx.stroke()
                // arms; the near hand holds the throw up when winding up
                const lift = this.state === "throw" ? -60 * (1 - Math.max(0, this.timer) / 40) : 0
                ctx.strokeStyle = "#c98a5a"; ctx.lineWidth = 46; ctx.lineCap = "round"
                ctx.beginPath(); ctx.moveTo(100, -50); ctx.quadraticCurveTo(150, 20, 110, 90); ctx.stroke()
                ctx.beginPath(); ctx.moveTo(-100, -50); ctx.quadraticCurveTo(-170, 0 + lift, -150, -40 + lift * 1.4); ctx.stroke()
                if (this.state === "throw" && this.timer > 0) { ctx.fillStyle = "#8a7a68"; ctx.beginPath(); ctx.arc(-150, -80 + lift * 1.4, 40, 0, 6.283); ctx.fill() }
                // head: heavy brow, one big eye, tangled hair and beard
                ctx.fillStyle = "#c98a5a"; ctx.beginPath(); ctx.ellipse(-14, -108, 74, 70, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#2f1f14"; ctx.beginPath(); ctx.ellipse(-14, -150, 80, 34, 0, Math.PI, 0); ctx.fill()
                for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-80 + i * 20, -150 + (i % 2) * 6, 16, 0, 6.283); ctx.fill() }
                ctx.beginPath(); ctx.moveTo(-70, -80); ctx.quadraticCurveTo(-14, -20 + breathe, 44, -80); ctx.quadraticCurveTo(-14, -60, -70, -80); ctx.fill()
                const charge = this.state === "beam" && this.timer > 0 ? 1 - this.timer / 80 : this.state === "beam" ? 1 : 0
                ctx.fillStyle = "#f7ecd8"; ctx.beginPath(); ctx.ellipse(-14, -104, 32, 26, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = charge > 0 ? `rgb(255,${200 - 150 * charge},${60 - 40 * charge})` : "#6aa0c8"
                ctx.beginPath(); ctx.arc(-14 + Math.cos(this.aim) * 8 * (charge ? 1 : 0), -104 + Math.sin(this.aim) * 6 * (charge ? 1 : 0), 14 + charge * 4, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(-14 + Math.cos(this.aim) * 8 * (charge ? 1 : 0), -104 + Math.sin(this.aim) * 6 * (charge ? 1 : 0), 6, 0, 6.283); ctx.fill()
                ctx.strokeStyle = "#2f1f14"; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(-60, -128); ctx.lineTo(34, -120 + (charge ? 8 : 0)); ctx.stroke()
                ctx.fillStyle = "#2f1f14"; ctx.beginPath(); ctx.ellipse(-14, -62, 26, 8, 0, 0, 6.283); ctx.fill()
                ctx.restore()
                // the club leaning beside him
                ctx.fillStyle = "#6a4a2a"; ctx.beginPath(); ctx.moveTo(x + 170, y + 150); ctx.lineTo(x + 205, y + 150); ctx.lineTo(x + 240, y - 90); ctx.lineTo(x + 150, y - 100); ctx.closePath(); ctx.fill()
            }, "polyphemus")
            S.lockExit(() => boss, "the boulder rolls aside. the way is open")

            //----- scenery -----
            const rr = rng(311)
            const stal = Array.from({ length: 50 }, (_, i) => ({ x: -300 + i * 170 + rr() * 90, w: 60 + rr() * 90, h: 90 + rr() * 220 }))
            const bones = [[900, 0], [1300, -150], [2500, -200], [3300, -200], [4300, -200], [5200, -200], [6000, -200]]
            const embers = story.makeDrift(40, 3), dust = story.makeDrift(50, 17)
            const groundAt = x => x < -300 || x > 5100 + D ? null : x < 1200 ? 0 : x < 2000 ? -150 : x < 2500 ? 60 : x < 3500 ? -200 : x < 4100 ? 100 : -200
            S.back(() => {
                story.layer(0, (W, H) => { // the dark inside of the cave, lit in the middle
                    const g = ctx.createRadialGradient(W * 0.5, H * 0.65, 0, W * 0.5, H * 0.65, H * 1.1)
                    g.addColorStop(0, "rgba(120,60,24,0.55)"); g.addColorStop(0.5, "rgba(48,28,20,0.7)"); g.addColorStop(1, "rgba(10,6,6,0.95)")
                    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
                })
                story.layer(0.1, (W, H, sx) => { // far rock shapes
                    ctx.fillStyle = "rgba(20,12,10,0.55)"
                    story.tile(sx, 900, W, x => stalactite(x, 0, 180, H * 0.36))
                    story.tile(sx * 1.3 + 400, 1200, W, x => { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 140, H * 0.7); ctx.lineTo(x + 330, H); ctx.fill() })
                })
            })
            S.mid(() => {
                const v = story.view()
                ctx.fillStyle = "#1f1612"
                for (const s of stal) if (s.x > v.left - 200 && s.x < v.right + 200) stalactite(s.x, -800, s.w, s.h)
                // torches on the walls, and the cooking fire in the pit
                for (const [x, y, k] of [[500, -330, 1], [1700, -430, 2], [2800, -520, 3], [3300, -400, 7], [4000, -520, 8], [4800, -520, 9], [5500, -480, 10], [6400, -520, 4], [7250, -480, 5]]) if (x > v.left - 100 && x < v.right + 100) torch(x, y, S.frame, k)
                flame(2250, 60, 1.6, S.frame, 9)
                // a cooking pot over the fire
                ctx.fillStyle = "#3a3a3e"; ctx.beginPath(); ctx.ellipse(2250, 5, 60, 40, 0, 0, Math.PI); ctx.fill(); ctx.fillRect(2190, -4, 120, 8)
                // wooden rack with hanging cheese rounds
                ctx.strokeStyle = "#6a4a2a"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(900, 0); ctx.lineTo(900, -200); ctx.lineTo(1080, -200); ctx.lineTo(1080, 0); ctx.stroke()
                ctx.fillStyle = "#e8d08a"; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(940 + i * 50, -170, 20, 0, 6.283); ctx.fill() }
                for (const [x, y] of bones) if (x > v.left - 80 && x < v.right + 80) { ctx.strokeStyle = "#d9cdb4"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 34, y - 12); ctx.stroke(); ctx.beginPath(); ctx.arc(x - 4, y - 8, 7, 0, 6.283); ctx.arc(x + 38, y - 14, 7, 0, 6.283); ctx.stroke() }
                // the boulder that closes the cave mouth (the exit), until he's down
                if (S.exitLocked) { ctx.fillStyle = "#6a5c50"; ctx.beginPath(); ctx.ellipse(5000 + D, -150, 130, 170, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.1)"; ctx.beginPath(); ctx.ellipse(4960 + D, -200, 70, 90, 0, 0, 6.283); ctx.fill() }
            })
            S.front(() => {
                const v = story.view()
                story.drift(embers, S.frame, v, [255, 150, 70], 4, { speedX: 0.1, speedY: -0.5, glow: true, additive: true, alpha: 0.9 })
                story.drift(dust, S.frame, v, [220, 190, 150], 2, { speedX: 0.08, speedY: -0.03, glow: false, alpha: 0.4 })
                story.layer(0, (W, H) => { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.5)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })
            })
        },
    })

    //*********************************************************************
    // CHAPTER 3: Circe's palace
    //*********************************************************************
    story.chapter({
        id: "odysseyCirce",
        book: "Book X",
        title: "Circe's Palace",
        time: "evening",
        zoom: 1700,
        bg: "#e9b08e",
        map: "#7a6a68",
        block: "#d6c3a8",
        terrain: { marble: { top: "#fff6ec", body1: "#efe3d3", body2: "#b9a58f", speck: "#ffffff", line: "#9a8872" } },
        fallHeight: 2200,
        build(S) {
            level.setPosToSpawn(100, -40)
            const D = 2400 // the garden and the long hall before Circe's throne court
            level.exit.x = 3250 + D; level.exit.y = -20
            level.enter.x = 50; level.enter.y = -20

            S.rect(-600, -1800, 300, 3600, "rock")
            S.rect(-300, 0, 1000, 1400, "grass")        // the garden path in
            S.rect(700, 0, 2800 + D, 1400, "marble")    // courtyard, garden and throne court
            S.rect(900, -300, 260, 36, "marble")
            S.rect(1700, -440, 260, 36, "marble")
            S.rect(2500, -300, 260, 36, "marble")
            S.rect(3150, -260, 220, 30, "marble")        // the garden stretch
            S.rect(3550, -420, 220, 30, "marble")
            S.rect(3900, -300, 260, 36, "marble")        // Circe's throne court
            S.rect(4500, -440, 260, 36, "marble")
            S.rect(5500, -300, 260, 36, "marble")
            S.rect(3500 + D, -1800, 300, 3600, "rock")

            S.block(400, -60, 80, 60)
            S.block(1400, -60, 70, 60)
            S.block(3300, -60, 80, 60)
            S.block(4500, -60, 90, 60)

            //----- pigs: the unlucky visitors -----
            S.mob("starter", 1300, -60, { fill: "#f3a2b4" })
            S.mob("starter", 1500, -60, { fill: "#f3a2b4" })
            S.mob("starter", 2000, -60, { fill: "#f3a2b4" })
            S.mob("hopper", 2300, -80, { fill: "#d8a0e8" })
            S.mob("flutter", 1800, -520, { fill: "#c9a0ff" })
            S.mob("shooter", 2700, -380, { fill: "#a07ad0" })
            S.mob("starter", 3000, -60, { fill: "#f3a2b4" })
            S.mob("slasher", 3300, -80, { fill: "#8a60c0" })
            S.mob("hopper", 3600, -80, { fill: "#d8a0e8" })
            S.mob("flutter", 3500, -560, { fill: "#c9a0ff" })
            S.mob("starter", 3800, -60, { fill: "#f3a2b4" })
            S.mob("shooter", 4100, -420, { fill: "#a07ad0" })
            S.mob("hopper", 4400, -80, { fill: "#d8a0e8" })
            S.mob("flutter", 4800, -620, { fill: "#c9a0ff" })
            S.mob("starter", 5000, -60, { fill: "#f3a2b4" })
            powerUps.chooseRandomPowerUp(1000, -360)
            powerUps.chooseRandomPowerUp(2600, -360)
            powerUps.chooseRandomPowerUp(3600, -480)
            powerUps.spawn(3500, -60, "heal", false)
            powerUps.spawn(4300, -60, "ammo", false)
            powerUps.spawn(5100, -60, "heal", false)
            powerUps.spawn(700, -60, "heal", false)
            powerUps.spawn(2200, -60, "ammo", false)
            S.startingPowerUps(100, -80)

            //----- the boss: Circe -----
            const spots = [{ x: 5300, y: -230 }, { x: 4630, y: -560 }, { x: 4030, y: -420 }, { x: 5630, y: -420 }]
            let boss = null
            mobs.spawn(spots[0].x, spots[0].y, 6, 52, "#c9a0ff")
            boss = mob[mob.length - 1]
            S.boss = boss
            boss.isBoss = true
            boss.damageReduction = 0.1
            boss.fill = "transparent"; boss.stroke = "transparent"
            boss.leaveBody = false; boss.isDropPowerUp = false
            Matter.Body.setDensity(boss, 0.010 + 0.0004 * (simulation.difficultyMode || 1))
            boss.seeAtDistance2 = 9e9
            boss.spot = 0; boss.blink = 340; boss.cast = 120; boss.volleys = 0; boss.flash = 0; boss.talked = false; boss.half = false; boss.pigs = []
            boss.onDeath = function () {
                powerUps.spawnBossPowerUp(this.position.x, this.position.y)
                for (const p of this.pigs) if (p.alive) p.death()
                story.dialogue([["circe", "Enough. I yield, wanderer. You may have your men back as men."]])
            }
            boss.do = story.safe(function () {
                const pp = player.position
                this.checkStatus()
                this.healthBar1 && this.healthBar1()
                this.seePlayer.recall = 1; this.seePlayer.position = { x: pp.x, y: pp.y }; this.seePlayer.yes = true
                if (!this.talked && pp.x > 3600) {
                    this.talked = true
                    story.dialogue([["circe", "A hero, in my halls. Sit, eat... or squeal like the rest."]])
                }
                if (!this.half && this.health < 0.5) { this.half = true; story.dialogue([["circe", "That herb in your hand... clever. But I have more tricks."]]) }
                // hover at the current spot
                const tgt = spots[this.spot]
                const bob = Math.sin(simulation.cycle * 0.05) * 12
                Matter.Body.setPosition(this, { x: this.position.x + (tgt.x - this.position.x) * 0.2, y: this.position.y + (tgt.y + bob - this.position.y) * 0.2 })
                Matter.Body.setVelocity(this, { x: 0, y: 0 })
                // blink to another spot
                this.blink--
                if (this.blink < 0) {
                    this.blink = this.health < 0.5 ? 200 : 300
                    let n = this.spot
                    while (n === this.spot) n = Math.floor(Math.random() * spots.length)
                    this.spot = n
                    this.flash = 18
                    simulation.drawList.push({ x: this.position.x, y: this.position.y, radius: 120, color: "rgba(201,160,255,0.5)", time: 16 })
                }
                // potion bolts, now and then a pig is conjured
                this.cast--
                if (this.cast < 0) {
                    this.cast = this.health < 0.5 ? 85 : 120
                    this.volleys++
                    const n = this.health < 0.5 ? 5 : 3
                    for (let i = 0; i < n; i++) {
                        const a = Math.atan2(pp.y - this.position.y, pp.x - this.position.x) + (i - (n - 1) / 2) * 0.25
                        spawn.bullet(this.position.x, this.position.y, 1, 15, 6)
                        const b = mob[mob.length - 1]
                        b.fill = i % 2 ? "#d49bff" : "#ff9bd1"; b.timeLeft = 280; b.g = 0
                        Matter.Body.setVelocity(b, { x: Math.cos(a) * 8, y: Math.sin(a) * 8 })
                        b.onHit = function () { m.takeDamage(0.02 * this.damageScale()); this.death() }
                    }
                    this.pigs = this.pigs.filter(p => p.alive)
                    if (this.volleys % 3 === 0 && this.pigs.length < 4) { spawn.starter(this.position.x, this.position.y + 60); const p = mob[mob.length - 1]; p.fill = "#f3a2b4"; this.pigs.push(p) }
                }
                // draw her: an elegant sorceress with a flowing robe, diadem and a glowing staff
                const t = simulation.cycle, x = this.position.x, y = this.position.y
                const face = pp.x < x ? -1 : 1
                const sw = Math.sin(t * 0.05), sw2 = Math.sin(t * 0.05 + 1.4)
                const raise = this.cast < 26 ? -16 * (1 - this.cast / 26) : 0
                ctx.save(); ctx.translate(x, y)
                const glow = ctx.createRadialGradient(0, -10, 0, 0, -10, 190); glow.addColorStop(0, `rgba(201,160,255,${0.3 + this.flash * 0.02})`); glow.addColorStop(1, "rgba(201,160,255,0)")
                ctx.fillStyle = glow; ctx.fillRect(-190, -200, 380, 380)
                if (this.flash > 0) this.flash--
                // orbiting sparkles
                for (let i = 0; i < 6; i++) { const a = t * 0.03 + i * 1.047, r = 90 + 14 * Math.sin(t * 0.05 + i); ctx.fillStyle = `rgba(255,220,250,${0.5 + 0.4 * Math.sin(t * 0.1 + i)})`; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.7 - 10, 2.5, 0, 6.283); ctx.fill() }
                ctx.scale(face, 1)
                // long hair behind, with a violet sheen
                ctx.fillStyle = "#1c1020"; ctx.beginPath(); ctx.moveTo(-14, -66); ctx.bezierCurveTo(-62 + sw * 6, -40, -70 + sw2 * 10, 40, -44 + sw * 12, 96); ctx.bezierCurveTo(-30, 70, -12, 30, 2, -14); ctx.closePath(); ctx.fill()
                ctx.strokeStyle = "rgba(160,110,210,0.45)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-26, -50); ctx.bezierCurveTo(-52 + sw * 5, -10, -56 + sw2 * 8, 40, -40 + sw * 10, 80); ctx.stroke()
                // cloak behind the shoulders
                ctx.fillStyle = "#3d2563"; ctx.beginPath(); ctx.moveTo(-24, -24); ctx.quadraticCurveTo(-78 + sw * 6, 30, -64 + sw2 * 8, 112); ctx.lineTo(-20, 96); ctx.closePath(); ctx.fill()
                ctx.strokeStyle = "#f0d070"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-64 + sw2 * 8, 112); ctx.lineTo(-20, 96); ctx.stroke()
                // the robe, layered, ending in a drifting mist
                const rg = ctx.createLinearGradient(0, -30, 0, 110); rg.addColorStop(0, "#8d66c8"); rg.addColorStop(1, "#4d2f85")
                ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(-24, -24); ctx.quadraticCurveTo(-52, 40 + sw * 3, -44, 104); ctx.quadraticCurveTo(-20, 120 + sw2 * 4, 0, 108); ctx.quadraticCurveTo(22, 122 + sw * 4, 46, 102); ctx.quadraticCurveTo(54, 40, 24, -24); ctx.closePath(); ctx.fill()
                ctx.strokeStyle = "rgba(40,20,80,0.35)"; ctx.lineWidth = 2
                for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 6, 24); ctx.quadraticCurveTo(i * 9 + sw * 2, 64, i * 13, 106 + sw2 * 3); ctx.stroke() }
                ctx.fillStyle = "rgba(220,190,255,0.35)"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(-30 + i * 22 + sw * 4, 112 + i % 2 * 6, 20, 7, 0, 0, 6.283); ctx.fill() }
                // gold trim: neckline, belt cord and hem
                ctx.strokeStyle = "#f0d070"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-20, -22); ctx.quadraticCurveTo(0, 6, 20, -22); ctx.stroke()
                ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-26, 30); ctx.quadraticCurveTo(0, 42, 28, 30); ctx.stroke()
                ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(4, 34); ctx.quadraticCurveTo(10, 60, 2, 82); ctx.stroke()
                ctx.fillStyle = "#f0d070"; ctx.beginPath(); ctx.arc(0, 38, 5, 0, 6.283); ctx.fill()
                // neck and shoulders
                ctx.fillStyle = "#f0cfae"; ctx.beginPath(); ctx.moveTo(-8, -34); ctx.lineTo(10, -34); ctx.lineTo(14, -22); ctx.quadraticCurveTo(0, -12, -14, -22); ctx.closePath(); ctx.fill()
                // the face
                ctx.fillStyle = "#f3d6b8"; ctx.beginPath(); ctx.moveTo(-18, -62); ctx.quadraticCurveTo(-20, -38, -4, -30); ctx.quadraticCurveTo(14, -32, 20, -52); ctx.quadraticCurveTo(22, -76, 0, -80); ctx.quadraticCurveTo(-18, -80, -18, -62); ctx.fill()
                ctx.fillStyle = "rgba(230,150,150,0.35)"; ctx.beginPath(); ctx.ellipse(10, -48, 5, 3, 0, 0, 6.283); ctx.fill()
                // hair on top and a side fringe
                ctx.fillStyle = "#1c1020"; ctx.beginPath(); ctx.moveTo(-22, -58); ctx.quadraticCurveTo(-26, -92, 2, -90); ctx.quadraticCurveTo(26, -86, 22, -62); ctx.quadraticCurveTo(14, -74, -4, -72); ctx.quadraticCurveTo(-14, -70, -22, -58); ctx.fill()
                // eye, lashes, brow, nose, lips, earring
                ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(10, -56, 6, 3.2, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#9b5fe0"; ctx.beginPath(); ctx.arc(11.5, -56, 2.6, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#1a0d22"; ctx.beginPath(); ctx.arc(11.8, -56, 1.2, 0, 6.283); ctx.fill()
                ctx.strokeStyle = "#1a0d22"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(4, -57); ctx.quadraticCurveTo(10, -61, 16, -57); ctx.stroke()
                ctx.beginPath(); ctx.moveTo(4, -64); ctx.quadraticCurveTo(10, -68, 17, -63); ctx.stroke()
                ctx.strokeStyle = "rgba(150,100,80,0.7)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(14, -52); ctx.lineTo(18, -45); ctx.lineTo(14, -44); ctx.stroke()
                ctx.fillStyle = "#c2506f"; ctx.beginPath(); ctx.ellipse(10, -38, 5, 2.2, 0.1, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#f0d070"; ctx.beginPath(); ctx.arc(-14, -42, 2.5, 0, 6.283); ctx.fill()
                // gold diadem with a gem
                ctx.strokeStyle = "#f0d070"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(0, -76, 21, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke()
                ctx.fillStyle = "#ff9bd1"; ctx.beginPath(); ctx.moveTo(0, -101); ctx.lineTo(5, -95); ctx.lineTo(0, -89); ctx.lineTo(-5, -95); ctx.fill()
                // arm with a bracelet, holding the staff
                ctx.strokeStyle = "#8d66c8"; ctx.lineWidth = 13; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(16, -18); ctx.quadraticCurveTo(38, -2, 50, 6 + raise); ctx.stroke()
                ctx.strokeStyle = "#f3d6b8"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(40, 2 + raise * 0.6); ctx.lineTo(54, 8 + raise); ctx.stroke()
                ctx.strokeStyle = "#f0d070"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(40, -3 + raise * 0.6); ctx.lineTo(42, 8 + raise * 0.6); ctx.stroke()
                // the staff: carved wood with a spiral, a crescent cradle and a glowing orb
                ctx.strokeStyle = "#5a3d24"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(56, 112); ctx.lineTo(56, -78 + raise); ctx.stroke()
                ctx.strokeStyle = "#f0d070"; ctx.lineWidth = 2
                for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(52, -66 + raise + i * 20); ctx.lineTo(60, -58 + raise + i * 20); ctx.stroke() }
                ctx.strokeStyle = "#f0d070"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(56, -90 + raise, 15, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke()
                const og = ctx.createRadialGradient(56, -96 + raise, 0, 56, -96 + raise, 52 + 6 * Math.sin(t * 0.1)); og.addColorStop(0, "rgba(255,210,245,1)"); og.addColorStop(0.35, "rgba(255,150,225,0.6)"); og.addColorStop(1, "rgba(255,150,225,0)")
                ctx.fillStyle = og; ctx.fillRect(0, -160 + raise, 112, 120)
                ctx.fillStyle = "#fff0fa"; ctx.beginPath(); ctx.arc(56, -96 + raise, 7, 0, 6.283); ctx.fill()
                ctx.restore()
            }, "circe")
            S.lockExit(() => boss, "the doors of the palace open")

            //----- scenery -----
            const rr = rng(909)
            const motes = story.makeDrift(40, 13)
            S.back(() => {
                story.layer(0, (W, H) => { // low sun glow and sea
                    const g = ctx.createRadialGradient(W * 0.7, H * 0.62, 0, W * 0.7, H * 0.62, H * 0.8); g.addColorStop(0, "rgba(255,200,120,0.55)"); g.addColorStop(1, "rgba(255,200,120,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
                    const sea = ctx.createLinearGradient(0, H * 0.62, 0, H * 0.8); sea.addColorStop(0, "rgba(255,180,140,0.7)"); sea.addColorStop(1, "rgba(110,90,150,0.85)"); ctx.fillStyle = sea; ctx.fillRect(0, H * 0.62, W, H * 0.18)
                    ctx.fillStyle = "rgba(255,230,190,0.5)"; for (let i = 0; i < 18; i++) ctx.fillRect((i * 211 + S.frame * 0.3) % (W + 60) - 30, H * 0.64 + (i * 37 % 100) / 100 * H * 0.12, 36 + (i % 3) * 16, 2)
                })
                story.layer(0.06, (W, H, sx) => { ctx.fillStyle = "rgba(110,80,110,0.5)"; story.tile(sx, 1400, W, x => { ctx.beginPath(); ctx.moveTo(x, H * 0.64); ctx.quadraticCurveTo(x + 260, H * 0.5, x + 560, H * 0.64); ctx.fill() }) })
                story.layer(0.2, (W, H, sx) => { story.tile(sx, 520, W, x => cypress(x, H * 0.84, H * 0.34, 34, "rgba(70,70,70,0.55)")) })
                story.layer(0.35, (W, H, sx) => { // a far colonnade with a roof line
                    story.tile(sx, 360, W, x => column(x, H * 0.86, H * 0.42, 40, "rgba(236,214,196,0.55)", "rgba(120,90,90,0.25)"))
                    ctx.fillStyle = "rgba(226,200,184,0.6)"; ctx.fillRect(0, H * 0.86 - H * 0.42 - 40, W, 28)
                })
            })
            S.mid(() => {
                const v = story.view()
                for (const x of [760, 1280, 1800, 2320, 2840, 3360, 3880, 4400, 4920, 5440, 5760]) if (x > v.left - 120 && x < v.right + 120) column(x, 0, 520, 60, "#f3e8d8", "rgba(120,100,90,0.25)")
                ctx.fillStyle = "#e6d6c0"; ctx.fillRect(720, -560, 2800 + D, 26) // architrave
                ctx.fillStyle = "rgba(60,30,70,0.5)"; ctx.fillRect(720, -534, 2800 + D, 6)
                for (const x of [1030, 2050, 3070, 4090, 5110]) if (x > v.left - 100 && x < v.right + 100) brazier(x, 0, S.frame, x)
                // vines on the columns
                ctx.strokeStyle = "rgba(80,130,80,0.85)"; ctx.lineWidth = 4
                for (const x of [760, 1800, 2840, 3880, 4920]) { ctx.beginPath(); ctx.moveTo(x + 10, -520); for (let i = 1; i <= 10; i++) ctx.lineTo(x + 10 + Math.sin(i * 1.3) * 14, -520 + i * 50); ctx.stroke() }
                // the pigs' pen
                ctx.strokeStyle = "#8a6a3a"; ctx.lineWidth = 7
                ctx.beginPath(); ctx.moveTo(1180, 0); ctx.lineTo(1180, -90); ctx.moveTo(1560, 0); ctx.lineTo(1560, -90); ctx.moveTo(1180, -70); ctx.lineTo(1560, -70); ctx.moveTo(1180, -40); ctx.lineTo(1560, -40); ctx.stroke()
                pig(1260, 0, S.frame, 1); pig(1400, 0, S.frame, 4); pig(1500, 0, S.frame, 7)
                // a banquet table, laid for the guests
                ctx.fillStyle = "#8a5a3a"; ctx.fillRect(2200, -80, 240, 14); ctx.fillRect(2210, -66, 12, 66); ctx.fillRect(2418, -66, 12, 66)
                ctx.fillStyle = "#c04a4a"; ctx.beginPath(); ctx.arc(2250, -92, 12, 0, 6.283); ctx.fill(); ctx.fillStyle = "#e8d08a"; ctx.beginPath(); ctx.ellipse(2330, -88, 34, 8, 0, 0, 6.283); ctx.fill()
                ctx.fillStyle = "#9a4a8a"; ctx.fillRect(2380, -120, 16, 40)
                // a second pen and a long banquet in the garden stretch
                ctx.strokeStyle = "#8a6a3a"; ctx.lineWidth = 7
                ctx.beginPath(); ctx.moveTo(3800, 0); ctx.lineTo(3800, -90); ctx.moveTo(4180, 0); ctx.lineTo(4180, -90); ctx.moveTo(3800, -70); ctx.lineTo(4180, -70); ctx.moveTo(3800, -40); ctx.lineTo(4180, -40); ctx.stroke()
                pig(3880, 0, S.frame, 2); pig(4000, 0, S.frame, 5); pig(4110, 0, S.frame, 8)
                ctx.fillStyle = "#8a5a3a"; ctx.fillRect(4700, -80, 300, 14); ctx.fillRect(4710, -66, 12, 66); ctx.fillRect(4978, -66, 12, 66)
                ctx.fillStyle = "#e8d08a"; ctx.beginPath(); ctx.ellipse(4760, -88, 34, 8, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = "#c04a4a"; ctx.beginPath(); ctx.arc(4850, -92, 12, 0, 6.283); ctx.fill(); ctx.fillStyle = "#9a4a8a"; ctx.fillRect(4920, -120, 16, 40)
                // a fountain
                ctx.fillStyle = "#d9cdbb"; ctx.fillRect(3440, -34, 120, 34); ctx.fillRect(3490, -110, 20, 76); ctx.beginPath(); ctx.ellipse(3500, -110, 54, 12, 0, 0, 6.283); ctx.fill()
                ctx.strokeStyle = "rgba(170,220,255,0.8)"; ctx.lineWidth = 3
                for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(3500, -118); ctx.quadraticCurveTo(3500 + i * 20, -170 + Math.abs(i) * 14, 3500 + i * 38, -50 + Math.sin(S.frame * 0.1 + i) * 4); ctx.stroke() }
                // sealed doors in the right wall
                if (S.exitLocked) { ctx.fillStyle = "#6a4a30"; ctx.fillRect(3190 + D, -190, 120, 190); ctx.strokeStyle = "#f0d070"; ctx.lineWidth = 4; ctx.strokeRect(3190 + D, -190, 120, 190); ctx.beginPath(); ctx.moveTo(3250 + D, -190); ctx.lineTo(3250 + D, 0); ctx.stroke() }
            })
            S.front(() => {
                const v = story.view()
                story.drift(motes, S.frame, v, [255, 220, 255], 4, { speedX: 0.2, speedY: -0.25, glow: true, additive: true, alpha: 0.8 })
                story.layer(0, (W, H) => { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H); g.addColorStop(0, "rgba(80,30,90,0)"); g.addColorStop(1, "rgba(80,30,90,0.25)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) })
            })
        },
    })

    fixOrder()
})()