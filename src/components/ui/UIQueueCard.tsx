import { useQuery } from '@tanstack/react-query'
import { getWorksByDiscipline } from '@/app/api/academic/academic.api'
import type { DisciplineWork } from '../../app/api/academic/academic.api.d'
import type { QueueDetail } from '../../app/api/queues/queues.api.d'
import { tw } from '../../libs/utils'
import { UIButton, UIButtonTone } from './UIButton'

export type UIQueueCardProps = {
	queue: QueueDetail

	isNearest?: boolean
	isMoveUsed?: boolean

	onOpenQueue: () => void
	actionLabel?: string
	hideRegistrationStatus?: boolean
}

const dateFormatter = new Intl.DateTimeFormat( 'ru-RU', {
	day: 'numeric',
	month: 'long'
} )

const timeFormatter = new Intl.DateTimeFormat( 'ru-RU', {
	hour: '2-digit',
	minute: '2-digit'
} )

const LAB_PREFIX = /^Лабораторная работа №\s*/iu

const stageLabels: Record< QueueDetail[ 'stage' ], string > = {
	preliminary: 'Предварительная запись',
	active: 'Активная защита',
	finished: 'Защита завершена'
}

const formatAvailableWorks = (
	sessionWorks: QueueDetail[ 'works' ],
	disciplineWorks?: DisciplineWork[]
): string => {
	if ( sessionWorks.length === 0 ) return ''

	const worksMap = new Map(
		( disciplineWorks ?? [] ).map( work => [ work.id, work ] )
	)

	const sortedWorks = [ ...sessionWorks ].sort( ( a, b ) => {
		const orderA = a.priority ?? worksMap.get( a.work_id )?.order_no ?? 0
		const orderB = b.priority ?? worksMap.get( b.work_id )?.order_no ?? 0
		return orderA - orderB
	} )

	const formatted = sortedWorks.map( ( sessionWork, index ) => {
		const catalogWork = worksMap.get( sessionWork.work_id )
		const rawTitle = catalogWork?.title ?? `ЛР № ${ index + 1 }`
		return rawTitle.replace( LAB_PREFIX, 'ЛР № ' )
	} )

	if ( formatted.length === 1 ) {
		return `Доступна ${ formatted[ 0 ] }`
	}

	const last = formatted.pop()
	return `Доступны ${ formatted.join( ', ' ) } и ${ last }`
}

const pluralizeWorks = ( count: number ): string => {
	const mod10 = count % 10
	const mod100 = count % 100

	if ( mod10 === 1 && mod100 !== 11 ) return `${ count } работа`
	if ( mod10 >= 2 && mod10 <= 4 && ( mod100 < 12 || mod100 > 14 ) ) {
		return `${ count } работы`
	}
	return `${ count } работ`
}

export const UIQueueCard = ( {
	queue,
	onOpenQueue,
	actionLabel = 'Открыть очередь',
	hideRegistrationStatus = false
}: UIQueueCardProps ) => {
	const { data: disciplineWorks } = useQuery( {
		queryKey: [ 'discipline-works', queue.discipline_id ],
		queryFn: ( { signal } ) =>
			getWorksByDiscipline( queue.discipline_id, signal ),
		enabled: Boolean( queue.discipline_id ) && queue.works.length > 0,
		staleTime: 5 * 60 * 1000
	} )

	const start = new Date( queue.planned_start )
	const end = new Date( queue.planned_end )

	const isRegistered = Boolean( queue.my_entry )
	const enrolledWorksCount = queue.my_entry?.works.length ?? 0
	const enrolledStudentsCount = queue.students.length

	const teachersList = queue.teachers
		.map( teacher => teacher.name )
		.join( ' · ' )
	const availableWorksText = formatAvailableWorks(
		queue.works,
		disciplineWorks
	)

	const statsParts: string[] = []

	if ( ! hideRegistrationStatus ) {
		statsParts.push( isRegistered ? 'Вы записаны' : 'Вы не записаны' )
		if ( isRegistered && enrolledWorksCount > 0 ) {
			statsParts.push( pluralizeWorks( enrolledWorksCount ) )
		}
	}

	if ( queue.quota !== null ) {
		statsParts.push( `квота ${ queue.quota }` )
	}

	statsParts.push( `записаны ${ enrolledStudentsCount }` )

	// Делаем первую букву заглавной, если строка начинается с «квота» или «записаны»
	if ( statsParts.length > 0 ) {
		statsParts[ 0 ] =
			statsParts[ 0 ].charAt( 0 ).toUpperCase() + statsParts[ 0 ].slice( 1 )
	}

	const cardClassName = tw(
		'flex flex-col gap-3',
		'rounded-card p-6',
		'border-l-4 border-action-primary',
		'bg-bg-surface font-nunito text-text-primary'
	)

	return (
		<article className={ cardClassName }>
			<div className='flex flex-wrap items-center justify-between gap-2 text-label'>
				<span className='font-semibold'>
					{ queue.stage === 'finished'
						? 'Завершённая защита'
						: queue.stage === 'active'
							? 'Следующая защита'
							: 'Предстоящая защита' }
				</span>

				<div className='flex flex-wrap items-center gap-4'>
					<span
						className={
							queue.stage === 'active'
								? 'text-status-success'
								: queue.stage === 'preliminary'
									? 'text-action-primary'
									: 'text-text-secondary'
						}
					>
						<span aria-hidden='true'>● </span>
						{ stageLabels[ queue.stage ] }
					</span>

					<span
						className={
							queue.registration_open
								? 'text-status-success'
								: 'text-text-secondary'
						}
					>
						<span aria-hidden='true'>● </span>
						{ queue.registration_open ? 'Запись открыта' : 'Запись закрыта' }
					</span>
				</div>
			</div>

			<h3 className='text-section'>{ queue.discipline_name }</h3>

			{ availableWorksText && (
				<p className='text-label'>{ availableWorksText }</p>
			) }

			<p className='text-body'>{ statsParts.join( ' · ' ) }</p>

			<div className='flex flex-col gap-1 text-small text-text-secondary'>
				<p>
					<span className='text-subheading text-text-primary'>
						{ dateFormatter.format( start ) } ·{ ' ' }
						{ timeFormatter.format( start ) }–{ timeFormatter.format( end ) }
					</span>
					{ queue.location && (
						<span>
							{ ' · ' }
							{ queue.location.startsWith( 'http' ) ? (
								<a
									href={ queue.location }
									target='_blank'
									rel='noopener noreferrer'
									className='underline hover:text-text-primary'
								>
									Онлайн-встреча
								</a>
							) : (
								queue.location
							) }
						</span>
					) }
				</p>

				{ teachersList && <p>Преподаватели сеанса: { teachersList }</p> }
			</div>

			<div className='mt-1 w-full sm:w-56'>
				<UIButton
					tone={ UIButtonTone.PRIMARY }
					label={ actionLabel }
					onClick={ onOpenQueue }
					fullWidth
				/>
			</div>

			<p className='text-caption text-text-secondary'>
				Каждая работа занимает отдельное место; порядок — по приоритету.
			</p>
		</article>
	)
}
