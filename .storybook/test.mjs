import { spawnSync } from 'node:child_process'
import { locales } from '../app/i18n/locale.ts'

for (const locale of locales) {
  console.log(`\nStorybook + axe: ${locale}`)
  const result = spawnSync(
    'pnpm',
    ['exec', 'vitest', 'run', '--project', 'storybook'],
    {
      stdio: 'inherit',
      env: { ...process.env, STORYBOOK_LOCALE: locale },
    },
  )
  if (result.status !== 0) process.exit(result.status ?? 1)
}
