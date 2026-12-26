const DEFAULT_SETTINGS = { intake: "UCDF2503ICT(SE)", group: "G1", theme: "dark" }
const DATA_URL = "https://raw.githubusercontent.com/Pyfish1/APWidget-Backend/main/data/"
const CACHE_KEY = "classes"

const settings = parseSettings($getenv("widget-param"), DEFAULT_SETTINGS)

const THEMES = {
  dark: {
    background: "#000000",
    opacity:    0.75,
    ink:        "#ffffff",
    soft:       "#a9b1bb",
    accent:     "#bbe1ff",
  },
  light: {
    background: "#f5f7fa",
    opacity:    0.95,
    ink:        "#1c1f24",
    soft:       "#5b6570",
    accent:     "#9fcfff",
  },
  black: {
    background: "#000000",
    opacity:    1,
    ink:        "#ffffff",
    soft:       "#9aa1a9",
    accent:     "#ffddaf",
  },
  pink: {
    background: "#ffe6f0",
    opacity:    0.96,
    ink:        "#461e34",
    soft:       "#741641",
    accent:     "#f74c90",
    picture:    { id: "lilies", size: 170, opacity: 0.4 }
  },
}
const theme = THEMES[settings.theme] || THEMES.dark

function argb(rgba) {
  const h = rgba.replace("#", "")
  return h.length === 8 ? "#" + h.slice(6) + h.slice(0, 6) : "#ff" + h
}

function fade(rgba, opacity) {
  const h = rgba.replace("#", "")
  const alpha = h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1
  const a = Math.round(Math.min(1, Math.max(0, alpha * opacity)) * 255)
  return "#" + h.slice(0, 6) + a.toString(16).padStart(2, "0")
}

const CARD_BG = argb(fade(theme.background, theme.opacity ?? 1))
const INK     = argb(theme.ink)
const SOFT    = argb(theme.soft)
const ACCENT  = argb(theme.accent)

const PADDING   = 14
const TOP_EXTRA = 6

function clip(text, max) {
  text = String(text || "")
  return text.length > max ? text.slice(0, max - 1) + "…" : text
}

function Header({ title, date }) {
  return (
    <hstack spacing="6">
      <text font="headline" fontWeight="bold" color={INK}>{title}</text>
      {date ? <text font="caption" color={SOFT}>{date}</text> : null}
      <spacer />
    </hstack>
  )
}

function ClassRow({ c }) {
  const timeColor = c.state === "next" ? ACCENT : INK
  return (
    <vstack alignment="leading" spacing="1" opacity={c.state === "past" ? 0.45 : 1}>
      <hstack spacing="4">
        <text font="subheadline" fontWeight="semibold" color={timeColor}>{c.start}</text>
        <text font="caption" color={SOFT}>{"– " + c.end}</text>
        <spacer />
        <text font="caption" fontWeight="medium" color={INK}>{clip(c.room, 18)}</text>
      </hstack>
      <text font="caption" color={SOFT}>{clip(c.module, 44)}</text>
    </vstack>
  )
}

function Message({ title, detail }) {
  return (
    <vstack alignment="leading" spacing="4">
      <text font="subheadline" fontWeight="semibold" color={INK}>{title}</text>
      {detail ? <text font="caption" color={SOFT}>{detail}</text> : null}
    </vstack>
  )
}

function Picture({ p }) {
  return (
    <vstack frame="max" spacing="0" opacity={p.opacity}>
      <spacer />
      <hstack spacing="0">
        <image id={p.id} mode="fit" frame={String(p.size)} />
        <spacer />
      </hstack>
    </vstack>
  )
}

function solid(color) {
  return "#ff" + color.slice(3)
}

function Outline({ o }) {
  return (
    <vstack frame="max" padding={String(o.inset)}>
      <zstack frame="max">
        <roundedrect frame="max" radius={o.corner} color={argb(o.color)} />
        <vstack frame="max" padding={String(o.width)}>
          <roundedrect frame="max" radius={o.corner - o.width} color={solid(CARD_BG)} />
        </vstack>
      </zstack>
    </vstack>
  )
}

function Card({ v }) {
  const p = theme.picture
  const o = theme.outline
  return (
    <zstack frame="max" background={CARD_BG}>
      {o ? <Outline o={o} /> : null}
      {p ? <Picture p={p} /> : null}
      <vstack frame="max" alignment="leading" spacing="0" padding={String(PADDING)}>
        <spacer frame={"max," + TOP_EXTRA} />
        <vstack frame="max" alignment="leading" spacing="8">
          <Header title={v.title} date={v.date} />
          {v.message
            ? <Message title={v.message.title} detail={v.message.detail} />
            : v.classes.map(c => <ClassRow c={c} />)}
          {v.more > 0 ? <text font="caption2" color={SOFT}>{"+" + v.more + " more"}</text> : null}
          <spacer />
        </vstack>
      </vstack>
    </zstack>
  )
}

async function download(url) {
  if (typeof $http !== "undefined" && $http.getResponse) {
    const res = await $http.getResponse(url)
    return rowsFromResponse(res.status, res.body)
  }
  const text = await fetch(url)
  return rowsFromResponse(String(text).startsWith("404") ? 404 : 200, text)
}

async function loadRows(intake) {
  const cached = $storage.getJSON(CACHE_KEY)
  try {
    const rows = await download(DATA_URL + encodeURIComponent(intake) + ".json")
    $storage.setJSON(CACHE_KEY, { intake, rows })
    return rows
  } catch (e) {
    return cached && cached.intake === intake && Array.isArray(cached.rows) ? cached.rows : null
  }
}

const rows = await loadRows(settings.intake)
const view = buildView(rows, Date.now(), settings.group, settings.intake)

$render(<Card v={view} />)
