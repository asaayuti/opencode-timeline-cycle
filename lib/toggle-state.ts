import { DEFAULT_TOGGLE, normalizeToggle, toggleSelectedPreset } from "./presets.ts"

function defaults() {
  return { selected: DEFAULT_TOGGLE.selected.slice() }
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
    set({ selected: selected })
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
    reset: reset,
  }
}
