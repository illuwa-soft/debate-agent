/** 편집형 브랜드 헤더입니다. / Provides the magazine-style masthead. */
export function ArenaHeader() {
  return (
    <header className="mx-auto flex max-w-[1184px] items-center justify-between gap-5 border-b-2 border-neutral-950 px-5 py-5 sm:px-8">
      <a
        href="/"
        className="flex items-center gap-3"
        aria-label="고민 상담소 홈"
      >
        <span
          aria-hidden="true"
          className="flex size-10 items-center justify-center border-2 border-neutral-950 font-display text-xl"
        >
          ↔
        </span>
        <span className="font-mono text-xs font-bold tracking-[0.18em]">
          고민
          <br />
          상담소
        </span>
      </a>
      <p className="text-right font-mono text-xs tracking-wider text-neutral-500">
        DIFFERENT VIEWS.
        <br />
        <span className="hidden sm:inline">ON YOUR SIDE.</span>
      </p>
    </header>
  )
}

/** 자료와 해석의 차이를 명시합니다. / Separates source availability from factual verification. */
export function ArenaFooter() {
  return (
    <footer className="mt-14 flex flex-col gap-4 border-t-2 border-neutral-950 pt-5 text-xs leading-relaxed text-neutral-500 sm:flex-row sm:justify-between">
      <p className="max-w-[65ch]">
        두 AI 상담사가 서로 다른 관점에서 건네는 참고용 조언이에요. 당신에게
        맞는 부분을 골라보세요. 참고한 자료는{' '}
        <span className="text-neutral-950">[숫자]</span>에서 확인할 수 있어요.
      </p>
      <span className="shrink-0 font-mono tracking-wider">
        YOUR PACE. YOUR CHOICE.
      </span>
    </footer>
  )
}
