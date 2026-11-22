import type { Meta, StoryObj } from '@storybook/react-vite'
import { PrimaryButton } from '../app/components/ui/Button'
import { Icon } from '../app/components/ui/Icon'

const meta = {
  title: 'UI/PrimaryButton',
  component: PrimaryButton,
  args: {
    children: '다른 고민 나누기',
    className: 'mx-inset w-[calc(100%-7.8cqw)]',
  },
} satisfies Meta<typeof PrimaryButton>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithArrow: Story = {
  args: {
    children: (
      <>
        두 사람에게 털어놓기
        <Icon name="arrow" strokeWidth={2.6} className="size-[1.1em]" />
      </>
    ),
  },
}

export const Disabled: Story = {
  args: { ...WithArrow.args, disabled: true },
}
