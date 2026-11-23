import type { Meta, StoryObj } from '@storybook/react-vite'
import { ArgumentCard } from '../app/features/debate/ArgumentCard'
import { withDebate } from './debate'

const meta: Meta<typeof ArgumentCard> = {
  component: ArgumentCard,
  decorators: [
    withDebate,
    (Story) => (
      <ol>
        <Story />
      </ol>
    ),
  ],
  args: { side: 'A', index: 0 },
  parameters: { scenario: 'advice' },
}
export default meta
type Story = StoryObj<typeof meta>
export const Cited: Story = {}
export const Uncited: Story = { args: { index: 2 } }
