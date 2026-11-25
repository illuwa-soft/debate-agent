// pnpm은 설치할 때 node_modules/.pnpm/lock.yaml에 lockfile 사본을 남긴다.
// 둘이 다르면 main 병합 등으로 의존성(patchedDependencies 포함)이 바뀌었는데
// 재설치하지 않은 상태라, 테스트가 엉뚱한 assertion으로 실패한다.
import { readFileSync } from 'node:fs'

const read = (path) => {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return null
  }
}

if (read('node_modules/.pnpm/lock.yaml') !== read('pnpm-lock.yaml')) {
  console.error(
    'node_modules가 pnpm-lock.yaml과 다릅니다. `pnpm install --frozen-lockfile`을 실행한 뒤 다시 시도하세요.',
  )
  process.exit(1)
}
