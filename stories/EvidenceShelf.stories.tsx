import type { Meta, StoryObj } from '@storybook/react-vite'
import { EvidenceShelf } from '../app/features/debate/EvidenceShelf'
import { withDebate } from './debate'

const meta = {
  component: EvidenceShelf,
  decorators: [withDebate],
} satisfies Meta<typeof EvidenceShelf>
export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = {}
export const Sources: Story = { parameters: { scenario: 'research' } }
