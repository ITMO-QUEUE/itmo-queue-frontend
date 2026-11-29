import type { QueueDetail } from '../../../app/api/queues/queues.api.d'
import { UIQueueCard } from '../../../components/ui/UIQueueCard'

export interface TeacherQueueProps {
	queue: QueueDetail
	onOpenQueue: () => void
}

export const TeacherQueue = ( { queue, onOpenQueue }: TeacherQueueProps ) => {
	const isCompleted = queue.stage === 'finished'

	return (
		<UIQueueCard
			queue={ queue }
			onOpenQueue={ onOpenQueue }
			actionLabel={ isCompleted ? 'Открыть сеанс' : 'Управлять сеансом' }
			hideRegistrationStatus
		/>
	)
}
