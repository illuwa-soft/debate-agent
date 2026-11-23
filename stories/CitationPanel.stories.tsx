import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  CitationPanel,
  CitationMarks,
} from '../app/features/debate/CitationPanel'
import { withDebate } from './debate'

const meta = {
  component: CitationPanel,
  decorators: [withDebate],
} satisfies Meta<typeof CitationPanel>
export default meta
type Story = StoryObj<typeof meta>
export const Closed: Story = {}
export const Open: Story = { parameters: { scenario: 'source' } }
export const AdjacentCitations: Story = {
  parameters: { scenario: 'advice' },
  render: () => <CitationMarks sourceIds={['source-1', 'source-2']} />,
}
