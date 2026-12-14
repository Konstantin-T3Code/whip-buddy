// Speech bubble: shows a line for 2.4 s, keeps the text while fading out.
/* global buddy */
(function () {
  var b = document.getElementById("b")
  var timer = null
  buddy.onBubble(function (msg) {
    if (msg.align) document.body.className = msg.align === "right" ? "right" : ""
    if (msg.text === undefined) return
    b.textContent = msg.text
    b.className = "on"
    clearTimeout(timer)
    timer = setTimeout(function () { b.className = "" }, 2400)
  })
})()
