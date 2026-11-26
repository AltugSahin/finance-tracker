import { useRef, type KeyboardEvent, type ReactNode } from 'react'

interface TabsProps<T extends string> {
  label: string
  tabs: readonly { value: T; label: string }[]
  selected: T
  onSelect: (value: T) => void
  children: ReactNode
}

/** A tab list with arrow key navigation and the panel it controls. */
export function Tabs<T extends string>({
  label,
  tabs,
  selected,
  onSelect,
  children,
}: TabsProps<T>) {
  const buttons = useRef(new Map<T, HTMLButtonElement>())

  function onKeyDown(event: KeyboardEvent) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) {
      return
    }
    event.preventDefault()
    const index = tabs.findIndex((tab) => tab.value === selected)
    const next = tabs[(index + step + tabs.length) % tabs.length].value
    onSelect(next)
    buttons.current.get(next)?.focus()
  }

  return (
    <>
      <div className="tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {tabs.map((tab) => (
          <button
            key={tab.value}
            ref={(element) => {
              if (element) {
                buttons.current.set(tab.value, element)
              }
            }}
            type="button"
            role="tab"
            id={`tab-${tab.value}`}
            aria-selected={selected === tab.value}
            aria-controls="tab-panel"
            tabIndex={selected === tab.value ? 0 : -1}
            onClick={() => onSelect(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${selected}`}>
        {children}
      </div>
    </>
  )
}
