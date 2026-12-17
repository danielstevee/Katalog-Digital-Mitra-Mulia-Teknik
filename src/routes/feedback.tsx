import { createFileRoute } from '@tanstack/react-router'
import FeedbackPengguna from '../features/feedback-pengguna/FeedbackPengguna'

export const Route = createFileRoute('/feedback')({
  component: RouteComponent,
})

function RouteComponent() {
  return <FeedbackPengguna />
}
