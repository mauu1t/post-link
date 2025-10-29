# DMG Post Link

A dynamic Gutenberg block that lets editors search & pick a post to insert a stylized “Read More” link. Includes a WP-CLI command to find posts containing this block within a date range.

## Features

- Native block editor.
- Search with pagination.
- Dynamic SSR output.

Output format:

  `<p class="dmg-read-more">Read More: <a href="...">Post Title</a></p>`

### Accessibility

- `aria-label` on the anchor for screen readers.

### Filters

| Filter Name | Purpose |
|------------|---------|
| `dmg_post_link_prefix_text` | Customize the “Read More:” prefix text |
| `dmg_post_link_paragraph_class` | Customize the `<p>` wrapper CSS class |
| `dmg_post_link_aria_label` | Customize the accessible aria-label on the link |

### Installation

```bash
npm i
npm run build
# Then activate the plugin in wp-admin
