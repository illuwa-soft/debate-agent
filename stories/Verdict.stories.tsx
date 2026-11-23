import type { Meta, StoryObj } from '@storybook/react-vite'
import { Verdict } from '../app/features/debate/Verdict'
import { withDebate } from './debate'

const meta = { component: Verdict, decorators: [withDebate] } satisfies Meta<
  typeof Verdict
>
export default meta
type Story = StoryObj<typeof meta>
export const Waiting: Story = {}
export const Complete: Story = { parameters: { scenario: 'complete' } }
