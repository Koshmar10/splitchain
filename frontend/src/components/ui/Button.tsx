import type { ComponentProps } from 'react'
import './Button.css'

type Variant = 'primary' | 'secondary' | 'destructive'

type ButtonProps = ComponentProps<'button'> & { variant?: Variant; href?: undefined }
type LinkProps = ComponentProps<'a'> & { variant?: Variant; href: string }

export function Button(props: ButtonProps | LinkProps) {
  const { variant = 'primary', className, ...rest } = props
  const classes = `button button--${variant}${className ? ` ${className}` : ''}`

  if (rest.href !== undefined) {
    return <a {...(rest as ComponentProps<'a'>)} className={classes} />
  }
  return <button type="button" {...(rest as ComponentProps<'button'>)} className={classes} />
}
