// Draws the app and tray icons as PNG files (no image tools needed).
// Run: node scripts/make-icons.js
const fs = require("fs")
const path = require("path")
const zlib = require("zlib")

const BODY = [0xd9, 0x77, 0x57, 255], EYE = [0x1a, 0x1a, 0x1a, 255], BG = [0x24, 0x1d, 0x19, 255]

// 12 x 7 pixel grid of the buddy
function sprite() {
  const g = []
  for (let r = 0; r < 7; r++) g.push(new Array(12).fill(null))
  for (let c = 1; c <= 10; c++) for (let r = 0; r <= 4; r++) g[r][c] = BODY
  g[2][0] = g[3][0] = g[2][11] = g[3][11] = BODY
  for (const c of [2, 4, 7, 9]) g[5][c] = g[6][c] = BODY
  g[1][3] = g[2][3] = g[1][8] = g[2][8] = EYE
  return g
}

function png(w, h, pixel) {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0
    for (let x = 0; x < w; x++) {
      const p = pixel(x, y) || [0, 0, 0, 0]
      p.forEach((v, i) => { raw[y * (w * 4 + 1) + 1 + x * 4 + i] = v })
    }
  }
  const crcTable = []
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0 }
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
    const td = Buffer.concat([Buffer.from(type), data])
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td))
    return Buffer.concat([len, td, c])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))])
}

function icon(size, block, background) {
  const g = sprite()
  const ox = Math.floor((size - 12 * block) / 2), oy = Math.floor((size - 7 * block) / 2)
  const radius = size * 0.22
  return png(size, size, (x, y) => {
    const c = Math.floor((x - ox) / block), r = Math.floor((y - oy) / block)
    if (x >= ox && y >= oy && c < 12 && r < 7 && g[r][c]) return g[r][c]
    if (!background) return null
    // rounded square
    const dx = Math.max(radius - x, x - (size - 1 - radius), 0), dy = Math.max(radius - y, y - (size - 1 - radius), 0)
    return dx * dx + dy * dy <= radius * radius ? BG : null
  })
}

const out = path.join(__dirname, "..", "assets")
fs.writeFileSync(path.join(out, "icon.png"), icon(512, 36, true))
fs.writeFileSync(path.join(out, "tray.png"), icon(64, 5, false))
console.log("icons written to", out)
