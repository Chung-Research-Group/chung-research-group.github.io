# Chung Research Group website

This repository publishes the Chung Research Group website on GitHub Pages.

## Design contract

The checked-in templates, data, CSS, images, and JavaScript remain the visual and interaction source of truth. The build copies assets unchanged, applies shared navigation/contact details from `scripts/site-chrome.mjs`, and adds deterministic static HTML from the same page logic and data. It verifies that:

- all pages and runtime files are present;
- local links and assets resolve with case-sensitive paths;
- JavaScript files parse;
- the Archivo typography wiring remains present;
- the manually rotatable homepage hero and static pore-view fallback remain present; and
- the deployed artifact matches the deterministic build; non-HTML assets remain byte-identical.

`render-static-site.mjs` renders the checked-in templates at build time with LinkeDOM, without network requests or lifecycle hooks. Static content is in a `<noscript>` view; the original interactive template is inert until `assets/site-template.js` activates it before the existing runtime boots. JavaScript-disabled visitors can read the same records and use links and native disclosure controls. Search/filter widgets are omitted in that view. This is a no-JavaScript fallback, not a replacement for the interactive runtime.

## Local checks

```bash
npm run check
```

The command requires Node.js 20 or newer. Run `npm ci` once before checks or the full test suite.

Publication topics live beside publication records in `feed.js`. Member and alumni records live in `people-data.js`; page templates only render those sources.

`npm test` also runs Playwright against the built site, checking all published routes, metadata, publication filtering/search, and graduate-program normalization. Install Chromium once for local browser testing with `npx playwright install chromium`.

## Deployment

Pull requests run the same validation without publishing. After an approved change reaches `main`, GitHub Actions builds the immutable `dist/` artifact and deploys it through GitHub Pages.

## Site icons and the bright theme

`scripts/generate-site-icons.py` writes the icon set to `images/icons/`. All icons use one system: a 2.5 px navy outline, fills from the PNU blue family, orange and green accents, and one display size for each role (navigation 24, paper metric 24, section heading 32, row 40, molecule 48, tool 56). A page includes an icon as `<img alt="">` adjacent to its text label. Do not edit the SVG files by hand.

```bash
python3 scripts/generate-site-icons.py          # write images/icons/
python3 scripts/generate-site-icons.py --check  # compare the files with the generator
```

The homepage hero shows the guest molecules and ions that the group studies, in two labelled groups: Gases, and Fluorinated & ions. The icons are the `molecule-*` entries of the generator. They use one colour for each element: carbon sky blue, hydrogen pale blue, oxygen orange, nitrogen deep blue, fluorine and chlorine green (chlorine is larger), sulfur orange, lithium deep blue. Atoms overlap in place of bond sticks, and each molecule has one face. The tail of PFOA shows one bead for each CF2 or CF3 group. To add a molecule, add a `molecule-NAME` entry (size 48) to the generator, write the files, then add one `<span class="site-tip site-tip-self hero-guest" role="img" aria-label="NAME" data-tip="NAME (FORMULA)" tabindex="-1">` with the image to the applicable `.hero-guest-row` in `index.html`, and add the molecule to `heroGuests` in `tests/site.spec.mjs`.

`scripts/site-chrome.mjs` adds the navigation icons, the footer mascot and the back-to-top arrow to each page at build time. `assets/site-common.css` sets the white ground, the light rules and the 8 px corner radius for all pages. On a wide screen it keeps the navigation, the page and the footer at most 1440 px wide between their side margins, centred, so that a large monitor does not spread the content. It also lets the navigation use a second line: when the links do not fit beside the group name, the last link moves below, at the right.

`assets/site-icons.js` selects a publication icon from the topics of the paper and a news icon from the text of the item. The first rule that matches is used. The file also holds one concrete meaning for each icon, such as "Battery and electrochemistry" or "Award". The text does not repeat "paper" or "news", because the row already shows which it is. The homepage, the Publications page and the News page load this file before the page logic, and the static renderer loads it too.

An element with the class `site-tip` shows the text of its `data-tip` attribute when a reader points at it, taps it, or focuses it. The style is in `assets/site-common.css`. The Publications page uses it for the topic icon and the indicators of each paper, and the News page and the homepage use it for the icon of each row. Up to 1300 px wide, the box starts at the left edge of the nearest ancestor with `position:relative` and is no wider than it, so give the row that position. Add the class `site-tip-self` for a short text on an element at the left edge of the page; the box then stays on the element.

Each row on the Publications page shows the indicators of the paper from `data/publication-metadata.json`, one icon for each indicator: the citation count from each source (Google Scholar first when it has a count, then OpenAlex, then Semantic Scholar), the OpenAlex FWCI, a top 1%, 5% or 10% badge from the OpenAlex citation percentile, and the number of citations that Semantic Scholar classifies as highly influential. The page shows the FWCI only when it is more than zero, the badge only for the top 10%, and the influential count only when it is more than zero. The page header counts the papers in the top 1%, 5% and 10% bands and the highly influential citations over the whole list, not the current filter. Each paper counts once, in its highest band, so each count equals the number of badges of that kind in the list. Each indicator explains how it is calculated in a `site-tip` box. The text is in `metricTips` in the page logic. A note at the end of the list names the source of each indicator and gives the date of the metadata snapshot. The page does not call a metadata service at run time. The label groups above the list are all closed when the page opens.

The homepage has, in order: the hero (headline, the statement of what the group does, the guest molecules and the rotating MOF figure), one band with the three latest news items beside the three latest publications (one above the other below 1100 px), the software tiles, and Group Activities. The homepage ends with a Group Activities section that shows one photo for each year, newest first. Each photo is a `figure` with the class `home-activity-photo` in `index.html`, and the files are in `images/group-activities/`. To add or change a year, crop the photo to the people at 16:9, save it as WebP at 1600 px and 800 px wide with the year at the start of the file name, and add or edit the `figure`: the two files in `srcset`, the year in `data-home-activity` and in the caption, an `alt` text without names, and the event in the caption.

A tile for a recently added tool shows a "New" mark in its top right corner and comes first in the list, on the homepage and on the Software & Data page. `assets/site-new.js` holds the date each tool was added. The mark and the first place end six months after that date, with no further change to the site. While tools are new, they follow the order of the list in that file. To mark a tool, add its name and date to that file. The style of the mark is in `assets/site-common.css`.

`People.dc.html` shows the members as cards in a grid. Each card ends with the record of that person in the publication list: the number of publications, the number as first or co-first author, and a list that opens on demand. Alumni rows show the number of publications. The page matches a person to an author by the full given name and family name in `data/publication-bibliography.json`. If the bibliography spells a name differently, add `author: 'Family, Given'` to that person in `people-data.js`.

`Software & Data.dc.html` shows one tile for each tool, and the homepage shows the same tools as small tiles. On a pointer device, a tile shows its description on hover or keyboard focus. On a touch screen or a narrow screen, the software page always shows the description. On a wide screen both pages show the tiles in two rows of five, so the list should stay at ten tools or change these layouts. To add a tool, add its icon to the generator, add a record to `tools` in `Software & Data.dc.html`, and add a tile to the homepage.

## Homepage crystal structures

The earlier eight-model catalogue and its manual renderer remain as reference assets only. The active homepage uses the six-model pore-facing supercell viewer documented below.

Source files, individual licenses, normalization steps, and reproducible catalog commands are documented in [`data/mof-provenance.md`](data/mof-provenance.md).

The build publishes title, description, canonical URL, and Open Graph/Twitter tags in the initial HTML head without runtime duplicates. The 1200×630 sharing image is reproducible with `python scripts/generate-homepage-social.py --check`. The active viewer uses prebuilt SVG fallbacks and a cached Canvas scene, updated at 15 frames per second during the gentle yaw.

### Polished pore-facing homepage (October 2026)

The approved homepage uses `data/mof-gallery.json`, `assets/mof-pore-renderer.js`,
and `assets/mof-pore-viewer.js`. Each visit chooses one of Cu-BTC, CALF-20,
Mg-MOF-74, NU-1000, MOF-177 and NU-100. Orthographic pore-facing views have no out-of-plane tilt;
a gentle ±0.12-radian yaw preserves pore visibility. Motion controls and reduced
motion preferences are supported. `images/mofs/` contains the matching no-JS
fallbacks. Camera and periodic centering provenance is recorded in
`data/mof-supercell-provenance.json`; the gallery retains structural source metadata.
The earlier eight-model catalogue and renderer remain as audited reference
assets, but are no longer connected to the homepage.

Mg-MOF-74, NU-1000 and MOF-177 use a fixed 90-degree clockwise screen orientation.
Only the camera up direction changes; the pore axis, source coordinates and unit-cell
geometry are preserved. The original up vectors are retained in the camera provenance.
Captions link to reporting papers with journal and year from `data/mof-publications.json`.
These publication references are separate from the structural data sources and licenses.

CALF-20 uses a 1×2×2 supercell across the pore plane. Cu-BTC, Mg-MOF-74
and NU-1000 use their pore-centered single unit cells to show larger apertures. The source unit-cell
representations are retained in `data/mof-unit-cells.json`. Regenerate with
`python3 scripts/generate-mof-supercells.py` followed by
`node scripts/generate-mof-posters.mjs`. Exact lattice translations preserve
every displayed source bond length (maximum error below 0.00002 Å). The outer
outline encloses the displayed cell region; source lattice vectors remain intact.

MOF-177 and NU-100 are restored from the audited catalogue with their original
atoms and clipped bond segments. Run `python3 scripts/restore-pore-models.py`
before the gallery/poster regeneration commands to reproduce the additions.
The square structure stage and camera bounds for the gentle yaw range enlarge
the structures while keeping the pores and full cell outlines visible.
