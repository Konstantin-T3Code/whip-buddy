// Finds out which window is in front, on every platform, without native modules.
//   macOS:   a small JavaScript-for-Automation loop (needs Accessibility permission)
//   Windows: a small PowerShell loop calling user32.dll
//   Linux:   Hyprland (hyprctl), Sway (swaymsg) or X11 (xprop + xwininfo)
// Reports { supported, pid, name, title, bounds } with bounds in Electron
// screen coordinates (DIP), or { supported: false } when it cannot tell.
const { execFile, spawn } = require("child_process")
const { screen } = require("electron")

const POLL_MS = 700

function run(cmd, args) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: 2000, maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => resolve(err ? null : String(stdout)))
  })
}

// Map compositor ("logical") coordinates to Electron's coordinates by pairing
// outputs and displays in the same left-to-right order.
function makeMapper(outputs) {
  const displays = screen.getAllDisplays().slice().sort((a, b) => a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y)
  const outs = outputs.slice().sort((a, b) => a.x - b.x || a.y - b.y)
  return (r) => {
    let i = outs.findIndex((o) => r.x + r.w / 2 >= o.x && r.x + r.w / 2 < o.x + o.w && r.y + r.h / 2 >= o.y && r.y + r.h / 2 < o.y + o.h)
    if (i < 0) i = 0
    const o = outs[i], d = displays[Math.min(i, displays.length - 1)]
    if (!o || !d) return r
    const k = d.bounds.width / o.w
    return { x: d.bounds.x + (r.x - o.x) * k, y: d.bounds.y + (r.y - o.y) * k, w: r.w * k, h: r.h * k }
  }
}

// ── Linux: Hyprland ─────────────────────────────────────────────────
function hyprland() {
  let mapper = null, mapperAt = 0
  return async () => {
    if (!mapper || Date.now() - mapperAt > 10000) {
      const mons = JSON.parse((await run("hyprctl", ["monitors", "-j"])) || "[]")
      mapper = makeMapper(mons.map((m) => {
        const rot = m.transform % 2 === 1
        const w = (rot ? m.height : m.width) / m.scale, h = (rot ? m.width : m.height) / m.scale
        return { x: m.x, y: m.y, w, h }
      }))
      mapperAt = Date.now()
    }
    const w = JSON.parse((await run("hyprctl", ["activewindow", "-j"])) || "{}")
    if (!w || !w.address) return { supported: true, pid: 0, name: "", title: "", bounds: null }
    return {
      supported: true,
      pid: w.pid,
      name: String(w.class || w.initialClass || ""),
      title: String(w.title || ""),
      tiled: w.floating === false,
      bounds: mapper({ x: w.at[0], y: w.at[1], w: w.size[0], h: w.size[1] })
    }
  }
}

// ── Linux: Sway ─────────────────────────────────────────────────────
function sway() {
  return async () => {
    const outs = JSON.parse((await run("swaymsg", ["-t", "get_outputs", "-r"])) || "[]")
    const mapper = makeMapper(outs.filter((o) => o.active).map((o) => ({ x: o.rect.x, y: o.rect.y, w: o.rect.width, h: o.rect.height })))
    const tree = JSON.parse((await run("swaymsg", ["-t", "get_tree", "-r"])) || "{}")
    let found = null
    ;(function walk(n) {
      if (!n || found) return
      if (n.focused && (n.type === "con" || n.type === "floating_con")) { found = n; return }
      ;(n.nodes || []).forEach(walk)
      ;(n.floating_nodes || []).forEach(walk)
    })(tree)
    if (!found) return { supported: true, pid: 0, name: "", title: "", bounds: null }
    const name = found.app_id || (found.window_properties && found.window_properties.class) || ""
    return {
      supported: true,
      pid: found.pid || 0,
      name: String(name),
      title: String(found.name || ""),
      tiled: found.type === "con",
      bounds: mapper({ x: found.rect.x, y: found.rect.y, w: found.rect.width, h: found.rect.height })
    }
  }
}

// ── Linux: X11 ──────────────────────────────────────────────────────
function x11() {
  return async () => {
    const root = await run("xprop", ["-root", "_NET_ACTIVE_WINDOW"])
    const m = root && root.match(/window id # (0x[0-9a-f]+)/i)
    if (!m || m[1] === "0x0") return { supported: true, pid: 0, name: "", title: "", bounds: null }
    const id = m[1]
    const props = (await run("xprop", ["-id", id, "_NET_WM_PID", "WM_CLASS", "_NET_WM_NAME"])) || ""
    const info = (await run("xwininfo", ["-id", id])) || ""
    const num = (re) => { const r = info.match(re); return r ? parseInt(r[1], 10) : 0 }
    const pid = parseInt((props.match(/_NET_WM_PID\(CARDINAL\) = (\d+)/) || [])[1] || "0", 10)
    const cls = (props.match(/WM_CLASS\(STRING\) = "([^"]*)", "([^"]*)"/) || [])[2] || ""
    const title = (props.match(/_NET_WM_NAME\(UTF8_STRING\) = "(.*)"/) || [])[1] || ""
    const sf = screen.getPrimaryDisplay().scaleFactor || 1
    return {
      supported: true, pid, name: cls, title,
      bounds: { x: num(/Absolute upper-left X:\s+(-?\d+)/) / sf, y: num(/Absolute upper-left Y:\s+(-?\d+)/) / sf, w: num(/Width:\s+(\d+)/) / sf, h: num(/Height:\s+(\d+)/) / sf }
    }
  }
}

// ── macOS and Windows: one long-running helper printing a JSON line per poll ──
const MAC_SCRIPT = `
ObjC.import('Foundation')
var se = Application('System Events')
var out = $.NSFileHandle.fileHandleWithStandardOutput
function emit(o) { out.writeData($(JSON.stringify(o) + "\\n").dataUsingEncoding($.NSUTF8StringEncoding)) }
while (true) {
  try {
    var p = se.applicationProcesses.whose({ frontmost: true })[0]
    var o = { pid: p.unixId(), name: p.name(), title: "", bounds: null }
    try {
      var w = p.windows[0]
      var pos = w.position(), size = w.size()
      o.bounds = { x: pos[0], y: pos[1], w: size[0], h: size[1] }
      o.title = w.name() || ""
    } catch (e) { o.noAccess = true }
    emit(o)
  } catch (e) { emit({ error: String(e) }) }
  delay(${POLL_MS / 1000})
}
`

const WIN_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text;
public class WB {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out RECT r, int s);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
}
"@
[void][WB]::SetProcessDPIAware()
while ($true) {
  $h = [WB]::GetForegroundWindow()
  $sb = New-Object System.Text.StringBuilder 512
  [void][WB]::GetWindowText($h, $sb, 512)
  $procId = [uint32]0
  [void][WB]::GetWindowThreadProcessId($h, [ref]$procId)
  $r = New-Object WB+RECT
  [void][WB]::DwmGetWindowAttribute($h, 9, [ref]$r, 16)
  $name = ''
  try { $name = (Get-Process -Id $procId).ProcessName } catch {}
  $o = @{ pid = $procId; name = $name; title = $sb.ToString(); phys = @{ x = $r.L; y = $r.T; w = $r.R - $r.L; h = $r.B - $r.T } }
  [Console]::Out.WriteLine(($o | ConvertTo-Json -Compress))
  [Console]::Out.Flush()
  Start-Sleep -Milliseconds ${POLL_MS}
}
`

function helperProcess(cmd, args, onInfo, convert) {
  let child = null, stopped = false, buf = ""
  function start() {
    child = spawn(cmd, args, { stdio: ["ignore", "pipe", "ignore"], windowsHide: true })
    child.stdout.on("data", (d) => {
      buf += d
      let i
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim()
        buf = buf.slice(i + 1)
        if (!line) continue
        try { const o = JSON.parse(line); if (!o.error) onInfo(convert(o)) } catch (e) { /* ignore */ }
      }
    })
    child.on("exit", () => { if (!stopped) setTimeout(start, 3000) })
    child.on("error", () => { /* restarted on exit */ })
  }
  start()
  return () => { stopped = true; if (child) child.kill() }
}

// Starts watching; calls onInfo(info) on every poll. Returns a stop function.
function watchActiveWindow(onInfo) {
  if (process.platform === "darwin") {
    return helperProcess("osascript", ["-l", "JavaScript", "-e", MAC_SCRIPT], onInfo, (o) => ({
      supported: true, pid: o.pid, name: o.name || "", title: o.title || "", bounds: o.bounds, noAccess: !!o.noAccess
    }))
  }
  if (process.platform === "win32") {
    return helperProcess("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", Buffer.from(WIN_SCRIPT, "utf16le").toString("base64")], onInfo, (o) => {
      let bounds = null
      if (o.phys && o.phys.w > 0) {
        const d = screen.screenToDipRect(null, { x: o.phys.x, y: o.phys.y, width: o.phys.w, height: o.phys.h })
        bounds = { x: d.x, y: d.y, w: d.width, h: d.height }
      }
      return { supported: true, pid: o.pid, name: o.name || "", title: o.title || "", bounds }
    })
  }
  let poll = null
  if (process.env.HYPRLAND_INSTANCE_SIGNATURE) poll = hyprland()
  else if (process.env.SWAYSOCK) poll = sway()
  else if (process.env.XDG_SESSION_TYPE !== "wayland" || process.env.WHIP_BUDDY_FORCE_X11) poll = x11()
  if (!poll) {
    // GNOME, KDE & co. on Wayland do not tell other apps which window is active
    onInfo({ supported: false })
    return () => {}
  }
  let stopped = false, busy = false
  const timer = setInterval(async () => {
    if (busy || stopped) return
    busy = true
    try { onInfo(await poll()) } catch (e) { /* tool missing or not ready yet */ }
    busy = false
  }, POLL_MS)
  return () => { stopped = true; clearInterval(timer) }
}

// Cursor position in Electron coordinates (for "is the user doing anything?")
function cursorProbe() {
  if (process.platform === "linux" && process.env.HYPRLAND_INSTANCE_SIGNATURE) {
    return async () => {
      const out = await run("hyprctl", ["cursorpos"])
      return out ? out.trim() : null
    }
  }
  return async () => {
    const p = screen.getCursorScreenPoint()
    return p.x + "," + p.y
  }
}

module.exports = { watchActiveWindow, cursorProbe }
