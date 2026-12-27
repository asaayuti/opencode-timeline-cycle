import { DEFAULT_SHORTCUT, normalizeShortcut } from "./shortcuts.ts"

export const CYCLE_ORDER = ["text-only", "quiet", "compact", "detailed", "everything"]
export const PRESET_IDS = new Set(CYCLE_ORDER)
export const SETTINGS_PAGE_ID = "timeline-cycle"
export const DEFAULT_TOGGLE = {
  selected: ["text-only", "everything"],
  shortcut: DEFAULT_SHORTCUT,
  buttons: true,
  notifications: true,
}

// Mirrors `Detail::PRESETS` in Desktop's opencode-runtime/src/detail.rs.
export const PRESETS = {
  everything: {
    shell: { placement: "separate", details: "expanded" },
    edit: { placement: "separate", details: "expanded" },
    thinking: { placement: "separate", details: "expanded" },
    subagents: { placement: "separate" },
    notices: { placement: "separate" },
    tools: { placement: "separate" },
    commentary: { placement: "separate" },
  },
  detailed: {
    shell: { placement: "separate", details: "expanded" },
    edit: { placement: "separate", details: "expanded" },
    thinking: { placement: "grouped", details: "collapsed" },
    subagents: { placement: "separate" },
    notices: { placement: "grouped" },
    tools: { placement: "grouped" },
    commentary: { placement: "separate" },
  },
  compact: {
    shell: { placement: "grouped", details: "collapsed" },
    edit: { placement: "grouped", details: "collapsed" },
    thinking: { placement: "grouped", details: "collapsed" },
    subagents: { placement: "separate" },
    notices: { placement: "grouped" },
    tools: { placement: "grouped" },
    commentary: { placement: "separate" },
  },
  quiet: {
    shell: { placement: "hidden", details: "collapsed" },
    edit: { placement: "grouped", details: "collapsed" },
    thinking: { placement: "hidden", details: "collapsed" },
    subagents: { placement: "separate" },
    notices: { placement: "hidden" },
    tools: { placement: "hidden" },
    commentary: { placement: "separate" },
  },
  "text-only": {
    shell: { placement: "hidden", details: "collapsed" },
    edit: { placement: "hidden", details: "collapsed" },
    thinking: { placement: "hidden", details: "collapsed" },
    subagents: { placement: "hidden" },
    notices: { placement: "hidden" },
    tools: { placement: "hidden" },
    commentary: { placement: "separate" },
  },
}

export const PRESET_LABEL_KEYS = {
  everything: "preset.everything",
  detailed: "preset.detailed",
  compact: "preset.compact",
  quiet: "preset.quiet",
  "text-only": "preset.text-only",
}

const CATEGORY_KEYS = ["shell", "edit", "thinking", "subagents", "notices", "tools", "commentary"]
const DETAIL_KEYS = new Set(["shell", "edit", "thinking"])

function matchesPreset(detail, preset) {
  if (!detail || typeof detail !== "object") return false
  for (const key of CATEGORY_KEYS) {
    const current = detail[key] || {}
    const wanted = preset[key]
    if (current.placement !== wanted.placement) return false
    if (current.placement === "hidden" || !DETAIL_KEYS.has(key)) continue
    const currentExpanded = current.details !== "collapsed"
    const wantedExpanded = wanted.details !== "collapsed"
    if (currentExpanded !== wantedExpanded) return false
  }
  return true
}

export function currentPreset(detail) {
  for (const id of CYCLE_ORDER) {
    if (matchesPreset(detail, PRESETS[id])) return id
  }
  return null
}

function selectedFromPair(first, second) {
  return CYCLE_ORDER.filter((id) => id === first || id === second)
}

function normalizeSelected(value) {
  if (!Array.isArray(value)) return []
  return CYCLE_ORDER.filter((id) => value.indexOf(id) !== -1)
}

function normalizePair(value) {
  let first = value && PRESET_IDS.has(value.first) ? value.first : DEFAULT_TOGGLE.selected[0]
  let second = value && PRESET_IDS.has(value.second) ? value.second : DEFAULT_TOGGLE.selected[1]
  if (first === second) {
    if (first !== DEFAULT_TOGGLE.selected[0]) first = DEFAULT_TOGGLE.selected[0]
    else second = DEFAULT_TOGGLE.selected[1]
  }
  return selectedFromPair(first, second)
}

export function normalizeToggle(value) {
  let selected = normalizeSelected(value && value.selected)
  if (value && value.mode === "all") {
    selected = CYCLE_ORDER.slice()
  } else if (value && value.mode === "two") {
    selected = normalizePair(value)
  } else if (!value || (!value.mode && !Array.isArray(value.selected))) {
    selected = normalizePair(value)
  }
  if (selected.length < 2) selected = selectedFromPair(DEFAULT_TOGGLE.selected[0], DEFAULT_TOGGLE.selected[1])
  return {
    selected: selected,
    shortcut: normalizeShortcut(value && value.shortcut),
    buttons: !(value && value.buttons === false),
    notifications: !(value && value.notifications === false),
  }
}

export function isDefaultToggle(value) {
  const toggle = normalizeToggle(value)
  return (
    toggle.shortcut === DEFAULT_TOGGLE.shortcut &&
    toggle.buttons === DEFAULT_TOGGLE.buttons &&
    toggle.notifications === DEFAULT_TOGGLE.notifications &&
    toggle.selected.length === DEFAULT_TOGGLE.selected.length &&
    toggle.selected.every((id, index) => id === DEFAULT_TOGGLE.selected[index])
  )
}

function nextActivePreset(active, current) {
  if (current && active.indexOf(current) !== -1) {
    return active[(active.indexOf(current) + 1) % active.length]
  }
  const start = CYCLE_ORDER.indexOf(current || "detailed")
  for (let step = 1; step <= CYCLE_ORDER.length; step += 1) {
    const candidate = CYCLE_ORDER[(start + step) % CYCLE_ORDER.length]
    if (active.indexOf(candidate) !== -1) return candidate
  }
  return active[0]
}

export function nextPreset(detail, toggle) {
  const active = normalizeToggle(toggle).selected
  const current = currentPreset(detail)
  if (!current && active.indexOf("detailed") !== -1) return "detailed"
  return nextActivePreset(active, current)
}

export function toggleSelectedPreset(selected, id, enabled) {
  if (!PRESET_IDS.has(id)) return null
  const current = Array.isArray(selected) ? selected : []
  const next = current.slice()
  const index = next.indexOf(id)
  if (enabled) {
    if (index === -1) next.push(id)
  } else {
    if (index === -1) return null
    next.splice(index, 1)
  }
  const ordered = CYCLE_ORDER.filter((preset) => next.indexOf(preset) !== -1)
  if (ordered.length < 2) return null
  return ordered
}
