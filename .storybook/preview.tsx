import type { Preview } from '@storybook/react-vite'
import '../app/app.css'

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  // 앱의 기둥처럼 cqw가 390px 라이트박스 너비를 기준으로 계산됩니다.
  // Mirrors the station column so cqw resolves against a 390px lightbox face.
  decorators: [
    (Story) => (
      <div
        style={{
          containerType: 'inline-size',
          width: 390,
          padding: '24px 0',
          background: 'var(--color-box)',
          color: 'var(--color-ink)',
        }}
      >
        <Story />
      </div>
    ),
  ],
}

export default preview
