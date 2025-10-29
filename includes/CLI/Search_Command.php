<?php
declare(strict_types=1);

namespace DMG\PostLink\CLI;

use WP_CLI;
use WP_Query;

defined( 'ABSPATH' ) || exit;

final class Search_Command {

	/**
	 * Search posts within a date range containing the dmg/post-link block.
	 *
	 * ## OPTIONS
	 *
	 * [--date-before=<Y-m-d>]
	 * : Exclusive. Default: today (UTC).
	 *
	 * [--date-after=<Y-m-d>]
	 * : Inclusive. Default: 30 days ago (UTC).
	 *
	 * [--post-type=<type>]
	 * : Post type to search. Default: post.
	 *
	 * [--chunk-size=<n>]
	 * : Posts per query page. Default: 5000. Minimum: 100.
	 *
	 * ## EXAMPLES
	 *   wp dmg-read-more search
	 *   wp dmg-read-more search --date-after=2025-10-01 --date-before=2025-10-28
	 *   wp dmg-read-more search --post-type=article --chunk-size=20000
	 */
	public static function search( $args, $assoc_args ): void {
		$post_type  = isset( $assoc_args['post-type'] ) ? sanitize_key( (string) $assoc_args['post-type'] ) : 'post';
		$chunk_size = isset( $assoc_args['chunk-size'] ) ? max( 100, (int) $assoc_args['chunk-size'] ) : 5000;

		$today      = gmdate( 'Y-m-d' );
		$before_str = isset( $assoc_args['date-before'] ) ? (string) $assoc_args['date-before'] : $today;
		$after_str  = isset( $assoc_args['date-after'] ) ? (string) $assoc_args['date-after']  : gmdate( 'Y-m-d', strtotime( '-30 days' ) );

		$before = gmdate( 'Y-m-d 00:00:00', strtotime( $before_str ) );
		$after  = gmdate( 'Y-m-d 00:00:00', strtotime( $after_str ) );

		if ( $after >= $before ) {
			WP_CLI::warning( 'Invalid date range: date-after must be before date-before.' );
			return;
		}

		$args_q = [
			'post_type'              => $post_type,
			'post_status'            => 'publish',
			'orderby'                => [ 'date' => 'ASC', 'ID' => 'ASC' ],
			'posts_per_page'         => $chunk_size,
			'update_post_meta_cache' => false,
			'update_post_term_cache' => false,
			'cache_results'          => false,
			'date_query'             => [
				[
					'column'    => 'post_date_gmt',
					'after'     => $after,   // inclusive below
					'inclusive' => true,
				],
				[
					'column'    => 'post_date_gmt',
					'before'    => $before,  // exclusive below
					'inclusive' => false,
				],
			],
		];

		$marker    = 'wp:dmg/post-link'; // Block comment marker.
		$paged     = 1;
		$found_any = false;

		// Disable time limit if possible.
		if ( function_exists( 'set_time_limit' ) ) {
			@set_time_limit( 0 );
		}

		WP_CLI::log( sprintf(
			'Scanning %s from %s (inclusive) to %s (exclusive) in chunks of %d…',
			$post_type,
			substr( $after, 0, 10 ),
			substr( $before, 0, 10 ),
			$chunk_size
		) );

		do {
			$q = new WP_Query( $args_q + [ 'paged' => $paged ] );

			if ( ! $q->have_posts() ) {
				if ( $paged === 1 ) {
					WP_CLI::log( 'No posts found in date range.' );
				}
				break;
			}

			foreach ( $q->posts as $post_obj ) {
				$content = (string) $post_obj->post_content;
				if ( $content === '' ) {
					continue;
				}

				if ( strpos( $content, $marker ) !== false ) {
					$found_any = true;

					// Stream the ID.
					WP_CLI::line( (string) $post_obj->ID );
				}
			}

			$paged++;

			// Clear cache between pages.
			wp_cache_flush();

		} while ( $paged <= ( $q->max_num_pages ?: $paged ) );

		if ( ! $found_any ) {
			WP_CLI::log( 'No posts containing the dmg/post-link block were found in the range.' );
		}
	}
}
