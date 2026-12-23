import { Check, ChevronDown } from 'lucide-react'
import {
  Children,
  Fragment,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEventHandler,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

interface SelectFieldProps {
  id: string
  label: string
  name?: string
  value: string
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void
  onBlur?: FocusEventHandler<HTMLButtonElement>
  disabled?: boolean
  errors?: string[]
  // `<option value="...">Label</option>` elements, like a native select. An option with an
  // empty value is the placeholder: it is shown muted when selected.
  children: ReactNode
}

interface Option {
  value: string
  label: string
}

const fieldClass =
  'flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border bg-slate-50 px-3 text-left text-base text-slate-900 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm dark:bg-slate-950 dark:text-slate-50'

// Reads the `<option>` elements, looking through fragments and arrays.
function readOptions(children: ReactNode): Option[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ value?: string | number; children?: ReactNode }>(child)) return []
    if (child.type === Fragment) return readOptions(child.props.children)
    return [
      {
        value: String(child.props.value ?? ''),
        label: Children.toArray(child.props.children).join(''),
      },
    ]
  })
}

// Labeled dropdown with the same look and error slot as `FormField`. The list is styled (a
// native select's popup cannot be), and it keeps the native select's contract: `value`, and
// `onChange` receiving an event whose `target.value` is the chosen option.
export function SelectField({
  id,
  label,
  name,
  value,
  onChange,
  onBlur,
  disabled,
  errors = [],
  children,
}: SelectFieldProps) {
  const options = readOptions(children)
  const selectedIndex = options.findIndex((option) => option.value === value)
  const selected = options[selectedIndex]
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const errorId = `${id}-error`
  const listId = `${id}-list`
  const hasError = errors.length > 0

  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [open])

  function openList() {
    setActiveIndex(Math.max(selectedIndex, 0))
    setOpen(true)
  }

  function choose(option: Option) {
    onChange({ target: { name, value: option.value } } as ChangeEvent<HTMLSelectElement>)
    setOpen(false)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault()
        openList()
      }
      return
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex((index) => Math.min(index + 1, options.length - 1))
        break
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex((index) => Math.max(index - 1, 0))
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        if (options[activeIndex]) choose(options[activeIndex])
        break
      case 'Escape':
        // Closes the list only, not the dialog around it.
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        break
      case 'Tab':
        setOpen(false)
        break
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
      >
        {label}
      </label>
      <button
        id={id}
        name={name}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={handleKeyDown}
        onBlur={onBlur}
        className={`${fieldClass} ${
          hasError
            ? 'border-red-500 focus-visible:ring-red-500'
            : 'border-slate-200 focus-visible:ring-orange-500 dark:border-slate-800'
        }`}
      >
        <span
          className={`truncate ${selected?.value ? '' : 'text-slate-400 dark:text-slate-500'}`}
        >
          {selected?.label ?? ''}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-slate-500 transition-transform dark:text-slate-400 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-labelledby={id}
          className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={option.value === value}
              // Keeps the focus on the button while the pointer picks an option.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(option)}
              onMouseEnter={() => setActiveIndex(index)}
              className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 text-sm sm:min-h-9 ${
                index === activeIndex
                  ? 'bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400'
                  : 'text-slate-700 dark:text-slate-300'
              } ${option.value ? '' : 'text-slate-500 dark:text-slate-400'}`}
            >
              <span className="truncate">{option.label}</span>
              {option.value === value && <Check className="size-4 shrink-0" aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}

      {errors.map((message) => (
        <p key={message} id={errorId} className="mt-1 text-xs text-red-600 dark:text-red-400">
          {message}
        </p>
      ))}
    </div>
  )
}
