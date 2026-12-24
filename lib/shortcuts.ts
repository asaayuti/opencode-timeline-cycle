export const DEFAULT_SHORTCUT = "alt+o"

const MODIFIER_ORDER = ["mod", "ctrl", "alt", "shift"]
const MODIFIER_SETS = (() => {
  const sets = []
  for (let mask = 1; mask < 1 << MODIFIER_ORDER.length; mask += 1) {
    const mods = []
    for (let i = 0; i < MODIFIER_ORDER.length; i += 1) {
      if (mask & (1 << i)) mods.push(MODIFIER_ORDER[i])
    }
    sets.push(mods)
  }
  return sets
})()
const SHORTCUT_KEYS = "abcdefghijklmnopqrstuvwxyz0123456789".split("")
const RECORDER_KEY = "Escape"

export const SHORTCUT_CHORDS = [RECORDER_KEY].concat(
  MODIFIER_SETS.reduce(
    (chords, mods) =>
      chords.concat(SHORTCUT_KEYS.map((key) => mods.join("+") + "+" + key)),
    []
  )
)

export function parseShortcut(value) {
  if (typeof value !== "string") return null
  const raw = value.trim().toLowerCase()
  if (!raw) return null
  const parts = raw.split("+")
  if (parts.some((part) => !part)) return null
  const key = parts.pop()
  if (!/^[a-z0-9]$/.test(key)) return null
  if (parts.length === 0 || parts.length > MODIFIER_ORDER.length) return null
  const mods = []
  for (const mod of parts) {
    if (MODIFIER_ORDER.indexOf(mod) === -1 || mods.indexOf(mod) !== -1) return null
    mods.push(mod)
  }
  mods.sort((a, b) => MODIFIER_ORDER.indexOf(a) - MODIFIER_ORDER.indexOf(b))
  return mods.concat(key).join("+")
}

export function normalizeShortcut(value) {
  return parseShortcut(value) || DEFAULT_SHORTCUT
}
