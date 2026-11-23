import type { Meta, StoryObj } from '@storybook/react-vite'
import { TopicForm, DebateError } from '../app/features/debate/TopicForm'
import { withDebate } from './debate'

const meta = {
  component: TopicForm,
  decorators: [withDebate],
  render: () => (
    <>
      <TopicForm />
      <DebateError />
    </>
  ),
} satisfies Meta<typeof TopicForm>
export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = {}
export const Draft: Story = { parameters: { scenario: 'draft' } }
export const Submitted: Story = { parameters: { scenario: 'research' } }
export const Limit: Story = { parameters: { scenario: 'limit' } }
export const Policy: Story = { parameters: { scenario: 'policy' } }
export const Conflict: Story = { parameters: { scenario: 'conflict' } }
export const Failed: Story = { parameters: { scenario: 'error' } }
