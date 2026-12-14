// Whip physics — taken from VibeWhip/badclaude (overlay.html, MIT), see NOTICE.md.
// Rewritten as one object per whip instead of globals.
(function (g) {
  var P = {
    segments: 28,
    segmentLength: 22,
    taper: 0.6,
    gravity: 1.2,
    dropGravity: 0.95,
    damping: 0.96,
    constraintIters: 20,
    maxStretchRatio: 1.2,
    baseTargetAngle: -1.12,
    handleAimByMouseX: 0.4,
    handleAimByMouseY: 0.2,
    handleAimClamp: 2.0,
    handleSpring: 0.7,
    handleAngularDamping: 0.078,
    basePoseSegments: 2,
    basePoseStiffStart: 0.9,
    basePoseStiffEnd: 0.8,
    handleMaxBendDeg: 16,
    tipMaxBendDeg: 130,
    bendRigidityStart: 0.8,
    bendRigidityEnd: 0.12,
    wallBounce: 0.42,
    wallFriction: 0.86,
    crackSpeed: 260,
    crackCooldownMs: 200,
    firstCrackGraceMs: 300,
    lineWidthHandle: 7,
    lineWidthTip: 5,
    outlineWidth: 3,
    handleExtraWidth: 5,
    handleThickSegments: 2,
    arcWidth: 230,
    arcHeight: 165
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)) }
  function lerp(a, b, t) { return a + (b - a) * t }
  function wrapPi(a) {
    while (a > Math.PI) a -= Math.PI * 2
    while (a < -Math.PI) a += Math.PI * 2
    return a
  }
  function segLen(i) {
    var t = i / (P.segments - 1)
    return P.segmentLength * (1 - t * (1 - P.taper))
  }

  // New whip, handle at the mouse (mx, my). W/H = window size.
  function create(mx, my, W, H) {
    var pts = []
    for (var i = 0; i < P.segments; i++) {
      var t = i / (P.segments - 1)
      var x = mx + t * P.arcWidth
      var y = my - Math.sin(t * Math.PI * 0.75) * P.arcHeight
      pts.push({ x: x, y: y, px: x, py: y })
    }
    return {
      pts: pts, W: W, H: H,
      mouseX: mx, mouseY: my, prevMouseX: mx, prevMouseY: my,
      dropping: false, dropStart: 0,
      spawnTime: Date.now(), lastCrack: 0,
      handleAngle: P.baseTargetAngle, handleAngVel: 0,
      done: false
    }
  }

  function drop(w) {
    if (!w.dropping) { w.dropping = true; w.dropStart = Date.now() }
  }

  function tip(w) { return w.pts[w.pts.length - 1] }

  function updateHandleAim(w) {
    if (w.dropping) return
    var delta = clamp((w.mouseX - w.prevMouseX) * P.handleAimByMouseX + (w.mouseY - w.prevMouseY) * P.handleAimByMouseY,
                      -P.handleAimClamp, P.handleAimClamp)
    var err = wrapPi(P.baseTargetAngle + delta - w.handleAngle)
    w.handleAngVel += err * P.handleSpring
    w.handleAngVel *= P.handleAngularDamping
    w.handleAngle = wrapPi(w.handleAngle + w.handleAngVel)
  }

  function applyBasePose(w) {
    if (w.dropping) return
    var whip = w.pts
    var dx = Math.cos(w.handleAngle), dy = Math.sin(w.handleAngle)
    var guided = Math.min(P.basePoseSegments, whip.length - 1)
    for (var i = 1; i <= guided; i++) {
      var t = (i - 1) / Math.max(guided - 1, 1)
      var stiff = lerp(P.basePoseStiffStart, P.basePoseStiffEnd, t)
      var prev = whip[i - 1], p = whip[i], L = segLen(i - 1)
      p.x = lerp(p.x, prev.x + dx * L, stiff)
      p.y = lerp(p.y, prev.y + dy * L, stiff)
    }
  }

  function applyBendLimits(w) {
    var whip = w.pts
    for (var i = 1; i < whip.length - 1; i++) {
      var a = whip[i - 1], b = whip[i], c = whip[i + 1]
      var v1x = a.x - b.x, v1y = a.y - b.y, v2x = c.x - b.x, v2y = c.y - b.y
      var l1 = Math.hypot(v1x, v1y) || 0.0001, l2 = Math.hypot(v2x, v2y) || 0.0001
      var n1x = v1x / l1, n1y = v1y / l1, n2x = v2x / l2, n2y = v2y / l2
      var angle = Math.acos(clamp(n1x * n2x + n1y * n2y, -1, 1))
      var t = i / (whip.length - 2)
      var maxBend = lerp(P.handleMaxBendDeg, P.tipMaxBendDeg, t) * Math.PI / 180
      if (Math.PI - angle <= maxBend) continue
      var sign = (n1x * n2y - n1y * n2x) >= 0 ? 1 : -1
      var targetA = Math.atan2(n1y, n1x) + sign * (Math.PI - maxBend)
      var rigidity = lerp(P.bendRigidityStart, P.bendRigidityEnd, t)
      c.x = lerp(c.x, b.x + Math.cos(targetA) * l2, rigidity)
      c.y = lerp(c.y, b.y + Math.sin(targetA) * l2, rigidity)
    }
  }

  function capSegmentStretch(w) {
    var whip = w.pts
    for (var i = 0; i < whip.length - 1; i++) {
      var a = whip[i], b = whip[i + 1]
      var dx = b.x - a.x, dy = b.y - a.y
      var dist = Math.hypot(dx, dy) || 0.0001
      var maxLen = segLen(i) * P.maxStretchRatio
      if (dist <= maxLen) continue
      var k = maxLen / dist
      b.x = a.x + dx * k
      b.y = a.y + dy * k
    }
  }

  function applyWallCollisions(w) {
    if (w.dropping) return
    var whip = w.pts
    for (var i = 1; i < whip.length; i++) {
      var p = whip[i]
      var vx = p.x - p.px, vy = p.y - p.py, hit = false
      if (p.x < 0) { p.x = 0; if (vx < 0) vx = -vx * P.wallBounce; vy *= P.wallFriction; hit = true }
      else if (p.x > w.W) { p.x = w.W; if (vx > 0) vx = -vx * P.wallBounce; vy *= P.wallFriction; hit = true }
      if (p.y < 0) { p.y = 0; if (vy < 0) vy = -vy * P.wallBounce; vx *= P.wallFriction; hit = true }
      else if (p.y > w.H) { p.y = w.H; if (vy > 0) vy = -vy * P.wallBounce; vx *= P.wallFriction; hit = true }
      if (hit) { p.px = p.x - vx; p.py = p.y - vy }
    }
  }

  // One physics step (~60 per second). Returns true when the whip cracked.
  function step(w) {
    var whip = w.pts
    var g = w.dropping ? P.dropGravity : P.gravity
    updateHandleAim(w)
    for (var i = w.dropping ? 0 : 1; i < whip.length; i++) {
      var p = whip[i]
      var vx = (p.x - p.px) * P.damping, vy = (p.y - p.py) * P.damping
      p.px = p.x; p.py = p.y
      p.x += vx; p.y += vy + g
    }
    if (!w.dropping) {
      whip[0].x = w.mouseX; whip[0].y = w.mouseY
      whip[0].px = w.mouseX; whip[0].py = w.mouseY
    }
    capSegmentStretch(w)
    applyWallCollisions(w)
    applyBasePose(w)
    for (var it = 0; it < P.constraintIters; it++) {
      for (var j = 0; j < whip.length - 1; j++) {
        var a = whip[j], b = whip[j + 1]
        var dx = b.x - a.x, dy = b.y - a.y
        var dist = Math.sqrt(dx * dx + dy * dy) || 0.0001
        var diff = (dist - segLen(j)) / dist * 0.5
        var ox = dx * diff, oy = dy * diff
        if (j === 0 && !w.dropping) { b.x -= ox * 2; b.y -= oy * 2 }
        else { a.x += ox; a.y += oy; b.x -= ox; b.y -= oy }
      }
      applyBendLimits(w)
      if (!w.dropping) applyBasePose(w)
      capSegmentStretch(w)
      applyWallCollisions(w)
    }

    var cracked = false
    var t = whip[whip.length - 1]
    var tipVel = Math.hypot(t.x - t.px, t.y - t.py)
    if (!w.dropping && tipVel > P.crackSpeed) {
      var now = Date.now()
      if (now - w.spawnTime >= P.firstCrackGraceMs && now - w.lastCrack > P.crackCooldownMs) {
        w.lastCrack = now
        cracked = true
      }
    }
    if (w.dropping && (Date.now() - w.dropStart > 3000 || whip.every(function(q) { return q.y > w.H + 60 }))) w.done = true
    w.prevMouseX = w.mouseX
    w.prevMouseY = w.mouseY
    return cracked
  }

  function bez(pts, i) {
    function cp(k) {
      var n = pts.length
      if (k < 0) return { x: 2 * pts[0].x - pts[1].x, y: 2 * pts[0].y - pts[1].y }
      if (k >= n) return { x: 2 * pts[n - 1].x - pts[n - 2].x, y: 2 * pts[n - 1].y - pts[n - 2].y }
      return pts[k]
    }
    var p0 = cp(i - 1), p1 = pts[i], p2 = pts[i + 1], p3 = cp(i + 2)
    return { cp1x: p1.x + (p2.x - p0.x) / 6, cp1y: p1.y + (p2.y - p0.y) / 6,
             cp2x: p2.x - (p3.x - p1.x) / 6, cp2y: p2.y - (p3.y - p1.y) / 6, x2: p2.x, y2: p2.y }
  }

  function draw(w, ctx) {
    var whip = w.pts
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    // white outline
    ctx.strokeStyle = "#ffffff"
    ctx.beginPath()
    ctx.moveTo(whip[0].x, whip[0].y)
    for (var i = 0; i < whip.length - 1; i++) {
      var s = bez(whip, i)
      ctx.bezierCurveTo(s.cp1x, s.cp1y, s.cp2x, s.cp2y, s.x2, s.y2)
    }
    ctx.lineWidth = P.lineWidthTip + P.outlineWidth * 2
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(whip[0].x, whip[0].y)
    for (var k = 0; k < P.handleThickSegments; k++) {
      var h = bez(whip, k)
      ctx.bezierCurveTo(h.cp1x, h.cp1y, h.cp2x, h.cp2y, h.x2, h.y2)
    }
    ctx.lineWidth = P.lineWidthHandle + P.handleExtraWidth + P.outlineWidth * 2
    ctx.stroke()
    // dark whip
    ctx.strokeStyle = "#111111"
    for (var j = 0; j < whip.length - 1; j++) {
      var t = j / Math.max(1, whip.length - 2)
      var extra = j < P.handleThickSegments ? P.handleExtraWidth : 0
      ctx.lineWidth = lerp(P.lineWidthHandle, P.lineWidthTip, t) + extra
      var b = bez(whip, j)
      ctx.beginPath()
      ctx.moveTo(whip[j].x, whip[j].y)
      ctx.bezierCurveTo(b.cp1x, b.cp1y, b.cp2x, b.cp2y, b.x2, b.y2)
      ctx.stroke()
    }
  }

  g.Whip = { P: P, create: create, drop: drop, tip: tip, step: step, draw: draw }
})(window)
