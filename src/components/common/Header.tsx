import { Bell, UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useAuthStore } from '../../stores/useAuthStore'
import { UIButton, UIButtonTone } from '../ui/UIButton'

export const HeaderTitleWildcardDictionary: Record< string, string > = {
	'/student/me/queues': 'Мои записи',
	'/student/queues': 'Найти очередь',
	'/student/queues/*': 'Очередь на защиту',
	'*/history': 'История',
	'*/profile': 'Профиль',
	'/teacher/queues': 'Мои очереди',
	'/teacher/queues/*': 'Управление сеансом',
	'/admin/users/create': 'Пользователи / Создание аккаунта',
	'/admin/users': 'Пользователи'
}

const getHeaderTitle = ( pathname: string ): string => {
	const cleanPath =
		pathname.length > 1 ? pathname.replace( /\/+$/, '' ) : pathname

	const sortedEntries = Object.entries( HeaderTitleWildcardDictionary ).sort(
		( [ patternA ], [ patternB ] ) => patternB.length - patternA.length
	)

	for ( const [ pattern, title ] of sortedEntries ) {
		const regexPattern =
			'^' +
			pattern.replace( /[.+?^${}()|[\]\\]/g, '\\$&' ).replace( /\*/g, '.*' ) +
			'$'

		if ( new RegExp( regexPattern ).test( cleanPath ) ) {
			return title
		}
	}

	return ''
}

const TRAILING_SLASHES = /\/+$/
export const Header = () => {
	const user = useAuthStore( state => state.user )
	const { pathname } = useLocation()

	const title = getHeaderTitle( pathname )
	const profilePath = user?.role
		? `/${ user.role }/profile`
		: '/student/profile'

	return (
		<div className='flex w-full items-center justify-between gap-4 bg-bg-surface px-6 py-4 text-text-primary'>
			<span className='text-subheading'>{ title }</span>

			<div className='flex shrink-0 items-center gap-6'>
				<UIButton
					label='Уведомления'
					tone={ UIButtonTone.GHOST }
					icon={
						<Bell
							size={ 20 }
							aria-hidden='true'
						/>
					}
					iconOnly
				/>

				<Link
					to={ profilePath }
					className='flex items-center gap-2 text-label'
				>
					<UserRound
						size={ 20 }
						aria-hidden='true'
					/>
					Профиль
				</Link>
			</div>
		</div>
	)
}
