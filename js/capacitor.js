// CAPACITOR field for n-gon
// A new field (the right-click ability). It soaks up part of the damage you take and stores it as charge.
// Hold right-click to aim, release to call down a lightning strike at your cursor.
// Loads from index.html like sledgehammer.js. Add it to the end of the field list when the page finishes loading.
// Change the numbers in SETTINGS below to change how it feels.

(function () {
    const SETTINGS = {
        ABSORB: 0.5,              // share of every hit you take that gets stored as charge instead (0.5 = half)
        MAX_CHARGE: 1.0,          // how much charge you can hold (1.0 is about one full health bar of damage)
        PASSIVE_CHARGE: 0.0003,   // charge gained every frame for free, so it isn't useless early (0.0003 is about 1 full charge per minute)
        MIN_CHARGE: 0.05,         // you need at least this much to strike
        DAMAGE_PER_CHARGE: 14,    // strike damage per point of charge (lower this if strikes are too strong)
        STRIKE_RADIUS: 130,       // how wide the lightning hits around the cursor
        MAX_RANGE: 1100,          // how far from you the strike can land
        NEEDS_LINE_OF_SIGHT: true, // the strike can't land behind walls you can't see past
        CHAIN_COUNT: 2,           // how many other mobs each struck mob arcs to
        CHAIN_RANGE: 260,         // how far lightning can jump between mobs
        CHAIN_DAMAGE: 0.55,       // each jump keeps this share of the damage
        MAX_CHAINED: 8,           // most mobs one strike can chain to
        STUN_FRAMES: 90,          // stun on a full-charge strike (scales with charge, 60 frames is 1 second)
        COOLDOWN: 30,             // frames after a strike before you can grab a block
        GRAB_RANGE: 155,          // how far in front you can still pick up blocks and power ups
        GRAB_ARC: 0.33            // how wide that grab area is
    }

    let charge = 0       // stored charge
    let wasAiming = false // was the right button held last frame
    let flash = 0        // frames the charge bar glows after absorbing a hit

    // same damage helper as the sledgehammer, so techs that boost damage also boost lightning
    const damageMultiplier = () => {
        let mult = 1
        if (typeof tech !== "undefined" && typeof tech.damageFromTech === "function") mult *= tech.damageFromTech()
        if (typeof m.dmgScale === "number") mult *= m.dmgScale
        return mult
    }

    // a jagged line from a to b (midpoint displacement)
    const jag = (a, b, disp) => {
        let pts = [a, b]
        let d = disp
        for (let pass = 0; pass < 6; pass++) {
            const next = [pts[0]]
            for (let i = 0; i < pts.length - 1; i++) {
                const p = pts[i]
                const q = pts[i + 1]
                const dx = q.x - p.x
                const dy = q.y - p.y
                const len = Math.sqrt(dx * dx + dy * dy) || 1
                const off = (Math.random() - 0.5) * d
                next.push({ x: (p.x + q.x) / 2 - dy / len * off, y: (p.y + q.y) / 2 + dx / len * off }, q)
            }
            pts = next
            d *= 0.55
        }
        return pts
    }

    // where the strike will land: at your cursor, no farther than MAX_RANGE, and stopped by walls
    const aimTarget = () => {
        const S = SETTINGS
        let mx = m.pos.x + 600 * Math.cos(m.angle)
        let my = m.pos.y + 600 * Math.sin(m.angle)
        if (typeof simulation !== "undefined" && simulation.mouseInGame) {
            mx = simulation.mouseInGame.x
            my = simulation.mouseInGame.y
        }
        let dx = mx - m.pos.x
        let dy = my - m.pos.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 1
        if (dist > S.MAX_RANGE) {
            dx *= S.MAX_RANGE / dist
            dy *= S.MAX_RANGE / dist
        }
        let target = { x: m.pos.x + dx, y: m.pos.y + dy }
        if (S.NEEDS_LINE_OF_SIGHT && typeof vertexCollision === "function") {
            const best = vertexCollision(m.pos, target, [map])
            if (best && best.who) {
                const len = Math.sqrt(dx * dx + dy * dy) || 1
                target = { x: best.x - 6 * dx / len, y: best.y - 6 * dy / len } // stop just in front of the wall
            }
        }
        return target
    }

    // can lightning get from point a to point b without going through the map
    const visible = (a, b) => {
        if (!SETTINGS.NEEDS_LINE_OF_SIGHT || typeof vertexCollision !== "function") return true
        const best = vertexCollision(a, b, [map])
        return !(best && best.who)
    }

    const hurt = (who, dmg, stun) => {
        if (!who.alive || typeof who.damage !== "function") return
        if (typeof who.foundPlayer === "function") who.foundPlayer()
        who.damage(dmg)
        if (who.alive && stun > 0 && typeof mobs !== "undefined" && typeof mobs.statusStun === "function") mobs.statusStun(who, stun)
    }

    // the lightning you see: a bolt from the sky, a few branches, and arcs between chained mobs
    const addBolt = (target, chains, power) => {
        const S = SETTINGS
        const top = { x: target.x + (Math.random() - 0.5) * 160, y: target.y - 1400 }
        const main = jag(top, target, 70)
        const branches = []
        const count = 3 + Math.floor(power * 4)
        for (let i = 0; i < count; i++) {
            const p = main[Math.floor(main.length * (0.3 + 0.65 * Math.random()))]
            const angle = Math.PI / 2 + (Math.random() - 0.5) * 2.2
            const len = 90 + 160 * Math.random()
            branches.push(jag(p, { x: p.x + len * Math.cos(angle), y: p.y + len * Math.sin(angle) }, 30))
        }
        const arcs = chains.map((c) => jag(c[0], c[1], 24))
        const LIFE = 14
        let life = LIFE
        const trace = (path) => {
            ctx.beginPath()
            ctx.moveTo(path[0].x, path[0].y)
            for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y)
            ctx.stroke()
        }
        simulation.ephemera.push({
            name: "capacitor bolt",
            do() {
                life--
                if (life <= 0) {
                    simulation.removeEphemera(this)
                    return
                }
                const t = life / LIFE
                ctx.save()
                ctx.fillStyle = `rgba(255,255,225,${0.35 * t * t})` // screen flash
                ctx.fillRect(target.x - 3000, target.y - 3000, 6000, 6000)
                ctx.lineCap = "round"
                ctx.lineJoin = "round"
                ctx.strokeStyle = `rgba(255,215,60,${0.35 * t})` // glow
                ctx.lineWidth = 14
                trace(main)
                for (const p of branches) trace(p)
                for (const p of arcs) trace(p)
                ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.5 * t})` // core
                ctx.lineWidth = 3 + 3 * power
                trace(main)
                ctx.lineWidth = 2
                for (const p of branches) trace(p)
                for (const p of arcs) trace(p)
                ctx.beginPath() // impact ring
                ctx.arc(target.x, target.y, S.STRIKE_RADIUS * (1.15 - 0.6 * t), 0, 2 * Math.PI)
                ctx.strokeStyle = `rgba(255,230,90,${0.8 * t})`
                ctx.lineWidth = 4
                ctx.stroke()
                ctx.restore()
            }
        })
    }

    // spend all the charge on a strike at the cursor
    const strike = () => {
        const S = SETTINGS
        if (charge < S.MIN_CHARGE) return
        const target = aimTarget()
        const power = charge / S.MAX_CHARGE
        const base = S.DAMAGE_PER_CHARGE * charge * damageMultiplier()
        const stun = Math.round(S.STUN_FRAMES * power)
        charge = 0
        m.fieldCDcycle = m.cycle + S.COOLDOWN

        const depth = new Map() // mobs already hit, and how many jumps from the strike they were
        const chains = []       // [from, to] positions for drawing arcs
        const queue = []
        for (let i = 0; i < mob.length; i++) {
            const who = mob[i]
            if (!who.alive) continue
            const dx = who.position.x - target.x
            const dy = who.position.y - target.y
            const dist = Math.sqrt(dx * dx + dy * dy)
            if (dist < S.STRIKE_RADIUS + who.radius && visible(target, who.position)) {
                const falloff = 1 - 0.5 * Math.min(1, dist / (S.STRIKE_RADIUS + who.radius))
                hurt(who, base * falloff, stun)
                depth.set(who, 0)
                queue.push(who)
            }
        }
        let chained = 0
        while (queue.length && chained < S.MAX_CHAINED) {
            const from = queue.shift()
            const near = []
            for (let i = 0; i < mob.length; i++) {
                const who = mob[i]
                if (!who.alive || depth.has(who)) continue
                const dx = who.position.x - from.position.x
                const dy = who.position.y - from.position.y
                const dist = Math.sqrt(dx * dx + dy * dy)
                if (dist < S.CHAIN_RANGE + who.radius && visible(from.position, who.position)) near.push({ who: who, dist: dist })
            }
            near.sort((a, b) => a.dist - b.dist)
            for (let k = 0; k < near.length && k < S.CHAIN_COUNT && chained < S.MAX_CHAINED; k++) {
                const who = near[k].who
                const d = depth.get(from) + 1
                hurt(who, base * Math.pow(S.CHAIN_DAMAGE, d), Math.round(stun * 0.5))
                depth.set(who, d)
                chains.push([{ x: from.position.x, y: from.position.y }, { x: who.position.x, y: who.position.y }])
                queue.push(who)
                chained++
            }
        }
        addBolt(target, chains, power)
    }

    // what you see while the right button is held
    const drawAim = () => {
        const S = SETTINGS
        const target = aimTarget()
        const ready = charge >= S.MIN_CHARGE
        const f = Math.min(1, charge / S.MAX_CHARGE)
        ctx.save()
        ctx.beginPath() // the area in front of you where blocks and power ups can be grabbed
        ctx.moveTo(m.pos.x, m.pos.y)
        ctx.arc(m.pos.x, m.pos.y, m.fieldRange, m.angle - Math.PI * m.fieldArc, m.angle + Math.PI * m.fieldArc)
        ctx.closePath()
        ctx.fillStyle = "rgba(255,230,80,0.05)"
        ctx.fill()
        ctx.setLineDash([6, 10]) // line out to where the strike will land
        ctx.beginPath()
        ctx.moveTo(m.pos.x, m.pos.y)
        ctx.lineTo(target.x, target.y)
        ctx.strokeStyle = ready ? `rgba(255,230,80,${0.25 + 0.2 * Math.random()})` : "rgba(160,160,160,0.25)"
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.setLineDash([])
        ctx.beginPath() // where it will hit, grey if you don't have enough charge
        ctx.arc(target.x, target.y, S.STRIKE_RADIUS, 0, 2 * Math.PI)
        ctx.fillStyle = ready ? `rgba(255,230,80,${0.04 + 0.12 * f})` : "rgba(160,160,160,0.04)"
        ctx.fill()
        ctx.strokeStyle = ready ? `rgba(255,230,80,${0.4 + 0.4 * Math.random()})` : "rgba(160,160,160,0.4)"
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.restore()
    }

    // small charge bar under the player
    const drawChargeBar = () => {
        const S = SETTINGS
        const w = 50
        const h = 6
        const x = m.pos.x - w / 2
        const y = m.pos.y + 48
        if (flash > 0) flash--
        ctx.fillStyle = "rgba(0,0,0,0.35)"
        ctx.fillRect(x, y, w, h)
        ctx.fillStyle = charge >= S.MIN_CHARGE ? (flash > 0 ? "#fff" : "#fd2") : "#997"
        ctx.fillRect(x, y, w * Math.min(1, charge / S.MAX_CHARGE), h)
    }

    const FIELD = {
        name: "capacitor",
        descriptionFunction() {
            return `<strong>absorb</strong> <strong>${Math.round(100 * SETTINGS.ABSORB)}%</strong> of damage you take as <strong style='color:#fd2;'>charge</strong><br>hold <strong>right mouse</strong> to aim, release to call down a <strong>lightning strike</strong><br>damage and <strong>stun</strong> grow with stored charge, arcs between nearby mobs`
        },
        getCharge() { return charge },       // for testing in the console
        setCharge(v) { charge = Math.max(0, Math.min(SETTINGS.MAX_CHARGE, v)) }, // for testing in the console
        effect: () => {
            const S = SETTINGS
            charge = 0
            wasAiming = false
            flash = 0

            // catch damage on its way in. Only works while this field is the one you have.
            if (!(m.damage && m.damage.isCapacitor)) {
                const original = m.damage
                const wrapped = function (amount) {
                    if (m.fieldMode !== m.fieldUpgrades.indexOf(FIELD)) { // you switched fields, so put the normal damage back
                        m.damage = original
                        return original.call(m, amount)
                    }
                    const immune = typeof m.immuneCycle === "number" && m.immuneCycle >= m.cycle
                    if (typeof amount === "number" && amount > 0 && !immune) {
                        const stored = Math.min(amount * S.ABSORB, S.MAX_CHARGE - charge) // a full capacitor can't soak up any more
                        if (stored > 0) {
                            charge += stored
                            amount -= stored
                            flash = 8
                        }
                    }
                    return original.call(m, amount)
                }
                wrapped.isCapacitor = true
                m.damage = wrapped
            }

            m.fieldMeterColor = "#fd2"
            m.fieldShieldingScale = 0
            m.fieldBlockCD = 3
            m.grabPowerUpRange2 = 10000000
            m.fieldPosition = { x: m.pos.x, y: m.pos.y }
            m.fieldAngle = m.angle

            m.hold = function () {
                charge = Math.min(S.MAX_CHARGE, charge + S.PASSIVE_CHARGE)
                m.fieldRange = S.GRAB_RANGE
                m.fieldArc = S.GRAB_ARC
                m.calculateFieldThreshold()
                if (m.isHolding) { // carrying a block works like the other fields
                    wasAiming = false
                    m.drawHold(m.holdingTarget)
                    m.holding()
                    m.throwBlock()
                } else if (input.field) { // right button held: aim
                    wasAiming = true
                    m.grabPowerUp()
                    m.lookForBlock()
                    m.fieldPosition = { x: m.pos.x, y: m.pos.y }
                    m.fieldAngle = m.angle
                    drawAim()
                } else if (m.holdingTarget && m.fieldCDcycle < m.cycle) { // released with a block in reach: pick it up instead of striking
                    wasAiming = false
                    m.pickUp()
                } else {
                    m.holdingTarget = null
                    if (wasAiming) { // released with nothing to grab: strike
                        wasAiming = false
                        strike()
                    }
                }
                drawChargeBar()
                m.drawRegenEnergy("rgba(0,0,0,0.2)")
            }
        }
    }

    // add the field to the game once everything has loaded
    const install = () => {
        if (typeof m === "undefined" || !m.fieldUpgrades) return false
        if (m.fieldUpgrades.indexOf(FIELD) === -1) m.fieldUpgrades.push(FIELD)
        return true
    }
    // add it right away if the game is already loaded (so it's there when the menus are built), otherwise as soon as possible
    if (!install()) {
        document.addEventListener("DOMContentLoaded", install)
        window.addEventListener("load", () => {
            if (!install()) console.warn("capacitor.js: couldn't find m.fieldUpgrades, the field was not added. Is this script after player.js in index.html?")
        })
    }
})()