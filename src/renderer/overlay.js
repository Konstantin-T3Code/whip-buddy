// Full-screen, transparent window while you hold the whip.
// Mouse moves the handle, a fast swing cracks it, one click drops it.
/* global Whip, buddy */
(function () {
  var canvas = document.getElementById("c")
  var ctx = canvas.getContext("2d")
  var dpr = window.devicePixelRatio || 1
  var whip = null, lastMove = 0, lastNear = 0, origin = { x: 0, y: 0 }

  function resize() {
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr
    canvas.style.width = innerWidth + "px"; canvas.style.height = innerHeight + "px"
    if (whip) { whip.W = innerWidth; whip.H = innerHeight }
  }
  addEventListener("resize", resize)
  resize()

  buddy.onWhipStart(function (m) {
    origin = { x: m.originX, y: m.originY }
    whip = Whip.create(m.x, m.y, innerWidth, innerHeight)
    lastMove = Date.now()
    requestAnimationFrame(tick)
  })

  addEventListener("pointermove", function (e) {
    if (!whip) return
    whip.mouseX = e.clientX; whip.mouseY = e.clientY
    lastMove = Date.now()
  })
  addEventListener("pointerdown", function () { if (whip) Whip.drop(whip) })
  addEventListener("keydown", function (e) { if (whip && e.key === "Escape") Whip.drop(whip) })

  var last = 0, acc = 0
  function tick(t) {
    if (!whip) return
    // fixed 60 steps per second, whatever the screen refresh rate is
    acc += last ? Math.min(100, t - last) : 16.7
    last = t
    while (acc >= 16.7 && whip) {
      acc -= 16.7
      if (Whip.step(whip)) buddy.whipEvent({ type: "crack" })
      if (!whip.dropping && Date.now() - lastMove > 20000) Whip.drop(whip)
      if (whip.done) { whip = null; last = 0; acc = 0; buddy.whipEvent({ type: "ended" }); break }
    }
    if (whip && !whip.dropping && Date.now() - lastNear > 100) {
      lastNear = Date.now()
      buddy.whipEvent({ type: "near", x: whip.mouseX + origin.x, y: whip.mouseY + origin.y })
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    if (whip) { Whip.draw(whip, ctx); requestAnimationFrame(tick) }
  }

  buddy.onWhipDrop(function () { if (whip) Whip.drop(whip) })
})()
