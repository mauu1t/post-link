import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useMemo, useState } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import {
	BaseControl,
	TextControl,
	Button,
	Spinner,
} from '@wordpress/components';

const PER_PAGE = 10;
const DEBOUNCE_MS = 300;

export default function PostPicker( { value, onChange } ) {
	const [ input, setInput ] = useState( '' );
	const [ search, setSearch ] = useState( '' );
	const [ page, setPage ] = useState( 1 );

	useEffect( () => {
		const t = setTimeout( () => setSearch( input ), Math.max( 0, DEBOUNCE_MS ) );
		return () => clearTimeout( t );
	}, [ input, DEBOUNCE_MS ] );

	const trimmed = (search || '').trim();
	const isNumericId = useMemo( () => /^\d+$/.test( trimmed ), [ trimmed ] );
	const numericId   = useMemo( () => ( isNumericId ? parseInt( trimmed, 10 ) : null ), [ isNumericId, trimmed ] );

	// Fetch the currently selected post.
	const { selectedPost, isResolvingSelected } = useSelect(
		( select ) => {
			if ( ! value ) return { selectedPost: null, isResolvingSelected: false };
			const core = select( 'core' );
			const rec  = core.getEntityRecord( 'postType', 'post', value );
			const res  = core.isResolving( 'core', 'getEntityRecord', [ 'postType', 'post', value ] );
			return { selectedPost: rec, isResolvingSelected: res };
		},
		[ value ]
	);

	// Build REST query for text search
	const query = useMemo( () => {
		const base = {
			per_page: PER_PAGE,
			page,
			order: 'desc',
			orderby: 'date',
			status: 'publish',
			_fields: 'id,title,link',
		};
		if ( trimmed && ! isNumericId ) {
			base.search = trimmed;
		}
		return base;
	}, [ trimmed, isNumericId, page ] );

	// Fetch paginated list for text search
	const { list, isResolvingList, totalPages } = useSelect(
		( select ) => {
			if ( isNumericId ) {
				return { list: [], isResolvingList: false, totalPages: 1 };
			}
			const core = select( 'core' );
			const records   = core.getEntityRecords( 'postType', 'post', query );
			const resolving = core.isResolving( 'core', 'getEntityRecords', [ 'postType', 'post', query ] );
			const tPages    = core.getEntityRecordsTotalPages?.( 'postType', 'post', query );
			return {
				list: records,
				isResolvingList: resolving,
				totalPages: Number.isFinite( tPages ) && tPages > 0 ? tPages : 1,
			};
		},
		[ query, isNumericId ]
	);

	// If the input is a numeric ID, fetch that exact post
	const { idHit, isResolvingId } = useSelect(
		( select ) => {
			if ( ! numericId ) return { idHit: null, isResolvingId: false };
			const core = select( 'core' );
			const record    = core.getEntityRecord( 'postType', 'post', numericId );
			const resolving = core.isResolving( 'core', 'getEntityRecord', [ 'postType', 'post', numericId ] );
			return { idHit: record, isResolvingId: resolving };
		},
		[ numericId ]
	);

	// Reset pagination on search change
	useEffect( () => { setPage( 1 ); }, [ trimmed ] );

	return (
		<div>
			{/* Selected post indicator */}
			{ !! value && (
				<div style={ { marginBottom: 12, padding: 8, border: '1px solid #e2e2e2', borderRadius: 4, background: '#fbfbfb' } }>
					<strong>{ __( 'Currently selected:', 'dmg-post-link' ) }</strong>{' '}
					{ isResolvingSelected && <Spinner /> }
					{ ! isResolvingSelected && (
						<span>
							{ selectedPost
								? ( selectedPost.title?.rendered || __( '(untitled)', 'dmg-post-link' ) )
								: sprintf( __( 'ID %d', 'dmg-post-link' ), value )
							}
						</span>
					) }
				</div>
			) }

			{/* Search control */}
			<BaseControl
				label={ __( 'Search posts', 'dmg-post-link' ) }
				help={ __( 'Type text to search, or enter a numeric Post ID to target a specific post.', 'dmg-post-link' ) }
			>
				<TextControl
					value={ input }
					onChange={ ( v ) => setInput( v ) }
					placeholder={ __( 'e.g. “Breaking news” or “12345”', 'dmg-post-link' ) }
				/>
			</BaseControl>

			{/* Numeric ID mode */}
			{ isNumericId && (
				<>
					{ isResolvingId && <Spinner /> }

					{ ! isResolvingId && idHit && (
						<div style={ { marginTop: 8, padding: 8, border: '1px solid #ddd', borderRadius: 4 } }>
							<strong>{ idHit.title?.rendered || __( '(untitled)', 'dmg-post-link' ) }</strong>
							<div style={ { marginTop: 6 } }>
								<Button
									style={ { whiteSpace: 'normal', height: 'auto' } }
									variant={ value === idHit.id ? 'primary' : 'secondary' }
									onClick={ () => onChange( idHit.id ) }
									aria-label={ sprintf(
										/* translators: %s: Post title. */
										__( 'Use post %s', 'dmg-post-link' ),
										idHit.title?.rendered || __( '(untitled)', 'dmg-post-link' )
									) }
								>
									{ __( 'Use this post', 'dmg-post-link' ) }
								</Button>
							</div>
						</div>
					) }

					{ ! isResolvingId && ! idHit && numericId && (
						<p style={ { marginTop: 8 } }>
							{ sprintf(
								/* translators: %d: Post ID. */
								__( 'No post with ID %d found.', 'dmg-post-link' ),
								numericId
							) }
						</p>
					) }
				</>
			) }

			{/* Text search mode */}
			{ ! isNumericId && (
				<>
					{ isResolvingList && <Spinner /> }

					{ Array.isArray( list ) && list.length > 0 && (
						<>
							<ul style={ { margin: 0, padding: 0, maxHeight: 260, overflowY: 'auto' } }>
								{ list.map( ( p ) => (
									<li key={ p.id } style={ { marginBottom: 6 } }>
										<Button
											style={ { whiteSpace: 'normal', height: 'auto' } }
											variant={ value === p.id ? 'primary' : 'secondary' }
											onClick={ () => onChange( p.id ) }
											aria-label={ sprintf(
												/* translators: %s: Post title. */
												__( 'Use post %s', 'dmg-post-link' ),
												p.title?.rendered || __( '(untitled)', 'dmg-post-link' )
											) }
										>
											{ p.title?.rendered || __( '(untitled)', 'dmg-post-link' ) }
										</Button>
									</li>
								) ) }
							</ul>

							{/* Pagination */}
							{ totalPages > 1 && (
								<div style={ { display: 'flex', gap: 8, marginTop: 10 } }>
									<Button
										disabled={ page <= 1 }
										onClick={ () => setPage( ( n ) => Math.max( 1, n - 1 ) ) }
									>
										{ __( 'Previous', 'dmg-post-link' ) }
									</Button>
									<span style={ { alignSelf: 'center' } }>
										{ __( 'Page', 'dmg-post-link' ) } { page } { __( 'of', 'dmg-post-link' ) } { totalPages }
									</span>
									<Button
										disabled={ page >= totalPages }
										onClick={ () => setPage( ( n ) => n + 1 ) }
									>
										{ __( 'Next', 'dmg-post-link' ) }
									</Button>
								</div>
							) }
						</>
					) }

					{ Array.isArray( list ) && list.length === 0 && ! isResolvingList && (
						<p>{ __( 'No results.', 'dmg-post-link' ) }</p>
					) }
				</>
			) }
		</div>
	);
}
