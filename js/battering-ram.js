// BATTERING RAM skin tech for n-gon
// A skin tech: it changes how your character looks and gives a big new ability.
// Hold the ram key to charge, release to launch yourself at your cursor.
// Hitting a mob deals big damage, but costs you some health. Missing costs nothing.
// Load it from index.html like the other files. Give it to yourself with:  tech.giveTech("battering ram")
// Change the numbers in SETTINGS below to change how it feels.

(function () {
    const SETTINGS = {
        KEY: "ShiftLeft",         // the key you hold to charge (a key code like "KeyF", "KeyQ" or "ShiftLeft")
        MAX_CHARGE_FRAMES: 90,    // frames of holding for a full charge (60 frames is 1 second)
        MIN_CHARGE_FRAMES: 12,    // a quicker tap than this does nothing
        CHARGE_SLOW: 0.9,         // sideways speed is multiplied by this every frame while you charge (lower = slower)
        MIN_SPEED: 26,            // ram speed at the smallest charge
        MAX_SPEED: 58,            // ram speed at full charge
        MIN_DASH_FRAMES: 8,       // how long the ram lasts at the smallest charge
        MAX_DASH_FRAMES: 16,      // how long the ram lasts at full charge
        BASE_DAMAGE: 1.5,         // damage to the mob even with a tiny charge
        DAMAGE_PER_CHARGE: 12,    // extra damage at full charge (lower this if it's too strong)
        KNOCKBACK: 1.0,           // how hard mobs get thrown (heavier mobs fly less)
        MAX_MOB_SPEED: 45,        // speed limit for thrown mobs
        STUN_FRAMES: 90,          // stun on a full-charge hit
        SELF_DAMAGE_MIN: 0.02,    // health you lose on the smallest hit (1.0 is a full health bar)
        SELF_DAMAGE_MAX: 0.08,    // health you lose on a full-charge hit
        HIT_REACH: 14,            // extra reach in front of the ram so hits feel fair
        IMMUNE_AFTER_HIT: 20,     // frames you can't be hurt right after a ram
        COOLDOWN: 45              // frames before you can charge again
    }
    const S = SETTINGS

    let keyDown = false     // is the key held right now
    let released = false    // was the key let go since the last frame
    let charge = 0          // frames charged so far
    let dash = null         // the ram in progress, or null
    let cooldownUntil = 0
    let watcher = null      // the per-frame update, kept in simulation.ephemera
    let listenersOn = false
    const trail = []        // recent positions for the speed streak

    const lerp = (a, b, t) => a + (b - a) * t
    const keyLabel = () => S.KEY.replace(/^(Key|Digit)/, "").replace(/(Left|Right)$/, "")

    // same damage helper as the other mods, so damage techs boost the ram too
    const damageMultiplier = () => {
        let mult = 1
        if (typeof tech !== "undefined" && typeof tech.damageFromTech === "function") mult *= tech.damageFromTech()
        if (typeof m.dmgScale === "number") mult *= m.dmgScale
        return mult
    }

    // ---- keys ----
    const onKeyDown = (e) => {
        if (e.code === S.KEY && !e.repeat) {
            keyDown = true
            released = false
        }
    }
    const onKeyUp = (e) => {
        if (e.code === S.KEY && keyDown) {
            keyDown = false
            released = true
        }
    }
    const onBlur = () => { // clicking away from the game cancels the charge
        keyDown = false
        released = false
        charge = 0
    }
    const addListeners = () => {
        if (listenersOn) return
        window.addEventListener("keydown", onKeyDown)
        window.addEventListener("keyup", onKeyUp)
        window.addEventListener("blur", onBlur)
        listenersOn = true
    }
    const removeListeners = () => {
        window.removeEventListener("keydown", onKeyDown)
        window.removeEventListener("keyup", onKeyUp)
        window.removeEventListener("blur", onBlur)
        listenersOn = false
    }
    // undo everything this skin set up (safe to call more than once)
    const cleanup = () => {
        removeListeners()
        keyDown = false
        released = false
        charge = 0
        dash = null
        trail.length = 0
        if (watcher) {
            simulation.removeEphemera(watcher)
            watcher = null
        }
    }

    // ---- the ram ----
    const chargePower = () => Math.max(0, Math.min(1, (charge - S.MIN_CHARGE_FRAMES) / (S.MAX_CHARGE_FRAMES - S.MIN_CHARGE_FRAMES)))

    const startDash = () => {
        const power = chargePower()
        dash = {
            dx: Math.cos(m.angle),
            dy: Math.sin(m.angle),
            speed: lerp(S.MIN_SPEED, S.MAX_SPEED, power),
            frames: Math.round(lerp(S.MIN_DASH_FRAMES, S.MAX_DASH_FRAMES, power)),
            frame: 0,
            power: power
        }
        charge = 0
    }

    const endDash = (isHit) => {
        const d = dash
        dash = null
        trail.length = 0
        cooldownUntil = m.cycle + S.COOLDOWN
        if (isHit) { // bounce back a little
            Matter.Body.setVelocity(player, { x: -d.dx * 5, y: -d.dy * 5 - 2 })
        } else { // lose most of the speed so you don't fly off
            Matter.Body.setVelocity(player, { x: player.velocity.x * 0.4, y: player.velocity.y * 0.4 })
        }
    }

    // a ring and sparks where the ram landed
    const addImpact = (x, y, power) => {
        const LIFE = 12
        let life = LIFE
        const sparks = []
        const count = 6 + Math.floor(10 * power)
        for (let i = 0; i < count; i++) sparks.push({ a: 2 * Math.PI * Math.random(), len: 25 + 60 * Math.random() * (0.5 + power) })
        simulation.ephemera.push({
            name: "battering ram impact",
            do() {
                life--
                if (life <= 0) {
                    simulation.removeEphemera(this)
                    return
                }
                const t = life / LIFE
                ctx.save()
                ctx.beginPath()
                ctx.arc(x, y, 20 + (60 + 40 * power) * (1 - t), 0, 2 * Math.PI)
                ctx.strokeStyle = `rgba(255,190,80,${0.8 * t})`
                ctx.lineWidth = 5 * t + 1
                ctx.stroke()
                ctx.beginPath()
                for (const s of sparks) {
                    ctx.moveTo(x + Math.cos(s.a) * s.len * (1 - t) * 0.5, y + Math.sin(s.a) * s.len * (1 - t) * 0.5)
                    ctx.lineTo(x + Math.cos(s.a) * s.len * (1 - t), y + Math.sin(s.a) * s.len * (1 - t))
                }
                ctx.strokeStyle = `rgba(255,240,200,${t})`
                ctx.lineWidth = 2
                ctx.stroke()
                ctx.restore()
            }
        })
    }

    const ramHit = (who, d) => {
        const power = d.power
        if (typeof who.foundPlayer === "function") who.foundPlayer()
        if (typeof who.damage === "function") who.damage((S.BASE_DAMAGE + S.DAMAGE_PER_CHARGE * power) * damageMultiplier())
        if (who.alive) {
            if (typeof mobs !== "undefined" && typeof mobs.statusStun === "function") mobs.statusStun(who, Math.round(S.STUN_FRAMES * power))
            const massRoot = Math.sqrt(Math.max(1, who.mass))
            let vx = d.dx * d.speed * S.KNOCKBACK / massRoot
            let vy = d.dy * d.speed * S.KNOCKBACK / massRoot
            const v = Math.sqrt(vx * vx + vy * vy)
            if (v > S.MAX_MOB_SPEED) {
                vx *= S.MAX_MOB_SPEED / v
                vy *= S.MAX_MOB_SPEED / v
            }
            Matter.Body.setVelocity(who, { x: vx, y: vy })
        }
        addImpact(who.position.x, who.position.y, power)
        if (typeof m.damage === "function") m.damage(lerp(S.SELF_DAMAGE_MIN, S.SELF_DAMAGE_MAX, power)) // the ram costs you a little health
        if (m.immuneCycle < m.cycle + S.IMMUNE_AFTER_HIT) m.immuneCycle = m.cycle + S.IMMUNE_AFTER_HIT
        endDash(true)
    }

    const runDash = () => {
        const d = dash
        if (d.frame > 1 && player.speed < d.speed * 0.35) { // something solid stopped you: end the ram, no hit
            endDash(false)
            return
        }
        if (m.immuneCycle < m.cycle + 3) m.immuneCycle = m.cycle + 3 // nothing can hurt you mid-ram
        Matter.Body.setVelocity(player, { x: d.dx * d.speed, y: d.dy * d.speed })
        trail.push({ x: m.pos.x, y: m.pos.y })
        if (trail.length > 8) trail.shift()
        let best = null
        for (let i = 0; i < mob.length; i++) {
            const who = mob[i]
            if (!who.alive) continue
            const dx = who.position.x - m.pos.x
            const dy = who.position.y - m.pos.y
            const dist = Math.sqrt(dx * dx + dy * dy)
            if (dist < who.radius + 30 + S.HIT_REACH && (!best || dist < best.dist)) best = { who: who, dist: dist }
        }
        if (best) {
            ramHit(best.who, d)
            return
        }
        d.frame++
        if (d.frame >= d.frames) endDash(false)
    }

    // runs every frame while this skin is on
    const tick = () => {
        if (!m.isAltSkin) { // the skin was removed some other way
            cleanup()
            return
        }
        if (dash) {
            runDash()
            return
        }
        if (released) {
            released = false
            if (charge >= S.MIN_CHARGE_FRAMES && m.cycle >= cooldownUntil) {
                startDash()
                runDash()
            } else {
                charge = 0
            }
            return
        }
        if (keyDown && m.cycle >= cooldownUntil) {
            charge = Math.min(S.MAX_CHARGE_FRAMES, charge + 1)
            Matter.Body.setVelocity(player, { x: player.velocity.x * S.CHARGE_SLOW, y: player.velocity.y }) // you dig in while charging
        } else if (!keyDown) {
            charge = 0
        }
    }

    // ---- how it looks ----
    const batteringRam = () => {
        m.isAltSkin = true
        m.hardLandCDScale = 1.5
        m.color = { hue: 25, sat: 35, light: 55 }
        m.setFillColors()
        const grd = ctx.createLinearGradient(-30, -8, 30, 10)
        grd.addColorStop(0, "#9a8a7a")
        grd.addColorStop(0.5, "#6f6257")
        grd.addColorStop(1, "#4a4038")
        m.bodyGradient = grd
        m.drawLeg = m.skin.defaultDrawLegs

        m.draw = function () {
            const charging = !dash && keyDown && charge > 0
            const p = charging ? Math.min(1, charge / S.MAX_CHARGE_FRAMES) : 0
            const ready = charge >= S.MIN_CHARGE_FRAMES
            ctx.fillStyle = m.fillColor
            m.walk_cycle += m.flipLegs * m.Vx
            if (dash) { // speed streak behind you
                for (let i = 0; i < trail.length; i++) {
                    ctx.beginPath()
                    ctx.arc(trail[i].x, trail[i].y, 26, 0, 2 * Math.PI)
                    ctx.fillStyle = `rgba(255,170,60,${0.04 * (i + 1)})`
                    ctx.fill()
                }
            }
            ctx.save()
            ctx.globalAlpha = (m.immuneCycle < m.cycle || dash) ? 1 : m.cycle % 3 ? 0.1 : 0.65 + 0.1 * Math.random()
            ctx.translate(m.pos.x, m.pos.y)
            m.calcLeg(Math.PI, -3)
            m.drawLeg("#4a4a4a")
            m.calcLeg(0, 0)
            m.drawLeg("#333")
            ctx.rotate(m.angle)

            if (ready && charging) { // line showing roughly how far the ram will carry you
                const power = chargePower()
                const dist = lerp(S.MIN_SPEED, S.MAX_SPEED, power) * lerp(S.MIN_DASH_FRAMES, S.MAX_DASH_FRAMES, power)
                ctx.setLineDash([8, 10])
                ctx.beginPath()
                ctx.moveTo(62, 0)
                ctx.lineTo(62 + dist, 0)
                ctx.strokeStyle = `rgba(255,${200 - 120 * power},60,${0.2 + 0.2 * Math.random()})`
                ctx.lineWidth = 2
                ctx.stroke()
                ctx.setLineDash([])
            }

            ctx.beginPath() // body
            ctx.arc(0, 0, 30, 0, 2 * Math.PI)
            ctx.fillStyle = m.bodyGradient
            ctx.fill()
            ctx.strokeStyle = "#2b2118"
            ctx.lineWidth = 2
            ctx.stroke()
            ctx.beginPath() // armor plate across the front
            ctx.arc(0, 0, 30, -1.0, 1.0)
            ctx.strokeStyle = "#7d7d7d"
            ctx.lineWidth = 7
            ctx.stroke()

            ctx.save() // the ram: pulls back while charging, thrusts forward while ramming
            ctx.translate(dash ? 10 : -14 * p, 0)
            ctx.fillStyle = "#7a5232"
            ctx.fillRect(6, -8, 38, 16)
            ctx.strokeStyle = "#3a2412"
            ctx.lineWidth = 2
            ctx.strokeRect(6, -8, 38, 16)
            ctx.fillStyle = "#555"
            ctx.fillRect(14, -9, 4, 18)
            ctx.fillRect(30, -9, 4, 18)
            ctx.beginPath() // iron head
            ctx.moveTo(44, -11)
            ctx.lineTo(57, -6)
            ctx.lineTo(57, 6)
            ctx.lineTo(44, 11)
            ctx.closePath()
            ctx.fillStyle = p > 0 ? `rgb(${140 + Math.floor(100 * p)},${130 - Math.floor(60 * p)},${120 - Math.floor(70 * p)})` : "#8d8d8d" // glows hot as it charges
            ctx.fill()
            ctx.strokeStyle = "#2a2a2a"
            ctx.stroke()
            ctx.restore()

            if (p > 0) { // glow ring that builds with the charge
                ctx.beginPath()
                ctx.arc(0, 0, 33, 0, 2 * Math.PI)
                ctx.strokeStyle = `rgba(255,${200 - 120 * p},40,${0.15 + 0.5 * p * (0.7 + 0.3 * Math.random())})`
                ctx.lineWidth = 3
                ctx.stroke()
            }
            ctx.restore()

            if (p > 0) { // charge bar under the player
                const w = 50
                const h = 6
                ctx.fillStyle = "rgba(0,0,0,0.35)"
                ctx.fillRect(m.pos.x - w / 2, m.pos.y + 58, w, h)
                ctx.fillStyle = ready ? `rgb(255,${200 - Math.floor(120 * p)},50)` : "#997"
                ctx.fillRect(m.pos.x - w / 2, m.pos.y + 58, w * p, h)
            }
            m.yOff = m.yOff * 0.85 + m.yOffGoal * 0.15 // smoothly move leg height towards height goal
            powerUps.boost.draw()
        }

        cleanup() // starting fresh, in case it was on before
        addListeners()
        watcher = { name: "battering ram", do: tick }
        simulation.ephemera.push(watcher)
    }

    // ---- the tech that gives the skin ----
    // built like the game's own skin techs (see tungsten carbide in tech.js)
    const makeTech = () => ({
        name: "battering ram",
        descriptionFunction() {
            return `hold <strong>${keyLabel()}</strong> to charge, release to <strong>ram</strong> toward your cursor<br>a ram that hits a mob does big <strong class='color-d' data-help='damage'>damage</strong> and <strong>stuns</strong>, but costs <strong class='color-h' data-help='health'>health</strong><br>missing costs nothing`
        },
        maxCount: 1,
        count: 0,
        frequency: 1,
        frequencyDefault: 1,
        isSkin: true,
        allowed(isReplacingSkin = false) { // the optimization tech swaps skins, and asks with true
            return (isReplacingSkin || !m.isAltSkin)
        },
        requires: "not skin",
        warmUp() { // the game draws every skin once while loading so it doesn't stutter later
            const immuneCycle = m.immuneCycle
            const walkCycle = m.walk_cycle
            m.immuneCycle = 0
            m.draw()
            m.immuneCycle = Infinity
            m.draw()
            m.immuneCycle = immuneCycle
            m.walk_cycle = walkCycle
        },
        effect() {
            m.skin.batteringRam()
        },
        remove() {
            cleanup()
            if (this.count) m.resetSkin()
        }
    })

    let isInstalled = false
    const install = () => {
        if (isInstalled) return true
        // needs player.js (m) and the end of tech.js (which makes tech.defaultOrder), so wait if they haven't loaded yet
        if (typeof tech === "undefined" || !tech.tech || !tech.defaultOrder || typeof m === "undefined" || !m.skin) return false
        isInstalled = true
        m.skin.batteringRam = batteringRam
        m.skin.batteringRam.state = () => ({ charge: charge, dash: dash, cooldownUntil: cooldownUntil, keyDown: keyDown }) // for testing in the console
        if (!tech.tech.some((t) => t.name === "battering ram")) {
            const entry = makeTech()
            tech.tech.push(entry)
            // the game finds techs by name in tech.tech, but it rebuilds that list from tech.defaultOrder at the start of every run,
            // so the tech has to be in both or it vanishes when a run starts
            if (!tech.defaultOrder.includes(entry)) tech.defaultOrder.push(entry)
        }
        if (!m.resetSkin.isRam) { // every way of removing a skin goes through resetSkin, so clean up there
            const original = m.resetSkin
            m.resetSkin = function () {
                cleanup()
                return original.apply(m, arguments)
            }
            m.resetSkin.isRam = true
        }
        return true
    }
    // add it right away if the game is already loaded (so it's there when the menus are built), otherwise as soon as possible
    if (!install()) {
        document.addEventListener("DOMContentLoaded", install)
        window.addEventListener("load", () => {
            if (!install()) console.warn("battering-ram.js: couldn't find tech.tech, tech.defaultOrder or m.skin, the skin was not added. Is this script after tech.js and player.js in index.html?")
        })
    }
})()