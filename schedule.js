const MAX_ROWS = 3
const MYT_OFFSET_MS = 8 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function timeLabel(iso) {
  const hour = Number(iso.slice(11, 13))
  const minute = iso.slice(14, 16)
  const meridiem = hour < 12 ? "AM" : "PM"
  return `${hour % 12 || 12}:${minute} ${meridiem}`
}

function mytDate(now) {
  return new Date(now + MYT_OFFSET_MS).toISOString().slice(0, 10)
}

function dayLabel(date) {
  return WEEKDAYS[new Date(date + "T00:00:00Z").getUTCDay()]
}

function shortDate(date) {
  const d = new Date(date + "T00:00:00Z")
  return `${WEEKDAYS[d.getUTCDay()].slice(0, 3)}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}

function addDays(date, n) {
  return new Date(Date.parse(date + "T00:00:00Z") + n * DAY_MS).toISOString().slice(0, 10)
}

function titleFor(date, today) {
  if (date === today) return "Today"
  if (date === addDays(today, 1)) return "Tomorrow"
  return dayLabel(date)
}

function pickDate(rows, now) {
  const today = mytDate(now)
  const todayHasMore = rows.some(cls => cls.DATESTAMP_ISO === today && Date.parse(cls.TIME_TO_ISO) > now)
  if (todayHasMore) return today
  const laterDates = rows.map(cls => cls.DATESTAMP_ISO).filter(date => date > today).sort()
  return laterDates[0] ?? null
}

function messageView(title, detail) {
  return { title: "Timetable", date: "", classes: [], more: 0, message: { title, detail } }
}

function buildView(rows, now, group, intake) {
  const today = mytDate(now)

  if (!Array.isArray(rows)) {
    return messageView("Couldn't load the timetable", "Check your connection")
  }
  if (rows.length === 0) {
    return messageView(intake ? `No classes found for ${intake}` : "No classes found", "Check your intake code")
  }

  if (group) rows = rows.filter(cls => cls.GROUPING === group.toUpperCase())
  if (rows.length === 0) {
    return messageView(`No classes for group ${group.toUpperCase()}`, "Check your group")
  }

  const date = pickDate(rows, now)
  if (!date) {
    return messageView("No upcoming classes", "Nothing in the timetable after today")
  }

  const sorted = rows
    .filter(cls => cls.DATESTAMP_ISO === date)
    .sort((a, b) => a.TIME_FROM_ISO.localeCompare(b.TIME_FROM_ISO))
  const nextIndex = sorted.findIndex(cls => Date.parse(cls.TIME_TO_ISO) > now)

  const cardRows = sorted.map((cls, i) => ({
    start: timeLabel(cls.TIME_FROM_ISO),
    end: timeLabel(cls.TIME_TO_ISO),
    room: cls.ROOM,
    module: cls.MODULE_NAME,
    state: i < nextIndex ? "past" : i === nextIndex ? "next" : "later",
  }))

  const start = Math.max(0, Math.min(nextIndex, cardRows.length - MAX_ROWS))
  const shown = cardRows.slice(start, start + MAX_ROWS)

  return {
    title: titleFor(date, today),
    date: shortDate(date),
    classes: shown,
    more: cardRows.length - (start + shown.length),
    message: null,
  }
}

function parseSettings(param, defaults) {
  const settings = { ...defaults }
  const positional = ["intake", "group", "theme"]
  let nextPositional = 0

  const tokens = String(param ?? "").split(/[\s,;]+/).filter(t => t !== "")
  for (const token of tokens) {
    const eq = token.indexOf("=")
    if (eq > 0) {
      const key = token.slice(0, eq).toLowerCase()
      if (positional.includes(key)) settings[key] = token.slice(eq + 1)
    } else if (nextPositional < positional.length) {
      settings[positional[nextPositional++]] = token
    }
  }

  settings.intake = String(settings.intake ?? "").trim().toUpperCase()
  settings.group = String(settings.group ?? "").trim().toUpperCase()
  settings.theme = String(settings.theme ?? "").trim().toLowerCase()
  return settings
}

function rowsFromResponse(status, body) {
  if (status === 404) return []
  if (status < 200 || status >= 300) throw new Error(`HTTP ${status}`)
  const rows = JSON.parse(body)
  if (!Array.isArray(rows)) throw new Error("Unexpected data")
  return rows
}

if (typeof module !== "undefined") {
  module.exports = {
    buildView, timeLabel, mytDate, dayLabel, shortDate, addDays, titleFor,
    pickDate, messageView, parseSettings, rowsFromResponse,
  }
}
