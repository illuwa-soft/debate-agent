import type { Meta, StoryObj } from '@storybook/react-vite'
import { Icon, type IconName } from '../app/components/ui/Icon'

const names: IconName[] = ['arrow', 'chevron', 'close', 'external', 'check']

const meta = {
  title: 'UI/Icon',
  component: Icon,
  args: { name: 'arrow', className: 'size-6 text-ink', strokeWidth: 2.4 },
  argTypes: {
    name: { control: 'select', options: names },
  },
} satisfies Meta<typeof Icon>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const All: Story = {
  render: (args) => (
    <ul className="mx-inset flex gap-[4cqw] text-ink">
      {names.map((icon) => (
        <li key={icon} className="flex flex-col items-center gap-1 text-label">
          <Icon {...args} name={icon} />
          {icon}
        </li>
      ))}
    </ul>
  ),
}
