import type { ComponentPropsWithoutRef } from 'react'

/** 화면에 하나뿐인 주황 주요 행동 버튼입니다. / The one amber primary action on a screen. */
export const PrimaryButton = ({
  className = '',
  type = 'button',
  ...props
}: ComponentPropsWithoutRef<'button'>) => {
  return (
    <button
      type={type}
      className={`flex min-h-13 cursor-pointer items-center justify-center gap-[0.5em] rounded-button bg-amber py-[3.2cqw] text-button font-extrabold text-ink transition-colors enabled:hover:bg-amber-deep disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  )
}
