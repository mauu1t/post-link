<?php
/**
 * Plugin Name:       DMG Post Link
 * Description:       Post Link block.
 * Version:           1.0.0
 * Author:            Mihai Dumitrascu
 * License:           GPL-2.0-or-later
 * Text Domain:       dmg-post-link
 */

defined( 'ABSPATH' ) || exit;

if ( ! defined( 'DMG_RM_PATH' ) ) {
	define( 'DMG_RM_PATH', plugin_dir_path( __FILE__ ) );
}
if ( ! defined( 'DMG_RM_URL' ) ) {
	define( 'DMG_RM_URL', plugin_dir_url( __FILE__ ) );
}
if ( ! defined( 'DMG_RM_VERSION' ) ) {
	define( 'DMG_RM_VERSION', '1.0.0' );
}

spl_autoload_register(
	static function ( $class ) {
		$prefix   = 'DMG\\PostLink\\';
		$base_dir = DMG_RM_PATH . 'includes/';

		// Make sure the class is owned by this autoloader.
		$len = strlen( $prefix );
		if ( strncmp( $prefix, $class, $len ) !== 0 ) {
			return;
		}

		$relative_class = substr( $class, $len );
		$file           = $base_dir . str_replace( '\\', '/', $relative_class ) . '.php';

		if ( file_exists( $file ) ) {
			require $file;
		}
	}
);

add_action(
	'init',
	static function () {
		// Register the dynamic block.
		( new \DMG\PostLink\Block\Register() )->register();
	}
);

// Register CLI command.
if ( defined( 'WP_CLI' ) && WP_CLI ) {
	WP_CLI::add_command( 'dmg-read-more search', [ \DMG\PostLink\CLI\Search_Command::class, 'search' ] );
}
