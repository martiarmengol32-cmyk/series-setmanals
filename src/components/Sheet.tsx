import { useEffect, useId, useRef, type ReactNode } from 'react'

interface Props {
  title: string
  subtitle?: string
  aside?: ReactNode
  /** Fills the screen height, so the content does not jump while searching. */
  tall?: boolean
  onClose: () => void
  children: (close: () => void) => ReactNode
}

/** Bottom sheet on top of the native dialog: Escape, focus trap and backdrop included. */
export function Sheet({ title, subtitle, aside, tall, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const close = () => ref.current?.close()

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className={`sheet ${tall ? 'tall' : ''}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && close()}
    >
      <div className="sheet-body">
        <header>
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {aside}
        </header>
        {children(close)}
      </div>
    </dialog>
  )
}
