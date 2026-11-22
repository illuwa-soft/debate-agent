/** 한 가지 선 굵기 체계로 그린 아이콘입니다. / Stroke icons drawn in one consistent style. */
const paths = {
  arrow: 'M5 12h14M13 6l6 6-6 6',
  chevron: 'm9 6 6 6-6 6',
  close: 'M6 6l12 12M18 6 6 18',
  external: 'M7 17 17 7M8 7h9v9',
  check: 'm5 12.5 4.5 4.5L19 7.5',
}

export type IconName = keyof typeof paths

export const Icon = ({
  name: icon,
  className,
  strokeWidth = 2.4,
}: {
  name: IconName
  className: string
  strokeWidth?: number
}) => {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[icon]} />
    </svg>
  )
}
