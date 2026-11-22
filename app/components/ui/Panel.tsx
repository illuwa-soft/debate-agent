import type { ComponentPropsWithoutRef } from 'react'

const tones = {
  default: 'border border-black/10',
  alert: 'border-2 border-alert',
}

/** 라이트박스 안의 흰 안내 상자입니다. / A white notice box on the lightbox face. */
export const Panel = ({
  as: Tag = 'div',
  tone = 'default',
  className = '',
  ...props
}: ComponentPropsWithoutRef<'section'> & {
  as?: 'div' | 'section' | 'p'
  tone?: keyof typeof tones
}) => {
  return (
    <Tag
      className={`mx-inset rounded-panel bg-white px-[4.4cqw] py-[4cqw] ${tones[tone]} ${className}`}
      {...props}
    />
  )
}
