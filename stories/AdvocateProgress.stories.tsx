import type { Meta, StoryObj } from '@storybook/react-vite'
import { AdvocateProgress } from '../app/features/debate/AdvocateProgress'
import { withDebate } from './debate'

const meta = {
  component: AdvocateProgress,
  decorators: [withDebate],
  args: { side: 'A' },
} satisfies Meta<typeof AdvocateProgress>
export default meta
type Story = StoryObj<typeof meta>
export const Searching: Story = { parameters: { scenario: 'search' } }
export const Thinking: Story = { parameters: { scenario: 'research' } }
export const Arrived: Story = { parameters: { scenario: 'advice' } }
