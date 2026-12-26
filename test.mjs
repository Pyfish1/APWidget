import schedule from "./schedule.js"
const { timeLabel, pickDate } = schedule

let failed = 0, total = 0
function check(name, got, expected) {
  total++
  if (got !== expected) {
    failed++
    console.log(`FAIL ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`)
  }
}

for (const [time, expected] of [
  ["00:00", "12:00 AM"], ["00:05", "12:05 AM"], ["08:30", "8:30 AM"], ["09:05", "9:05 AM"],
  ["10:40", "10:40 AM"], ["11:59", "11:59 AM"], ["12:00", "12:00 PM"], ["12:30", "12:30 PM"],
  ["13:30", "1:30 PM"], ["15:45", "3:45 PM"], ["22:00", "10:00 PM"], ["23:59", "11:59 PM"],
]) {
  check(`timeLabel ${time}`, timeLabel(`2026-12-14T${time}:00+08:00`), expected)
}

const ROWS = [
  ["G2", "2026-12-14", "13:30", "15:30"], ["G2", "2026-12-14", "15:45", "17:45"],
  ["G1", "2026-12-15", "08:30", "10:30"], ["G2", "2026-12-15", "10:45", "12:45"],
  ["G1", "2026-12-18", "08:30", "10:30"], ["G1", "2026-12-18", "10:40", "12:40"],
  ["G2", "2026-12-18", "08:30", "10:30"], ["G2", "2026-12-18", "10:40", "12:40"],
  ["G2", "2027-01-04", "15:45", "17:45"],
  ["G1", "2027-01-05", "08:30", "10:30"],
  ["G1", "2027-01-08", "08:30", "10:30"], ["G1", "2027-01-08", "10:40", "12:40"],
].map(([group, date, from, to]) => ({
  GROUPING: group,
  ROOM: "R" + from.slice(0, 2),
  DATESTAMP_ISO: date,
  TIME_FROM_ISO: `${date}T${from}:00+08:00`,
  TIME_TO_ISO: `${date}T${to}:00+08:00`,
}))

const at = text => Date.parse(text + "+08:00")
const only = group => ROWS.filter(r => r.GROUPING === group)

for (const [group, time, expected, why] of [
  ["G1", "2026-12-18T09:00", "2026-12-18", "classes later today"],
  ["G1", "2026-12-18T12:40", "2027-01-05", "last class ended exactly now"],
  ["G1", "2026-12-18T13:00", "2027-01-05", "skips the weekend and the holiday"],
  ["G2", "2026-12-18T13:00", "2027-01-04", "G2 has a class on 4 Jan, G1 doesn't"],
  ["G1", "2026-12-19T09:00", "2027-01-05", "nothing on the weekend"],
  ["G1", "2026-12-14T09:00", "2026-12-15", "G1 has nothing on Monday"],
  ["G2", "2026-12-14T16:00", "2026-12-14", "in the middle of the 3:45 PM class"],
  ["G2", "2026-12-14T18:00", "2026-12-15", "Monday is over"],
  ["G1", "2027-01-08T13:00", null,         "nothing after the end of the feed"],
]) {
  check(`pickDate ${group} ${time} (${why})`, pickDate(only(group), at(time)), expected)
}

const messageOf = (rows, time, group, intake) =>
  schedule.buildView(rows, at(time), group, intake).message?.title ?? null

for (const [rows, time, group, intake, expected, why] of [
  [null, "2026-12-18T09:00", "G1", "UCDF2503ICT(SE)", "Couldn't load the timetable", "nothing loaded"],
  [undefined, "2026-12-18T09:00", "G1", "", "Couldn't load the timetable", "rows missing entirely"],
  [[], "2026-12-18T09:00", "G1", "UCDF2503ICT(SE)", "No classes found for UCDF2503ICT(SE)", "intake has no classes"],
  [[], "2026-12-18T09:00", "G1", undefined, "No classes found", "intake has no classes, intake unknown"],
  [ROWS, "2026-12-18T09:00", "G7", "UCDF2503ICT(SE)", "No classes for group G7", "group doesn't exist"],
  [ROWS, "2026-12-18T09:00", "g7", "UCDF2503ICT(SE)", "No classes for group G7", "lowercase group"],
  [ROWS, "2027-01-08T13:00", "G1", "UCDF2503ICT(SE)", "No upcoming classes", "feed has ended"],
  [ROWS, "2026-12-18T09:00", "G1", "UCDF2503ICT(SE)", null, "normal day shows classes"],
  [ROWS, "2026-12-18T09:00", "", "UCDF2503ICT(SE)", null, "blank group shows classes"],
]) {
  check(`buildView message (${why})`, messageOf(rows, time, group, intake), expected)
}

for (const [date, expected] of [
  ["2026-12-18", "Fri, 18 Dec"], ["2026-12-14", "Mon, 14 Dec"],
  ["2027-01-04", "Mon, 4 Jan"], ["2026-02-28", "Sat, 28 Feb"],
]) check(`shortDate ${date}`, schedule.shortDate(date), expected)

for (const [date, n, expected] of [
  ["2026-12-18", 1, "2026-12-19"], ["2026-12-31", 1, "2027-01-01"],
  ["2026-02-28", 1, "2026-03-01"], ["2026-03-01", -1, "2026-02-28"],
]) check(`addDays ${date} ${n}`, schedule.addDays(date, n), expected)

for (const [date, today, expected] of [
  ["2026-12-18", "2026-12-18", "Today"],
  ["2026-12-19", "2026-12-18", "Tomorrow"],
  ["2027-01-01", "2026-12-31", "Tomorrow"],
  ["2026-12-21", "2026-12-18", "Monday"],
]) check(`titleFor ${date} on ${today}`, schedule.titleFor(date, today), expected)

const BUSY = ["08", "09", "10", "11", "12"].map(h => ({
  GROUPING: "G1", ROOM: "R" + h, MODULE_NAME: "Module " + h, DATESTAMP_ISO: "2026-12-21",
  TIME_FROM_ISO: `2026-12-21T${h}:00:00+08:00`,
  TIME_TO_ISO: `2026-12-21T${String(Number(h) + 1).padStart(2, "0")}:00:00+08:00`,
}))

const summary = (rows, time) => {
  const v = schedule.buildView(rows, at(time), "G1")
  const list = v.classes.map(c => `${c.room.slice(1)} ${c.state}`).join(", ")
  return v.more ? `${list} +${v.more}` : list
}

for (const [time, expected, why] of [
  ["2026-12-21T07:00", "08 next, 09 later, 10 later +2", "before the first class"],
  ["2026-12-21T08:30", "08 next, 09 later, 10 later +2", "during the first class"],
  ["2026-12-21T09:00", "09 next, 10 later, 11 later +1", "first class just ended: it scrolls off"],
  ["2026-12-21T10:15", "10 next, 11 later, 12 later",    "window reaches the last class"],
  ["2026-12-21T12:30", "10 past, 11 past, 12 next",      "near the end: no empty rows, past ones dimmed"],
  ["2026-12-20T20:00", "08 next, 09 later, 10 later +2", "the evening before: tomorrow's first is next"],
]) check(`states ${time} (${why})`, summary(BUSY, time), expected)

check("states on your Friday", summary(only("G1"), "2026-12-18T11:00"), "08 past, 10 next")

const DEFAULTS = { intake: "UCDF2503ICT(SE)", group: "", theme: "dark" }
const settingsOf = param => {
  const s = schedule.parseSettings(param, DEFAULTS)
  return `${s.intake}|${s.group}|${s.theme}`
}

for (const [param, expected, why] of [
  [undefined, "UCDF2503ICT(SE)||dark", "no parameter: defaults"],
  ["", "UCDF2503ICT(SE)||dark", "empty parameter: defaults"],
  ["AFCF2511BA", "AFCF2511BA||dark", "intake only"],
  ["afcf2511ba g2 LIGHT", "AFCF2511BA|G2|light", "positional, any case"],
  ["intake=AFCF2511BA; group=G2; theme=light", "AFCF2511BA|G2|light", "key=value"],
  ["theme=black, group=g1", "UCDF2503ICT(SE)|G1|black", "key=value, some missing, any order"],
  ["  UCDF2503ICT(SE)   G1  ", "UCDF2503ICT(SE)|G1|dark", "extra spaces"],
]) check(`parseSettings (${why})`, settingsOf(param), expected)

const responseOf = (status, body) => {
  try {
    return `rows ${schedule.rowsFromResponse(status, body).length}`
  } catch (e) {
    return `error ${e.message}`
  }
}

for (const [status, body, expected, why] of [
  [200, '[{"ROOM":"A"},{"ROOM":"B"}]', "rows 2", "normal file"],
  [200, "[]", "rows 0", "empty file"],
  [404, "404: Not Found", "rows 0", "no file for this intake"],
  [500, "Server error", "error HTTP 500", "server problem"],
  [200, '{"oops":true}', "error Unexpected data", "not a list"],
  [200, "<html>", "error", "not JSON"],
]) {
  const got = responseOf(status, body)
  check(`rowsFromResponse (${why})`, expected === "error" ? got.slice(0, 5) : got, expected)
}

console.log(failed ? `${failed} of ${total} failed` : `All ${total} passed`)
process.exitCode = failed ? 1 : 0
