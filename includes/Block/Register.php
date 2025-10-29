<?php
declare(strict_types=1);

namespace DMG\PostLink\Block;

defined( 'ABSPATH' ) || exit;

final class Register {

	/**
	 * Register the block via block.json with a render callback.
	 */
	public function register(): void {
		register_block_type(
			__DIR__ . '/../../',
			[
				'render_callback' => [ $this, 'render' ],
			]
		);
	}

	/**
	 * Generate a cache key for a given post ID.
	 *
	 * @param int $post_id Post ID.
	 * @return string
	 */
	private function cache_key( int $post_id ): string {
		// Include post modified time to make keys unique across edits.
		$modified = get_post_field( 'post_modified_gmt', $post_id );
		return "dmg_pl_html:{$post_id}:{$modified}";
	}

	/**
	 * Server-side rendering.
	 *
	 * @param array  $attributes Block attributes.
	 * @param string $content    Block content.
	 * @param object $block      WP_Block instance.
	 * @return string
	 */
	public function render( array $attributes, string $content, $block ): string {
		$post_id = isset( $attributes['postId'] ) ? (int) $attributes['postId'] : 0;
		if ( ! $post_id ) {
			return '';
		}

		$key   = $this->cache_key( $post_id );
		$group = 'dmg_post_link';

		$cached = wp_cache_get( $key, $group );
		if ( false !== $cached ) {
			return $cached;
		}

		$post = get_post( $post_id );
		if ( ! $post || 'publish' !== $post->post_status ) {
			return '';
		}

		// Prefix text - filterable.
		$prefix_text = apply_filters(
			'dmg_post_link_prefix_text',
			__( 'Read More:', 'dmg-post-link' ),
			$post_id
		);

		// Paragraph CSS class - filterable.
		$paragraph_class = apply_filters(
			'dmg_post_link_paragraph_class',
			'dmg-read-more',
			$post_id
		);

		// Accessible aria-label for the anchor.
		$title_plain = (string) get_the_title( $post );
		$default_aria = sprintf(
			/* translators: %s: Post title. */
			__( 'Read more about %s', 'dmg-post-link' ),
			$title_plain
		);
		$aria_label = apply_filters(
			'dmg_post_link_aria_label',
			$default_aria,
			$post_id,
			$title_plain
		);

		// Build HTML.
		$html = sprintf(
			'<p class="%1$s">%2$s <a href="%3$s" aria-label="%4$s">%5$s</a></p>',
			esc_attr( $paragraph_class ),
			esc_html( (string) $prefix_text ),
			esc_url( get_permalink( $post ) ),
			esc_attr( $aria_label ),
			esc_html( $title_plain )
		);

		// Store for reuse.
		wp_cache_set( $key, $html, $group );

		return $html;
	}

}
