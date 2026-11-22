import type { Meta, StoryObj } from '@storybook/react-vite'
import { Panel } from '../app/components/ui/Panel'

const meta = {
  title: 'UI/Panel',
  component: Panel,
  args: {
    as: 'p',
    className: 'text-reading leading-relaxed text-ink-soft',
    children:
      '두 상담사의 조언이 모두 도착하면, 이 정류장에서 함께 다음 한 걸음을 정리해요.',
  },
  argTypes: {
    as: { control: 'inline-radio', options: ['div', 'section', 'p'] },
    tone: { control: 'inline-radio', options: ['default', 'alert'] },
  },
} satisfies Meta<typeof Panel>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Alert: Story = {
  args: {
    as: 'div',
    role: 'alert',
    tone: 'alert',
    className: '',
    children: (
      <>
        <p className="text-[max(16px,4.3cqw)] font-extrabold text-alert">
          상담을 잠시 이어가지 못했어요
        </p>
        <p className="mt-[1.6cqw] text-[max(14px,3.6cqw)] leading-relaxed text-ink">
          이미 도착한 조언은 그대로 남아 있어요.
        </p>
      </>
    ),
  },
}
