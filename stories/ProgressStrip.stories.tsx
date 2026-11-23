import type { Meta, StoryObj } from '@storybook/react-vite'
import { StopRoute, Elapsed } from '../app/features/debate/ProgressStrip'
import { withDebate } from './debate'

const meta = {
  title: 'ProgressStrip',
  component: StopRoute,
  decorators: [withDebate],
  args: { current: 0, onSelect: () => {} },
  render: (args) => (
    <>
      <StopRoute {...args} />
      <Elapsed />
    </>
  ),
} satisfies Meta<typeof StopRoute>
export default meta
type Story = StoryObj<typeof meta>
export const Waiting: Story = {}
export const Researching: Story = { parameters: { scenario: 'research' } }
export const Arrived: Story = { parameters: { scenario: 'complete' } }
