import { __ } from '@wordpress/i18n';
import { useSelect } from '@wordpress/data';
import { InspectorControls, useBlockProps } from '@wordpress/block-editor';
import { PanelBody, Placeholder } from '@wordpress/components';
import PostPicker from './components/PostPicker';

export default function Edit( { attributes, setAttributes } ) {
	const { postId } = attributes;
	const blockProps = useBlockProps();

	const post = useSelect(
		( select ) => {
			if ( ! postId ) return null;
			return select( 'core' ).getEntityRecord( 'postType', 'post', postId );
		},
		[ postId ]
	);

	let body = null;

	if ( ! postId ) {
		// No selection yet.
		body = (
			<Placeholder
				label={ __( 'DMG Post Link', 'dmg-post-link' ) }
				instructions={ __( 'Pick a post from the sidebar to insert a “Read More” link.', 'dmg-post-link' ) }
			/>
		);
	} else if ( post ) {
		// Valid selection.
		body = (
			<p className="dmg-read-more">
				{ __( 'Read More:', 'dmg-post-link' ) }{' '}
				<a
					href={ post.link || '#' }
					onClick={ (e) => e.preventDefault() }
					aria-label={
						post.title?.rendered
							? `${ __( 'Read more about', 'dmg-post-link' ) } ${ post.title.rendered }`
							: __( 'Read more', 'dmg-post-link' )
					}
				>
					{ post.title?.rendered || __( '(untitled)', 'dmg-post-link' ) }
				</a>
			</p>
		);
	} else {
		// Selected ID but the record isn't available/published.
		body = (
			<Placeholder
				label={ __( 'DMG Post Link', 'dmg-post-link' ) }
				instructions={ __( 'Selected post not found or not published.', 'dmg-post-link' ) }
			/>
		);
	}

	return (
		<div { ...blockProps }>
			<InspectorControls>
				<PanelBody title={ __( 'Choose a Post', 'dmg-post-link' ) } initialOpen={ true }>
					<PostPicker
						value={ postId }
						onChange={ ( id ) => setAttributes( { postId: id } ) }
					/>
				</PanelBody>
			</InspectorControls>

			{ body }
		</div>
	);
}
