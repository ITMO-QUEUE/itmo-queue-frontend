import { useInfiniteQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Outlet, useNavigate, useParams } from 'react-router'
import { getMyQueues } from '../../app/api/queues/queues.api'
import type { QueueDetail } from '../../app/api/queues/queues.api.d'
import { Page } from '../../components/common/Page.tsx'
import { UIButton, UIButtonTone } from '../../components/ui/UIButton'
import { UISelect, type UISelectOption } from '../../components/ui/UISelect'
import { UITab } from '../../components/ui/UITab'
import { TeacherQueue } from '../../features/queue-teacher/components/TeacherQueue'

const TABS = [
	{
		id: 'current',
		label: 'Текущие',
		subtitle: 'Все сеансы, в которых вы назначены преподавателем'
	},
	{
		id: 'archive',
		label: 'Завершённые',
		subtitle: 'Завершённые доступные вам сеансы'
	}
]

const STAGE_LABELS: Record<
	Exclude< QueueDetail[ 'stage' ], 'finished' >,
	string
> = {
	preliminary: 'Предварительная запись',
	active: 'Активная защита'
}

const dateFormatter = new Intl.DateTimeFormat( 'ru-RU', {
	day: 'numeric',
	month: 'long',
	year: 'numeric'
} )

const dateKey = ( date: Date ) =>
	`${ date.getFullYear() }-${ date.getMonth() + 1 }-${ date.getDate() }`

const resetOption = { value: '', label: 'Сбросить фильтр' }

const STAGES: UISelectOption[] = [
	...Object.entries( STAGE_LABELS ).map( ( [ value, label ] ) => ( {
		value,
		label
	} ) ),
	resetOption
]

const PAGE_SIZE = 50

export const TeacherQueuesPage = () => {
	const navigate = useNavigate()
	const { queueId } = useParams()
	const [ activeTab, setActiveTab ] = useState( 'current' )
	const [ subject, setSubject ] = useState( '' )
	const [ stage, setStage ] = useState( '' )
	const [ date, setDate ] = useState( '' )

	const {
		data,
		isPending,
		isFetching,
		isError,
		isFetchNextPageError,
		hasNextPage,
		fetchNextPage,
		refetch
	} = useInfiniteQuery( {
		queryKey: [ 'teacher', 'my-queues' ],
		queryFn: ( { pageParam } ) =>
			getMyQueues( { limit: PAGE_SIZE, offset: pageParam } ),
		initialPageParam: 0,
		getNextPageParam: ( lastPage, _pages, lastOffset ) =>
			lastPage.length === PAGE_SIZE ? lastOffset + lastPage.length : undefined,
		enabled: ! queueId
	} )

	// Фильтры локальные: догружаем все страницы, показывая полученные сразу.
	useEffect( () => {
		if ( ! queueId && hasNextPage && ! isFetching && ! isError ) {
			void fetchNextPage()
		}
	}, [ queueId, hasNextPage, isFetching, isError, fetchNextPage ] )

	const loadedQueues = Array.from(
		new Map(
			( data?.pages.flat() ?? [] ).map( queue => [ queue.id, queue ] )
		).values()
	)

	const subjects: UISelectOption[] = [
		...Array.from(
			new Set( loadedQueues.map( queue => queue.discipline_name ) ),
			discipline => ( { value: discipline, label: discipline } )
		),
		resetOption
	]

	const dates: UISelectOption[] = [
		...Array.from(
			new Map(
				[ ...loadedQueues ]
					.sort(
						( a, b ) =>
							new Date( a.planned_start ).getTime() -
							new Date( b.planned_start ).getTime()
					)
					.map( queue => {
						const start = new Date( queue.planned_start )
						return [
							dateKey( start ),
							{
								value: dateKey( start ),
								label: dateFormatter.format( start )
							}
						]
					} )
			).values()
		),
		resetOption
	]

	const queues = [ ...loadedQueues ]
		.filter(
			queue => ( queue.stage === 'finished' ) === ( activeTab === 'archive' )
		)
		.sort(
			( a, b ) =>
				new Date( a.planned_start ).getTime() -
				new Date( b.planned_start ).getTime()
		)

	const visibleQueues =
		activeTab === 'archive'
			? queues
			: queues.filter(
					queue =>
						( ! subject || queue.discipline_name === subject ) &&
						( ! date || dateKey( new Date( queue.planned_start ) ) === date ) &&
						( ! stage || queue.stage === stage )
				)

	const searchParams = [
		{
			id: 'discipline',
			label: 'Дисциплина',
			options: subjects,
			value: subject,
			onChange: setSubject
		},
		{
			id: 'date',
			label: 'Дата',
			options: dates,
			value: date,
			onChange: setDate
		},
		{
			id: 'stage',
			label: 'Этап сеанса',
			options: STAGES,
			value: stage,
			onChange: setStage
		}
	]

	if ( queueId ) return <Outlet />

	return (
		<Page
			title='Мои очереди'
			subtitle={ TABS.find( tab => tab.id === activeTab )?.subtitle }
			sidebutton='create-queue'
		>
			<div className='flex flex-wrap gap-2'>
				{ TABS.map( tab => (
					<UITab
						key={ tab.id }
						label={ tab.label }
						active={ activeTab === tab.id }
						onClick={ () => {
							setActiveTab( tab.id )
							setStage( '' )
						} }
					/>
				) ) }
			</div>

			{ activeTab === 'current' && (
				<div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
					{ searchParams.map( param => (
						<UISelect
							key={ param.id }
							label={ param.label }
							value={ param.value }
							options={ param.options }
							placeholder='Все'
							onChange={ param.onChange }
							fullWidth
						/>
					) ) }
				</div>
			) }

			<div
				className='flex flex-col gap-7 font-nunito'
				aria-live='polite'
			>
				{ ( isPending || isFetching || ( hasNextPage && ! isError ) ) && (
					<p
						role='status'
						className='text-text-secondary'
					>
						Загрузка очередей…
					</p>
				) }
				{ isError && (
					<div
						role='alert'
						className='rounded-card bg-bg-surface p-6'
					>
						<p className='mb-3 text-text-secondary'>
							{ data
								? 'Не удалось обновить или загрузить остальные очереди.'
								: 'Не удалось загрузить очереди.' }
						</p>
						<UIButton
							label='Повторить'
							tone={ UIButtonTone.SECONDARY }
							loading={ isFetching }
							onClick={ () => {
								void ( isFetchNextPageError ? fetchNextPage() : refetch() )
							} }
						/>
					</div>
				) }

				{ visibleQueues.map( queue => (
					<TeacherQueue
						key={ queue.id }
						queue={ queue }
						onOpenQueue={ () => navigate( `/teacher/queues/${ queue.id }` ) }
					/>
				) ) }
				{ ! isPending &&
					! isFetching &&
					! isError &&
					! hasNextPage &&
					visibleQueues.length === 0 && (
						<p className='rounded-card bg-bg-surface p-6 text-text-secondary'>
							Сеансов по выбранным фильтрам не найдено.
						</p>
					) }
			</div>
		</Page>
	)
}
