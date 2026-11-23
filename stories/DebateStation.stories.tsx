import type { Meta, StoryObj } from '@storybook/react-vite'
import { DebateStation } from '../app/features/debate/DebateStation'
import { withDebate } from './debate'

const meta = {
  component: DebateStation,
  decorators: [withDebate],
} satisfies Meta<typeof DebateStation>
export default meta
type Story = StoryObj<typeof meta>
export const Input: Story = {}
export const Draft: Story = { parameters: { scenario: 'draft' } }
export const Planning: Story = { parameters: { scenario: 'planning' } }
export const Searching: Story = { parameters: { scenario: 'search' } }
export const Researching: Story = { parameters: { scenario: 'research' } }
export const BothAdvice: Story = { parameters: { scenario: 'advice' } }
export const Complete: Story = { parameters: { scenario: 'complete' } }
export const Source: Story = { parameters: { scenario: 'source' } }
export const Limit: Story = { parameters: { scenario: 'limit' } }
export const Policy: Story = { parameters: { scenario: 'policy' } }
export const Conflict: Story = { parameters: { scenario: 'conflict' } }
export const Failed: Story = { parameters: { scenario: 'error' } }
