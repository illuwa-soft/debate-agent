import type { Meta, StoryObj } from '@storybook/react-vite'
import { AdvocateCard } from '../app/features/debate/AdvocateCard'
import { withDebate } from './debate'

const meta = {
  component: AdvocateCard,
  decorators: [withDebate],
  args: { side: 'A' },
} satisfies Meta<typeof AdvocateCard>
export default meta
type Story = StoryObj<typeof meta>
export const Waiting: Story = {}
export const Thinking: Story = { parameters: { scenario: 'research' } }
export const AdviceA: Story = { parameters: { scenario: 'advice' } }
export const AdviceB: Story = {
  args: { side: 'B' },
  parameters: { scenario: 'advice' },
}
