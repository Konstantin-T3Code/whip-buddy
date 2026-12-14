// Is an AI agent working in T3 Code right now? Reads T3 Code's local
// database read-only: counts running and waiting runs. If T3 Code is not
// installed, this simply reports nothing.
const fs = require("fs")
const os = require("os")
const path = require("path")
const { execFile } = require("child_process")

const DB = path.join(os.homedir(), ".t3", "userdata", "statev2.sqlite")
const ACTIVE = "('queued','preparing','starting','running')"
const SQL = `select coalesce(sum(status in ${ACTIVE}),0) as runs, coalesce(sum(status = 'waiting'),0) as waiting
  from orchestration_v2_projection_runs where status in ('queued','preparing','starting','running','waiting')`

let sqlite = null
try { sqlite = require("node:sqlite") } catch (e) { sqlite = null }

function queryNode() {
  const db = new sqlite.DatabaseSync(DB, { readOnly: true })
  try {
    const row = db.prepare(SQL).get()
    return { runs: Number(row.runs) || 0, waiting: Number(row.waiting) || 0 }
  } finally { db.close() }
}

function queryCli() {
  return new Promise((resolve) => {
    execFile("sqlite3", ["-readonly", "-separator", " ", "file:" + DB + "?mode=ro", SQL], { timeout: 2000 }, (err, out) => {
      if (err) return resolve(null)
      const [runs, waiting] = String(out).trim().split(" ").map((n) => parseInt(n, 10) || 0)
      resolve({ runs, waiting })
    })
  })
}

// Calls onStatus({ runs, waiting }) every 2 s while T3 Code's database exists.
function watchAgents(onStatus) {
  let busy = false
  const timer = setInterval(async () => {
    if (busy || !fs.existsSync(DB)) return
    busy = true
    let res = null
    if (sqlite) { try { res = queryNode() } catch (e) { res = null } }
    if (!res) res = await queryCli()
    if (res) onStatus(res)
    busy = false
  }, 2000)
  return () => clearInterval(timer)
}

module.exports = { watchAgents }
