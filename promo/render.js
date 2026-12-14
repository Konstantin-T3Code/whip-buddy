// Renders the promo reel to PNG frames: electron promo/render.js <outdir> [fromFrame] [toFrame]
const { app, BrowserWindow } = require("electron")
const fs = require("fs"), path = require("path")
app.disableHardwareAcceleration()
const out = process.argv[process.argv.length - 1]
app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: 1080, height: 1920, show: false, webPreferences: { backgroundThrottling: false } })
  await w.loadFile(path.join(__dirname, "promo.html"))
  const total = await w.webContents.executeJavaScript("Math.round(window.DURATION * window.FPS)")
  fs.mkdirSync(out, { recursive: true })
  for (let i = 0; i < total; i++) {
    const url = await w.webContents.executeJavaScript("window.renderFrame(" + i + ")")
    fs.writeFileSync(path.join(out, String(i).padStart(5, "0") + ".png"), Buffer.from(url.split(",")[1], "base64"))
  }
  const cracks = await w.webContents.executeJavaScript("JSON.stringify(window.cracks)")
  fs.writeFileSync(path.join(out, "cracks.json"), cracks)
  console.log("frames", total, "cracks", cracks)
  app.exit(0)
})
