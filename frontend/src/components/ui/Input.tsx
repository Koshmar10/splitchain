import type { InputHTMLAttributes } from 'react'
import './Input.css'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string
  label: string
  hint?: string
  error?: string
}

export function Input({ id, label, hint, error, className, ...rest }: InputProps) {
  const messageId = `${id}-message`
  const message = error ?? hint

  return (
    <div className={`input${error ? ' input--error' : ''}${className ? ` ${className}` : ''}`}>
      <label className="input__label" htmlFor={id}>
        {label}
      </label>
      <input
        {...rest}
        id={id}
        className="input__field"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={message ? messageId : undefined}
      />
      {message && (
        <span id={messageId} className="input__message">
          {message}
        </span>
      )}
    </div>
  )
}
