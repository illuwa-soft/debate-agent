import type { Meta, StoryObj } from '@storybook/react-vite'
import { ArenaHeader, ArenaFooter } from '../app/features/debate/ArenaEditorial'
import { withDebate } from './debate'

const meta = {
  title: 'ArenaEditorial',
  component: ArenaHeader,
  decorators: [withDebate],
} satisfies Meta<typeof ArenaHeader>
export default meta
type Story = StoryObj<typeof meta>
export const Waiting: Story = {}
export const Researching: Story = { parameters: { scenario: 'research' } }
export const Arrived: Story = { parameters: { scenario: 'complete' } }
export const Footer: Story = { render: () => <ArenaFooter /> }
