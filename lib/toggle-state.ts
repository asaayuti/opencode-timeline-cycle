import { DEFAULT_TOGGLE, normalizeToggle, toggleSelectedPreset } from "./presets.ts"
import { normalizeShortcut } from "./shortcuts.ts"

function defaults() {
  return {
    selected: DEFAULT_TOGGLE.selected.slice(),
    shortcut: DEFAULT_TOGGLE.shortcut,
    buttons: DEFAULT_TOGGLE.buttons,
  }
}

export function createToggleState(ctx, Store) {
  const toggleStore = Store.Value("toggle", defaults())
  const changed = ctx.CreateSignal()
  toggleStore.Changed.Connect(() => changed.Fire())

  function read() {
    return normalizeToggle(toggleStore.Get())
  }

  function set(next) {
    toggleStore.Set(normalizeToggle(next))
  }

  function togglePreset(id, enabled) {
    const current = read()
    const selected = toggleSelectedPreset(current.selected, id, Boolean(enabled))
    if (!selected) return
    set({ selected: selected, shortcut: current.shortcut, buttons: current.buttons })
  }

  function setShortcut(value) {
    const current = read()
    const shortcut = normalizeShortcut(value)
    if (current.shortcut === shortcut) return
    set({ selected: current.selected, shortcut: shortcut, buttons: current.buttons })
  }

  function setButtons(enabled) {
    const current = read()
    const buttons = Boolean(enabled)
    if (current.buttons === buttons) return
    set({ selected: current.selected, shortcut: current.shortcut, buttons: buttons })
  }

  function reset() {
    set(defaults())
  }

  return {
    store: toggleStore,
    changed: changed,
    read: read,
    set: set,
    togglePreset: togglePreset,
    setShortcut: setShortcut,
    setButtons: setButtons,
    reset: reset,
  }
}
