import type { Meta, StoryObj } from '@storybook/react-vite'
import { CounselorFigure, CounselorTag } from '../app/features/debate/Counselor'

const meta = {
  title: 'Counselor',
  component: CounselorFigure,
  args: { side: 'A', className: 'block w-40' },
  render: (args) => (
    <>
      <CounselorFigure {...args} />
      <CounselorTag side={args.side} />
    </>
  ),
} satisfies Meta<typeof CounselorFigure>
export default meta
type Story = StoryObj<typeof meta>
export const Capybara: Story = {}
export const Otter: Story = { args: { side: 'B' } }
