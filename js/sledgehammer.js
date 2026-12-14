// SLEDGEHAMMER for n-gon (version 5: blocks are solid, and the hammer can't get stuck)
// Loads AFTER bullet.js and adds a new gun to the end of b.guns.
// Change the numbers in SETTINGS below to change how the hammer feels.

(function () {
    const SETTINGS = {
        HANDLE: 130,            // handle length in pixels
        HANDLE_WIDTH: 5,        // how thick the handle is for bumping into mobs
        HEAD_LEN: 54,           // size of the head (the wide side)
        HEAD_THICK: 28,         // size of the head (the thick side)
        FOLLOW: 0.03,           // how hard the hammer chases your mouse (higher = snappier)
        DAMPING: 0.86,          // swing friction (lower = stiffer, higher = floppier)
        MAX_SPIN: 0.5,          // fastest swing allowed (radians per frame)
        STEP: 0.03,             // the swing is checked in tiny steps this big so it can't skip through thin walls
        ESCAPE_STEP: 0.15,      // how fast the hammer works itself out if it ends up inside a wall or block
        MIN_HIT_SPEED: 12,      // the hammer must move this fast to hurt mobs (touching it slowly is harmless)
        MAX_HIT_SPEED: 70,      // speed where damage stops growing
        DAMAGE: 0.16,           // damage per point of hammer speed (lower this if mobs die too easily)
        HIT_COOLDOWN: 20,       // frames before the same mob can be hurt again
        KNOCKBACK: 0.35,        // extra shove on a hard hit
        SHOVE: 1,               // how much of the hammer's speed gets passed to mobs it pushes (1 = full)
        MAX_MOB_SPEED: 35,      // speed limit for mobs the hammer is moving
        BLOCK_SHOVE: 0.8,       // how hard the hammer pushes blocks (heavier blocks move less)
        MAX_BLOCK_SPEED: 40,    // speed limit for blocks the hammer is moving
        CAN_LEVER: true,        // set to false to turn off pushing yourself with the hammer
        LEVER: 0.3,             // how hard you get pushed when the hammer is blocked
        MAX_PLAYER_SPEED: 22    // speed limit so you can't launch into orbit
    }

    const HL = SETTINGS.HEAD_LEN / 2
    const HT = SETTINGS.HEAD_THICK / 2
    const L = SETTINGS.HANDLE

    // spots on the hammer that are not allowed to go inside the map or a block
    // (x = along the handle, y = sideways)
    const POINTS = [
        [L * 0.3, 0], [L * 0.45, 0], [L * 0.6, 0], [L * 0.75, 0], [L * 0.9, 0],
        [L, 0],
        [L - HT, HL], [L - HT, -HL], [L + HT, HL], [L + HT, -HL],
        [L + HT, 0], [L - HT, 0], [L, HL], [L, -HL]
    ]
    // spots on the hammer that shove any block it overlaps while moving
    const BLOCK_POINTS = [
        [L * 0.3, 0], [L * 0.5, 0], [L * 0.7, 0], [L * 0.85, 0],
        [L - HT, 0], [L, 0], [L + HT, 0],
        [L, HL * 0.5], [L, -HL * 0.5], [L, HL], [L, -HL],
        [L + HT, HL], [L + HT, -HL]
    ]

    let angle = 0           // current angle of the hammer
    let spin = 0            // how fast the hammer is rotating
    let lastHead = null     // where the head was last frame
    let lastCycle = -10     // last frame the hammer was active
    let lastMouse = 0       // where the mouse angle was last frame
    let hitWallLast = false // was the hammer pressed against something last frame

    const wrap = (a) => {
        while (a > Math.PI) a -= 2 * Math.PI
        while (a < -Math.PI) a += 2 * Math.PI
        return a
    }

    // blocks the hammer should ignore (the one you're carrying, sensors)
    const ignoredBody = (blk) => blk === m.holdingTarget || blk.isSensor

    // checks the hammer's spots at this angle.
    // n = how many are inside the map or a block, blk = the block in the way (only if no wall is involved)
    const probe = (ang) => {
        const c = Math.cos(ang)
        const s = Math.sin(ang)
        const hasBodies = typeof body !== "undefined" && body.length > 0
        let walls = 0
        let blocks = 0
        let blk = null
        for (let i = 0; i < POINTS.length; i++) {
            const pt = {
                x: m.pos.x + POINTS[i][0] * c - POINTS[i][1] * s,
                y: m.pos.y + POINTS[i][0] * s + POINTS[i][1] * c
            }
            if (Matter.Query.point(map, pt).length) {
                walls++
            } else if (hasBodies) {
                const hits = Matter.Query.point(body, pt)
                for (let j = 0; j < hits.length; j++) {
                    if (ignoredBody(hits[j])) continue
                    blocks++
                    if (!blk) blk = hits[j]
                    break
                }
            }
        }
        return { n: walls + blocks, blk: walls === 0 ? blk : null }
    }

    // closest point on the line from (ax,ay) to (bx,by) to the point (px,py)
    const closestOnSegment = (px, py, ax, ay, bx, by) => {
        const abx = bx - ax
        const aby = by - ay
        const len2 = abx * abx + aby * aby
        let t = len2 > 0 ? ((px - ax) * abx + (py - ay) * aby) / len2 : 0
        t = Math.max(0, Math.min(1, t))
        return { x: ax + abx * t, y: ay + aby * t }
    }

    const damageMultiplier = () => {
        let mult = 1
        if (typeof tech !== "undefined" && typeof tech.damageFromTech === "function") mult *= tech.damageFromTech()
        if (typeof m.dmgScale === "number") mult *= m.dmgScale
        return mult
    }

    const heaviness = (blk) => Math.max(1, Math.sqrt(blk.mass / 3)) // heavier blocks are harder to move

    b.guns.push({
        name: "sledgehammer",
        descriptionFunction() {
            return `swing a heavy <strong>sledgehammer</strong> with your mouse<br>hit <strong>mobs</strong> hard, shove <strong>blocks</strong>, or push the hammer into the <strong>map</strong> to move yourself<br><em>no ammo needed</em>`
        },
        ammo: 0,
        ammoPack: 1000,
        defaultAmmoPack: 1000,
        recordedAmmo: 0,
        recordedAmmoPack: 0,
        have: false,
        chooseFireMethod() { },
        fire() { }, // the hammer is always out, so clicking does nothing extra
        do() {
            const S = SETTINGS
            if (this.ammo < 1000) this.ammo = 1000 // melee never runs out

            // reset the swing when you switch to this gun
            if (m.cycle > lastCycle + 1) {
                angle = m.angle
                lastMouse = m.angle
                spin = 0
                lastHead = null
                hitWallLast = false
            }
            lastCycle = m.cycle

            // how far the mouse itself swept this frame (this is what drives your movement, not where the mouse is resting)
            const sweep = wrap(m.angle - lastMouse)
            lastMouse = m.angle

            // the hammer chases the mouse like it's on a spring
            spin += wrap(m.angle - angle) * S.FOLLOW
            spin *= S.DAMPING
            spin = Math.max(-S.MAX_SPIN, Math.min(S.MAX_SPIN, spin))

            // rotate in tiny steps and stop if the hammer would go into the map or a block
            let blocked = probe(angle).n
            const embeddedAtStart = blocked > 0 // you walked or landed into something with the hammer out
            const steps = Math.max(1, Math.ceil(Math.abs(spin) / S.STEP))
            const stepSize = spin / steps
            let achieved = 0
            let hitWall = false
            let blocker = null // the block that stopped the swing (null if it was the map)
            for (let i = 0; i < steps; i++) {
                const next = angle + stepSize
                const st = probe(next)
                if (st.n === 0 || st.n < blocked) { // free, or at least less stuck than before
                    angle = next
                    achieved += stepSize
                    blocked = st.n
                } else {
                    hitWall = true
                    blocker = st.blk
                    break
                }
            }

            // if the hammer is stuck inside something, work it out toward the nearest free angle
            let ghost = false
            if (embeddedAtStart && hitWall && blocked > 0) {
                let free = null
                for (let d = 0.1; d <= Math.PI && free === null; d += 0.1) {
                    if (probe(angle + d).n === 0) free = d
                    else if (probe(angle - d).n === 0) free = -d
                }
                if (free === null) {
                    ghost = true // there's no room for the hammer here at all (tight space), so let it pass through
                    angle += spin
                } else {
                    angle += Math.max(-S.ESCAPE_STEP, Math.min(S.ESCAPE_STEP, free))
                    spin = 0
                }
            }

            // pressed against something: the swing it refused pushes you the other way.
            // Holding the mouse still pushes nothing. Only actual swinging moves you.
            if (hitWall && !ghost) {
                if (!embeddedAtStart) {
                    let drive = hitWallLast ? 0 : spin - achieved // the first frame of a hit gets the swing's full force
                    const want = wrap(m.angle - angle)
                    if (sweep * want > 0) drive += sweep // the mouse keeps moving further into the surface
                    if (S.CAN_LEVER && drive !== 0) {
                        const heavy = blocker ? heaviness(blocker) : 0
                        const share = blocker ? heavy / (1 + heavy) : 1 // light blocks give way, so you get pushed less
                        const k = -S.HANDLE * drive * S.LEVER * share
                        let vx = player.velocity.x + k * -Math.sin(angle)
                        let vy = player.velocity.y + k * Math.cos(angle)
                        const v = Math.sqrt(vx * vx + vy * vy)
                        if (v > S.MAX_PLAYER_SPEED) {
                            vx *= S.MAX_PLAYER_SPEED / v
                            vy *= S.MAX_PLAYER_SPEED / v
                        }
                        Matter.Body.setVelocity(player, { x: vx, y: vy })

                        // and the block you hit gets shoved the way you were swinging
                        if (blocker && !blocker.isStatic) {
                            const kb = S.HANDLE * drive * S.BLOCK_SHOVE / heavy
                            let bx = blocker.velocity.x + kb * -Math.sin(angle)
                            let by = blocker.velocity.y + kb * Math.cos(angle)
                            const bv = Math.sqrt(bx * bx + by * by)
                            if (bv > S.MAX_BLOCK_SPEED) {
                                bx *= S.MAX_BLOCK_SPEED / bv
                                by *= S.MAX_BLOCK_SPEED / bv
                            }
                            if (blocker.isSleeping && Matter.Sleeping) Matter.Sleeping.set(blocker, false)
                            Matter.Body.setVelocity(blocker, { x: bx, y: by })
                        }
                    }
                }
                spin = 0
            }
            hitWallLast = hitWall

            const dir = { x: Math.cos(angle), y: Math.sin(angle) }
            const perp = { x: -dir.y, y: dir.x }
            const head = { x: m.pos.x + S.HANDLE * dir.x, y: m.pos.y + S.HANDLE * dir.y }

            // how far the head moved since last frame
            let hv = lastHead ? { x: head.x - lastHead.x, y: head.y - lastHead.y } : { x: 0, y: 0 }
            lastHead = head
            let speed = Math.sqrt(hv.x * hv.x + hv.y * hv.y)
            if (speed > 150) { hv = { x: 0, y: 0 }; speed = 0 } // ignore teleports like new levels

            // MOBS: the hammer is solid. Mobs get pushed out of it and carried along by it.
            // Only a fast swing hurts them, so just touching it is harmless.
            const parts = [
                { ax: m.pos.x, ay: m.pos.y, bx: head.x, by: head.y, r: S.HANDLE_WIDTH, isHandle: true },
                { ax: head.x + perp.x * HL, ay: head.y + perp.y * HL, bx: head.x - perp.x * HL, by: head.y - perp.y * HL, r: HT, isHandle: false }
            ]
            const dmgMult = damageMultiplier()
            for (let i = 0; i < mob.length; i++) {
                const who = mob[i]
                if (!who.alive || who.isStatic) continue

                // find which part of the hammer is overlapping this mob the most
                let best = null
                for (let j = 0; j < parts.length; j++) {
                    const p = parts[j]
                    const c = closestOnSegment(who.position.x, who.position.y, p.ax, p.ay, p.bx, p.by)
                    const dx = who.position.x - c.x
                    const dy = who.position.y - c.y
                    const d = Math.sqrt(dx * dx + dy * dy)
                    const reach = who.radius + p.r
                    if (d < reach && (!best || reach - d > best.overlap)) {
                        best = { overlap: reach - d, d: d, dx: dx, dy: dy, cx: c.x, cy: c.y, isHandle: p.isHandle }
                    }
                }
                if (!best) continue

                // direction to shove the mob (straight away from the hammer)
                let nx = perp.x
                let ny = perp.y
                if (best.d > 0.001) { nx = best.dx / best.d; ny = best.dy / best.d }

                // the handle moves slower near your body than the head does
                const f = best.isHandle ? Math.min(1, Math.sqrt((best.cx - m.pos.x) ** 2 + (best.cy - m.pos.y) ** 2) / S.HANDLE) : 1
                const pvx = hv.x * f
                const pvy = hv.y * f

                // solid contact: move the mob out of the hammer, and only give it the speed
                // the hammer is actually moving into it (a still hammer just blocks it)
                Matter.Body.setPosition(who, {
                    x: who.position.x + nx * best.overlap * 0.6,
                    y: who.position.y + ny * best.overlap * 0.6
                })
                let vx = who.velocity.x
                let vy = who.velocity.y
                const need = (pvx * nx + pvy * ny) - (vx * nx + vy * ny) // how much faster the hammer moves along the push direction
                if (need > 0) {
                    vx += nx * need * S.SHOVE
                    vy += ny * need * S.SHOVE
                }

                // a fast swing hurts and shoves hard
                const hitSpeed = speed * f
                if (hitSpeed > S.MIN_HIT_SPEED && typeof who.damage === "function" && (who.hammerNext || 0) <= m.cycle) {
                    who.hammerNext = m.cycle + S.HIT_COOLDOWN
                    if (typeof who.foundPlayer === "function") who.foundPlayer()
                    who.damage(S.DAMAGE * Math.min(hitSpeed, S.MAX_HIT_SPEED) * dmgMult)
                    const kick = S.KNOCKBACK * Math.min(hitSpeed, S.MAX_HIT_SPEED)
                    vx += (hv.x / speed) * kick
                    vy += (hv.y / speed) * kick
                }

                const v = Math.sqrt(vx * vx + vy * vy)
                if (v > S.MAX_MOB_SPEED) {
                    vx *= S.MAX_MOB_SPEED / v
                    vy *= S.MAX_MOB_SPEED / v
                }
                Matter.Body.setVelocity(who, { x: vx, y: vy })
            }

            // BLOCKS the hammer is overlapping anyway (it was carried into them) get shoved by its movement
            if (typeof body !== "undefined" && body.length && speed > 0.5) {
                const c = dir.x
                const s = dir.y
                const shoved = new Set()
                for (let i = 0; i < BLOCK_POINTS.length; i++) {
                    const rx = BLOCK_POINTS[i][0]
                    const ry = BLOCK_POINTS[i][1]
                    const pt = { x: m.pos.x + rx * c - ry * s, y: m.pos.y + rx * s + ry * c }
                    const hits = Matter.Query.point(body, pt)
                    for (let j = 0; j < hits.length; j++) {
                        const blk = hits[j]
                        if (shoved.has(blk) || blk.isStatic || ignoredBody(blk)) continue
                        shoved.add(blk)
                        const f = Math.min(1, Math.sqrt(rx * rx + ry * ry) / S.HANDLE)
                        const pvx = hv.x * f
                        const pvy = hv.y * f
                        let nx = blk.position.x - pt.x
                        let ny = blk.position.y - pt.y
                        const d = Math.sqrt(nx * nx + ny * ny)
                        if (d > 0.001) { nx /= d; ny /= d } else { nx = perp.x; ny = perp.y }
                        const need = (pvx * nx + pvy * ny) - (blk.velocity.x * nx + blk.velocity.y * ny)
                        if (need > 0) {
                            const heavy = heaviness(blk)
                            let vx = blk.velocity.x + nx * need * S.BLOCK_SHOVE / heavy
                            let vy = blk.velocity.y + ny * need * S.BLOCK_SHOVE / heavy
                            const v = Math.sqrt(vx * vx + vy * vy)
                            if (v > S.MAX_BLOCK_SPEED) {
                                vx *= S.MAX_BLOCK_SPEED / v
                                vy *= S.MAX_BLOCK_SPEED / v
                            }
                            if (blk.isSleeping && Matter.Sleeping) Matter.Sleeping.set(blk, false)
                            Matter.Body.setVelocity(blk, { x: vx, y: vy })
                        }
                    }
                }
            }

            // draw the hammer (lighter head while it's pressed against something)
            const touching = hitWall || blocked > 0 || ghost
            ctx.save()
            ctx.translate(m.pos.x, m.pos.y)
            ctx.rotate(angle)
            ctx.lineCap = "round"
            ctx.strokeStyle = "#6b4f2e"
            ctx.lineWidth = 7
            ctx.beginPath()
            ctx.moveTo(10, 0)
            ctx.lineTo(S.HANDLE, 0)
            ctx.stroke()
            ctx.fillStyle = touching ? "#8a8f98" : "#4b5058"
            ctx.strokeStyle = "#1d1f22"
            ctx.lineWidth = 3
            ctx.fillRect(S.HANDLE - HT, -HL, S.HEAD_THICK, S.HEAD_LEN)
            ctx.strokeRect(S.HANDLE - HT, -HL, S.HEAD_THICK, S.HEAD_LEN)
            ctx.restore()
        }
    })
})()
