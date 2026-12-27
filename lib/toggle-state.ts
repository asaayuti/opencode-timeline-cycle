import { DEFAULT_TOGGLE, normalizeToggle, toggleSelectedPreset } from "./presets.ts"
import { normalizeShortcut } from "./shortcuts.ts"

function defaults() {
  return {
    selected: DEFAULT_TOGGLE.selected.slice(),
    shortcut: DEFAULT_TOGGLE.shortcut,
    buttons: DEFAULT_TOGGLE.buttons,
    notifications: DEFAULT_TOGGLE.notifications,
  }
}

function copyConfig(current) {
  return {
    selected: current.selected,
    shortcut: current.shortcut,
    buttons: current.buttons,
    notifications: current.notifications,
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
    set({ ...copyConfig(current), selected: selected })
  }

  function setShortcut(value) {
    const current = read()
    const shortcut = normalizeShortcut(value)
    if (current.shortcut === shortcut) return
    set({ ...copyConfig(current), shortcut: shortcut })
  }

  function setButtons(enabled) {
    const current = read()
    const buttons = Boolean(enabled)
    if (current.buttons === buttons) return
    set({ ...copyConfig(current), buttons: buttons })
  }

  function setNotifications(enabled) {
    const current = read()
    const notifications = Boolean(enabled)
    if (current.notifications === notifications) return
    set({ ...copyConfig(current), notifications: notifications })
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
    setNotifications: setNotifications,
    reset: reset,
  }
}
