import type { Meta, StoryObj } from '@storybook/react-vite'
import { DebateArena } from '../app/features/debate/DebateArena'
import { withDebate } from './debate'

const meta = {
  component: DebateArena,
  decorators: [withDebate],
  args: { current: 0, onCurrentChange: () => {} },
} satisfies Meta<typeof DebateArena>
export default meta
type Story = StoryObj<typeof meta>
export const Researching: Story = { parameters: { scenario: 'research' } }
export const BothAdvice: Story = { parameters: { scenario: 'advice' } }
export const Complete: Story = { parameters: { scenario: 'complete' } }
