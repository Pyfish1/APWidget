import schedule from "./schedule.js"

const INTAKE = "UCDF2503ICT(SE)"
const GROUP = "G1"
const DATA_URL = "https://raw.githubusercontent.com/Pyfish1/APWidget-Backend/main/data/"

const res = await fetch(DATA_URL + encodeURIComponent(INTAKE) + ".json")
const rows = schedule.rowsFromResponse(res.status, await res.text())
console.log(`Downloaded ${rows.length} classes for ${INTAKE}`)

const timeArg = process.argv[2]
const now = timeArg ? Date.parse(timeArg) : Date.now()
if (Number.isNaN(now)) throw new Error(`Not a valid time: ${timeArg}`)
console.log(`${timeArg ? "Pretending it's" : "Showing schedule for"} ${new Date(now).toISOString()} (UTC)`)

const view = schedule.buildView(rows, now, GROUP, INTAKE)
console.dir(view, { depth: null })
