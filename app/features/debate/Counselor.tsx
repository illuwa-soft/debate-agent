import type { Side } from '../../../workers/agents/contracts'

const counselors = {
  A: {
    webp: '/plates/capy.webp',
    png: '/plates/capy.png',
    alt: '파란 우산을 쓴 카피바라 상담사 A',
  },
  B: {
    webp: '/plates/otter.webp',
    png: '/plates/otter.png',
    alt: '초록 우산을 쓴 수달 상담사 B',
  },
}

/** 우산을 쓴 상담사 그림입니다. / The counselor's umbrella-holding figure. */
export const CounselorFigure = ({
  side,
  className,
}: {
  side: Side
  className: string
}) => {
  const counselor = counselors[side]

  return (
    <picture className={className}>
      <source srcSet={counselor.webp} type="image/webp" />
      <img
        src={counselor.png}
        alt={counselor.alt}
        width={512}
        height={{ A: 512, B: 640 }[side]}
        className="block h-full w-full object-contain object-bottom"
      />
    </picture>
  )
}

/** 상담사 이름표입니다. / The counselor's pill name tag. */
export const CounselorTag = ({ side }: { side: Side }) => {
  return (
    <span
      data-side={side}
      className="inline-flex h-[7.9cqw] min-h-8 items-center rounded-full bg-tag-a px-[3.4cqw] text-[max(14px,3.7cqw)] font-extrabold text-white data-[side=B]:bg-tag-b"
    >
      상담사 {side}
    </span>
  )
}
