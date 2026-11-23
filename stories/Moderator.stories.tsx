import type { Meta, StoryObj } from '@storybook/react-vite'
import { Moderator } from '../app/features/debate/Moderator'
import { withDebate } from './debate'

const meta = { component: Moderator, decorators: [withDebate] } satisfies Meta<
  typeof Moderator
>
export default meta
type Story = StoryObj<typeof meta>
export const Planning: Story = { parameters: { scenario: 'planning' } }
export const Searching: Story = { parameters: { scenario: 'search' } }
export const Researching: Story = { parameters: { scenario: 'research' } }
export const Complete: Story = { parameters: { scenario: 'complete' } }
export const Failed: Story = { parameters: { scenario: 'error' } }
