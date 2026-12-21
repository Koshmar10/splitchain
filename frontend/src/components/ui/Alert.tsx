import type { ReactNode } from 'react'
import alertIcon from '../../assets/icons/alert.svg'
import infoIcon from '../../assets/icons/info.svg'
import './Alert.css'

type AlertProps = {
  variant: 'warning' | 'info' | 'error'
  title: string
  text?: string
  action?: ReactNode
}

export function Alert({ variant, title, text, action }: AlertProps) {
  return (
    <div className={`alert alert--${variant}`} role={variant === 'info' ? 'status' : 'alert'}>
      <img src={variant === 'info' ? infoIcon : alertIcon} alt="" />
      <div className="alert__content">
        <span className="alert__title">{title}</span>
        {text && <span className="alert__text">{text}</span>}
      </div>
      {action}
    </div>
  )
}
