import type { Side } from '../../../workers/agents/contracts'
import { useTranslation } from 'react-i18next'

/** 상담사의 이름입니다. / Each counselor's display name. */
export const counselorName = {
  A: 'counselor.capybara',
  B: 'counselor.otter',
} as const

const counselors = {
  A: {
    webp: '/plates/capy.webp',
    png: '/plates/capy.png',
    alt: 'counselor.capybaraAlt',
  },
  B: {
    webp: '/plates/otter.webp',
    png: '/plates/otter.png',
    alt: 'counselor.otterAlt',
  },
} as const

/** 우산을 쓴 상담사 그림입니다. / The counselor's umbrella-holding figure. */
export const CounselorFigure = ({
  side,
  className,
}: {
  side: Side
  className: string
}) => {
  const { t } = useTranslation()
  const counselor = counselors[side]

  return (
    <picture className={className}>
      <source srcSet={counselor.webp} type="image/webp" />
      <img
        src={counselor.png}
        alt={t(counselor.alt)}
        width={512}
        height={576}
        className="block h-full w-full object-contain object-bottom"
      />
    </picture>
  )
}

/** 상담사 이름표입니다. / The counselor's pill name tag. */
export const CounselorTag = ({ side }: { side: Side }) => {
  const { t } = useTranslation()

  return (
    <span
      data-side={side}
      className="inline-flex h-[7.9cqw] min-h-8 items-center rounded-full bg-side-tag px-[3.4cqw] text-[max(14px,3.7cqw)] font-extrabold text-white"
    >
      {t(counselorName[side])}
    </span>
  )
}
