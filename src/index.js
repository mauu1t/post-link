import { registerBlockType } from '@wordpress/blocks';
import Edit from './edit';

registerBlockType('dmg/post-link', {
	edit: Edit,
	save: () => null, // rendered in PHP
});
