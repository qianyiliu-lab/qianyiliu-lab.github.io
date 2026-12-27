# Qianyi Liu Academic Homepage

This repository contains the Jekyll/GitHub Pages source for Qianyi Liu's academic homepage:

https://qianyiliu-lab.github.io

The site is based on the AcadHomepage template and remains a static Jekyll site for long-term maintenance through Markdown, YAML, HTML, Liquid, and SCSS.

## Main Content Files

- `_config.yml` - site metadata, author profile, profile links, and GitHub Pages settings.
- `_pages/about.md` - homepage sections and Liquid rendering logic.
- `_layouts/profile.html` and `assets/css/profile.scss` - responsive homepage navigation and editorial layout.
- `_includes/bibliography.html` - publication entries and citation placeholders.
- `_data/research.yml` - research theme blocks.
- `_data/publications.yml` - selected and full publication entries.
- `_data/projects.yml` - project entries, methods, outputs, and resource links.
- `_data/news.yml` - awards and news items.
- `_data/teaching.yml` - teaching assistant entries.
- `_data/education.yml` - degree history shared by the CV summary and local Q&A search.
- `images/qianyi-liu-profile.jpg` - public profile photo.
- `assets/pdf/Qianyi_Liu_CV.pdf` - downloadable CV.

## Study Regions

The homepage connects each regional basemap to a project or paper. Neither image is a hazard map, a monitoring station, a field observation by the author or an assertion of the exact study footprint.

- **Landslides**: shaded relief of the Hudson Highlands, New York, drawn from [USGS 3DEP](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) with 50 m contours. It provides regional context for the [New York tri-state landslide research](https://doi.org/10.22541/essoar.176833421.14853193/v1).
- **Floods**: Pearl River Delta, [4 April 2022 Sentinel-2B](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_49QGE_20220404_0_L2A), linked to the [Geoscience Frontiers paper](https://doi.org/10.1016/j.gsf.2026.102355). The 30 m susceptibility results in the study are distinct from the satellite basemap.
- Research illustrations include the [25 May 2023 Sentinel-2A](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_18TWL_20230525_0_L2A) view of the same Hudson Highlands extent and [NASA Earth Observatory's Pearl River Delta](https://science.nasa.gov/earth/earth-observatory/bridging-the-pearl-river-delta-88033/) by Joshua Stevens and Jesse Allen using Landsat data from USGS. Contains modified Copernicus Sentinel data (2022, 2023).

Maintain the map bounds, display pixel sizes, credits, and link targets in `_data/study_maps.json`. Both grids are geographic WGS 84, north up. Distances are approximate at the map centre, accounting for responsive cropping. The maps show different regions, so the site fades between whole scenes instead of overlaying two datasets. Scroll and automatic transitions stop on manual selection or reduced motion. Without JavaScript the first map and both research sections remain available. No map API calls are made by visitors.

In **Explore map**, **Compare** overlays the Hudson Highlands relief with either the derived slope or a Sentinel-2 scene on the same geographic bounds. Never add a comparison layer without checking its extent and orientation. The Pearl River Delta view is separate. The reader can return to the article or project that opened the view.

Rebuild the maps from the project root with Node 22+, Sharp and GDAL with WebP support. The renderer accepts an optional local Float32 GeoTIFF from the specified USGS export grid. After changing a basemap or portrait, run `node _tools/responsive-images.cjs` to regenerate delivery copies. These tools are **not** required for Jekyll.

```bash
node _tools/render-hudson.cjs
gdalwarp --config GDAL_PAM_ENABLED NO -overwrite -of WEBP -co QUALITY=87 -t_srs EPSG:4326 -te 113.1016493 22.1175569 113.9403507 22.5564431 -ts 2400 1350 -r bilinear /vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/49/Q/GE/2022/4/S2B_49QGE_20220404_0_L2A/TCI.tif images/pearl-delta-2022.webp
gdalwarp --config GDAL_PAM_ENABLED NO -overwrite -of WEBP -co QUALITY=87 -t_srs EPSG:4326 -te -74.2160508 41.2710668 -73.8719492 41.4169332 -ts 960 540 -r bilinear /vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/18/T/WL/2023/5/S2A_18TWL_20230525_0_L2A/TCI.tif images/hudson-highlands-2023.webp
```

## Interface Assets

Inter is served locally under the [SIL Open Font License](assets/fonts/Inter-OFL.txt). The interface uses [Lucide icons](assets/icons/Lucide-LICENSE.txt) alongside academic and social logos. The site mark lives in `images/strata.svg`.

## Publication Figures

In `_data/publications.yml`, a published record can have a short `takeaway` and a `figure` with a local `src`, optional lighter `preview`, native width/height, label, alt text, caption, publisher source, author credit and license link. Keep original files in `images/publications/`. Never use a placeholder or post an under-review figure. The flood study shows its stacking workflow unchanged ([publisher figure](https://ars.els-cdn.com/content/image/1-s2.0-S167498712600109X-gr9_lrg.jpg), CC BY-NC-ND 4.0); the fire-frequency paper shows [PLOS Fig. 8](https://journals.plos.org/plosone/article/figure?id=10.1371%2Fjournal.pone.0255857.g008) unchanged under CC BY 4.0. These figures retain their paper-specific licenses.

## Publication Metadata

Use the journal's volume year for `year` and add `online` when the online publication date differs. Keep the article number in `pages`, provide a unique `cite_key`, and list `bib_authors` as `Family, Given and Family, Given` in the verified order. A record with `study_area: satellite` links the regional Pearl River Delta basemap when there is no publisher figure. It is not a model result.

Jekyll uses those records to generate individual citations, the [BibTeX](https://qianyiliu-lab.github.io/assets/citations/qianyi-liu.bib) and [RIS](https://qianyiliu-lab.github.io/assets/citations/qianyi-liu.ris) downloads, and the profile's published-article metadata. Manuscripts marked `Under Review` stay out of those exports. Update the downloadable CV separately from `Qianyi_Liu_Resume_Updated.tex`. After public content changes, run `ruby research-assistant/content/generate.rb --write` and `ruby research-assistant/content/generate_test.rb`. This does not deploy the Worker.

## Local Preview

**Research Q&A** and **Paper Q&A** accept typed questions in local preview and on the published site. Homepage search matches questions to public records in the browser; it does not use a model or transmit queries. Suggestions are also local. Localhost does not call the Worker. On the public site, GPT answers require a positive Worker status and a funded grant. A question already being typed in homepage search stays local unless the visitor chooses GPT. If a GPT request fails, the panel returns to homepage search without retrying the paid request. Only the public HTTPS Worker origin belongs in `research_assistant_origin` in `_config.yml`; never put credentials or billing information in this repository.

Published entries with a DOI also have an **Ask about this paper** button. Opening a record, following its DOI, and copying its citation do not use model credit. Only an explicitly submitted question sends the selected title and DOI as context; switching papers starts a fresh conversation. The assistant uses the public homepage record, not the full text of the article.

The sticky header downloads the CV directly; the cover links to the publication list and Q&A. The survey lens lives with the landscape controls. Each research theme can link to a project by matching its `project_id` to an `id` in `_data/projects.yml`.

With Playwright and Edge installed, run `node _tests/section-nav.cjs`, `node _tests/profile.cjs`, `node _tests/research-qa.cjs`, `node _tests/landscape.cjs`, `node _tests/atlas.cjs`, `node _tests/publication-figures.cjs` and `node _tests/references.cjs` against the local preview (port 4000 by default). Each takes an optional preview URL as its first argument. They cover navigation, profile layout, mocked Q&A, map controls, figures, actual CV and reference downloads, article metadata and no-script fallbacks.

Install Ruby and Bundler, then run:

```bash
bundle install
bundle exec jekyll serve
```

The included AcadHomepage helper can also be used on systems with Bash:

```bash
bash run_server.sh
```

Open http://127.0.0.1:4000 after the server starts.

## GitHub Pages Deployment

1. Create or rename the GitHub repository to `qianyiliu-lab.github.io`.
2. Push this repository to `https://github.com/qianyiliu-lab/qianyiliu-lab.github.io`.
3. In GitHub repository settings, enable GitHub Pages from the default branch.
4. The expected public URL is `https://qianyiliu-lab.github.io`.

## Google Scholar Citation Automation

The [citation workflow](https://github.com/qianyiliu-lab/qianyiliu-lab.github.io/actions/workflows/google_scholar_crawler.yaml) is scheduled daily at 08:17 UTC. It can also be started with **Run workflow**. It checks the public Google Scholar profile `UmPI1h0AAAAJ` and matches entries in `_data/publications.yml` by their explicit Scholar IDs and titles. It updates counts for listed papers; it does not add new publications or change editorial selections.

The date beside a count is the date that source returned the number, not merely the date the job ran. If Scholar blocks a request or a count cannot be verified, the site keeps the last verified value and labels it cached. A Crossref count, if available when no Scholar observation exists, is identified separately and is not a Google Scholar count. The Actions summary records each attempt. The data branch is `google-scholar-stats`; publishing uses the built-in `GITHUB_TOKEN`, with no additional secrets required. If scheduling stops after a period of inactivity, see [GitHub's instructions for re-enabling workflows](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows).

A separate, optional local backup runs `python google_scholar_crawler/weekly_backup.py` with the same pinned dependencies. It reads the latest data branch first and skips Scholar entirely when every listed paper has a verified observation less than seven days old. Otherwise it uses the same public-profile checks; it publishes just the two citation JSON files, by fast-forward only, when the stale counts can be verified. This backup needs a running local environment and authorized Git access to the data branch. It does not update the CV or the main branch.

## Remaining Content TODOs

- Add direct paper PDFs, code, data and poster links only when public versions are available.
- Add author-approved research figures and prediction layers with their credits and reuse terms.
- Add individual TA assignment dates after confirmation.
