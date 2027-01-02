## v25.1.0 — Draft Recaps and player history (January 2027)

- Rebuilt on v25.0.4, preserving the v25 mobile menu, league-wide editorial thumbnails, embedded article graphics compiler and existing features. Draft Recaps follows Players on desktop and in the mobile More menu.
- Includes verified historical drafts: 2025 startup (500 selections across 50 rounds) and 2026 rookie (50 selections across five rounds), with articles, first-round selections, franchise classes and filterable pick history. Original slots and actual recipients are distinguished.
- Current-season positional ranks use total fantasy points from the complete published player scoring export, using the site's scoring rules and tied-rank method across all players (not just drafted or rostered players). Displays the completed week range. Ranks are independent of the Players page filters. Picks without a scoring record display a dash.
- Clicking a drafted player opens a profile with current HUSCFFL franchise/roster status, scoring rank, total points and recorded completed trades, releases, waivers and free-agent additions since the draft opened. Sleeper's current roster data is used independently of the transaction timeline. Missing or inconsistent transactions are flagged, not invented. The transaction refresh also reconciles the latest roster ownership. Draft pick timestamps were not supplied by Sleeper.
- Upgrade from v25.0.4 (or restore after the superseded unversioned Draft Recaps ZIP): upload the listed files at the existing repository paths. Adds only the draft archive and its generator/tests; replaces the current index, JS/CSS and release notes. Does **not** replace articles, player stats, rank history, constitution, or publishing workflows. If earlier article patches were not installed, install v25.0.4 Article Graphics Repair first. Do **not** use the unversioned draft upgrade.
- Tests: node scripts/test_draft_recaps.js; node scripts/test_article_thumbnails.js; node scripts/test_article_filters.js. Future draft data: python scripts/build_draft_recaps.py (requires a configured completed Sleeper draft).
 
## v25.0.4 — Restore embedded article graphs and scorecards (January 2027)

- Live Week 16 league recap showed raw week17-graphic directives instead of visualizations. Restore the complete current Markdown compiler, all nine edition-specific visual data files, and its validated generated 111-story catalog (through Week 16 recaps / Week 17 previews).
- The compiler now rejects unresolved editorial directives before writing the catalog, so a new unsupported graphic cannot silently publish as plain text. The article publishing workflow also rebuilds when weekly visual datasets change.
- Preserves the v25.0.3 editorial thumbnail design, including unique headlines and rounded franchise marks, plus all v25 mobile and playoff features. Asset URLs use v25.0.4.
- Upgrade from v25.0.2 or v25.0.3: upload all files with their original paths, then run Publish HUSCFFL articles. Existing article Markdown sources must be present on the repository; this patch intentionally does not overwrite article sources, rank history, player data, or other workflows. If you have published newer articles since Week 17 previews, omit the provided stories.json and let the workflow rebuild the newer catalog from your source files.

## v25.0.3 — Original weekly editorial thumbnail deployment (January 2027)

- Restores the exact weekly recap conversation league-thumbnail JavaScript renderer and stylesheet (distinct burgundy recap / navy preview covers, weekly headlines and rounded participating franchise marks).
- The live v25.0.2 page was observed rendering the older headline-only cover despite its v25.0.2 asset URLs. This package includes both assets and bumps their cache keys to v25.0.3.
- Includes the original thumbnail regression test; all 19 league-wide cards, 91 franchise matchup cards and one other card pass against the 111-story release catalog.
- Upgrade from v25.0.2: upload all files in this patch at their existing repository paths. No articles, generated data, workflows, or unrelated site features are modified.

## v25.0.2 — Editorial visuals and article repair (January 2027)

- Synced complete 111-article catalog from Week 16 recap / Week 17 championship previews.
- Restored responsive match scorecards, rounded / correctly sized franchise logos, and embedded SVG charts from the most recent weekly recap source.
- Reinstated the league-wide editorial thumbnail theme, including distinctive recap/preview cover artwork, instead of generic initials or plain headline cards.
- Retained v25.0.1 Constitution correction and v25 mobile browser UI, Playoffs bracket, fantasy standings, history and existing workflow code.
- Full archive is a frozen snapshot: **do not overwrite newer live generated data or additional articles**. Use the Editorial Repair Only ZIP for an existing v25.0.1 installation.

# HUSCFFL League Headquarters — Release Notes

## v25.0.1 — Editorial thumbnail preservation and Constitution schedule correction (January 2027)

- **Constitution §2.4:** Corrected only “Loser in Week 17 = Last Place” to **“Loser in Week 16 = Last Place”** in both `data/constitution.md` and the deployed `data/constitution.html`. Other Constitution text is unchanged.
- **Article card thumbnails:** Replaced the generic “W” and “VS” placeholders on league-wide recap/preview cards with distinct, descriptive artwork using each article’s actual title, week and coverage type. Existing matchup cards retain the same team-logo styling and rounded corners. No article text, image/SVG content or metadata was rewritten.
- **Editorial preservation:** All 102 Markdown articles and the generated `data/stories.json` remain byte-for-byte identical to v25.0. Embedded charts, article visuals, sources and filters are unchanged.
- **Upgrade from v25.0:** Replace `index.html`, `assets/app.js`, `assets/styles.css`, `data/constitution.md`, `data/constitution.html`, and `README.md`. Keep live ranking history, weekly stats, articles newer than the baseline and workflow files.


## v25.0 — Mobile browser UI and Toilet Bowl correction (January 2027)

- **Mobile web, not a standalone app:** New fixed five-destination bottom navigation (Home, Standings, Playoffs, My Team, More) on screen widths up to 760px. The More sheet opens Weekly Coverage, Scoring Statistics, Transactions, Player Database, and Constitution. The existing desktop navigation and GitHub Pages hosting remain unchanged.
- **Touch-focused mobile styling:** Responsive header, improved card spacing, touch targets, bracket horizontal scrolling, and safe-area padding. No PWA manifest, service worker, install prompt, or app-store distribution.
- **Toilet Bowl Week 16 final correction:** The last-place finisher (10th) is the **lower-scoring, losing franchise** in the actual Week 16 final, not the `l` value of Sleeper's inverted losers-bracket metadata. The 💩 result banner appears only when the matchup is confirmed and both actual final scores are available and unequal. Week 15 inverted advancement is unchanged.
- **Preservation:** All 102 editorial articles from the Week 15 recap / Week 16 preview sync, connected Playoffs brackets, standing and HPI-F data, and v24.5.7 ranking-history Node.js fix retained. No article rewrites or roster-data changes.
- **Upgrade from v24.5.7:** Replace only `index.html`, `assets/app.js`, `assets/styles.css`, and `README.md`. Do **not** overwrite live `data/rank-history.json`, NFL-wide player-statistics exports, player names, live stories, or articles updated after this packaged baseline.
- **Validation:** JavaScript syntax, 375/390/768/1280px isolated browser layout/navigation tests, Toilet Bowl result and pending-match tests, 102-article catalog verification, ZIP integrity. Live Sleeper integration and GitHub Pages push have not been independently verified.

v24.5.7 — Rank-history workflow repair (December 2026)

- Corrected the `ReferenceError: window is not defined` crash in GitHub Actions. The bracket resize handler in `assets/app.js` now registers only in browsers; Node's HPI-F VM can evaluate shared functions safely.
- The ranking-history job computes official regular-season standings **only through Week 14**, even when the NFL/player exporter has advanced into the playoffs. This prevents playoff scores from changing regular-season seeding.
- HPI-F power snapshots continue to be generated for completed playoff weeks, subject to complete valid statistics and roster data.
- The job deliberately leaves historical rank data untouched on errors; rerun the workflow after deployment.
- Upgrade from v24.5.6: replace `index.html`, `assets/app.js`, `scripts/build_rank_history.js`, and `README.md`. Do not replace `data/rank-history.json`, `data/stories.json`, `articles/`, player-stat JSON, or other workflows.

# HUSCFFL Website v24.5.6 — Full editorial sync

Incremental release based on v24. Upload the package contents to the root of your GitHub Pages repository. All articles, existing media, and the article publishing workflow are retained.


## v24.5.6 — Full website + historical recaps and previews (2026-12-24)

**Base:** v24.5.5 website layout, Playoffs bracket refinements, and ranking functions.

**Editorial restoration:** Recovered and merged the latest verified recap/preview archive packages in chronological order. The completed catalog contains **102 articles** spanning Weeks 1–16 (latest: Week 15 recaps and Week 16 playoff/Toilet Bowl previews), including individual team matchups, league-wide roundups, editorial visuals, embedded SVG charts, metadata, logos and filters. `data/stories.json` was regenerated with the latest `scripts/build_articles.py` and checked to match the latest exported 102-story catalog exactly. Added the supporting `data/week*.json` visual/statistical files required for future regeneration.

**Preserved:** Website v24.5.5 Playoffs layout and responsive navigation, advancement-only smooth bracket connectors, gold/brown finals, Inverted Toilet Bowl, Home previews, HPI, ranking movement/clinches, team selectors, Constitution, GitHub Actions workflow YAML and franchise images. The article fetch now uses `cache: no-store` so the next published recap appears without relying on an old cached `stories.json`; the `index.html` asset version is `?v=24.5.6`. Other website functions remain unchanged.

**IMPORTANT — deploying to an existing repository:** The full archive is suitable as a comprehensive code+article restoration; upload the complete `articles/` folder, `data/stories.json`, all provided `data/week*.json` files and `scripts/build_articles.py` (plus v24.5.5 site code if your version is older). **Do not overwrite newer automatically generated files in your existing repository**, including `data/rank-history.json`, `data/player-stats-*.json`, `data/player-names.json`, or non-article sources. Those can be newer than this archive. Preserve all `.github/workflows/` settings and live-league configuration. Use the companion editorial-sync ZIP for existing v24.5.5 deployments.

**Data provenance:** Last verified editorial package `HUSCFFL-Week15-Recaps-Week16-Playoff-Previews.zip`, merged over Week 14, Week 13, Week 12 visual and Thanksgiving Week 11 packages. No Week 16 recap or Week 17 preview is included because no such finished editorial package was identified. The public GitHub repository could not be cloned in the build container; check for any independent live changes after installing.

## Changes in v24.1

- Franchise Power Rankings team cells now match the League Standings logo/name formatting, including linked team names that open the selected franchise on My Team.
- Added 0–100 **Season Scoring** and **Last 3 Weeks** component grades alongside Lineup and Depth, using the same components already included in HPI-F. No weighting or rating calculations changed.
- Expanded power-ranking table scrolls horizontally on narrower screens.

### Updating from v24

Replace `index.html`, `assets/app.js`, and `assets/styles.css`. Leave generated player stats, articles, and GitHub Actions files unchanged.

## Existing v24 features

- My Team page now has two responsive tabs: **Overview** (default on the first visit) and **Roster & Analysis**. Tab state is retained within the browser session; changing franchises preserves the tab. The existing site-wide Back to Top button remains available.
- Overview retains franchise identity, championship stars, official league rank, record, new HPI-F power rank, weekly matchup, head-to-head history, recent transactions and team articles.
- Roster & Analysis is arranged broad to specific: offense/defense graph, positional scoring ranks, Roster Needs Analyzer, rostered players, Player Comparison, and Trade Partner Finder. Section-jump links are included.
- Standings adds the HPI-F Franchise Power Rankings section. HPI-F 0–100 is computed at page load from the latest valid league scoring data and NFL-wide player exports. Rating weights: lineup strength 45%, roster depth 25%, season performance 20%, recent form 10%. All lineups are optimized against 20 legal starting slots, including FLEX, Superflex and IDP FLEX. Franchise ranks are independent of official standings.
- HPI-P individual ratings: scoring 40%, positional value over replacement 30%, consistency 15%, recent form 10%, availability/sample reliability 5%. Players are ranked by true primary position; FLEX slots are *not* ranking positions. Positional rank labels on the Players Database are fixed and calculated from the full selected player pool before text and roster-status filters.
- Unified Player Comparison uses colored ownership rows: blue (selected franchise), orange (another franchise), green (available). Supports simultaneous position buttons, different sort metrics, games played and positional ranks.
- Roster Needs Analyzer identifies relative lineup weaknesses by position and displays the independent bench-depth indicator. Trade Partner Finder highlights complementary roster positions and specific players for managers to investigate. It is not a trade-value or trade-fairness calculator.
- Mobile Constitution navigation section links close the navigation menu and deliberately scroll to target anchors. Section XI manager names are shortened to first name + last initial in BOTH the HTML used on the live site and the Markdown source. Historical tables use 50/50 columns with mirrored alignment and responsive padding. No unrelated Constitution wording was changed.
- The stats workflow retains the same daily GitHub Actions schedule, but the exporter tries three historical unofficial Sleeper endpoints, emits useful errors and refuses to overwrite existing output when a feed is incomplete or unavailable.

## Important limitations / first-run requirements

1. **The NFL-wide Sleeper statistics endpoint is unofficial and may return 404.** The replacement URLs are based on historical client implementations but could not be verified live in the build environment. If they all fail, the workflow will fail safely, and existing stats files will not be overwritten.
2. **Do not overwrite newer `data/player-stats-2025.json` or `data/player-stats-2026.json` files** already generated in your repository: none are included in this archive. New analytics need those generated JSON files to display ratings.
3. HPI estimates are models based on past completed games and current roster ownership, not live NFL projections or dynasty market value. Ratings display an unavailable message instead of fabricating values if player stats, complete roster ownership, or complete matchup data are missing.
4. HPI-F rank movement requires saved historical index snapshots, which are not included in this first release; the display does not claim historical movement until snapshots are available.
5. **Browser validation:** JavaScript syntax and a browser smoke test with synthetic rosters/statistics passed. Endpoint availability and live GitHub Pages rendering still require verification after deployment.

## Updating from v23.4

Replace these files with the ones in this archive:

- `index.html`
- `assets/app.js`
- `assets/styles.css`
- `data/constitution.md`
- `data/constitution.html`
- `scripts/build_player_stats.py`

Your existing `.github/workflows/refresh-player-stats.yml` automatically invokes `scripts/build_player_stats.py`; the workflow itself requires no replacement. The complete archive is also suitable for a fresh install. Leave all newer generated player-stat JSON files untouched.

## Calculating the indices

The ratings recalculate in the browser when refreshed stat exports and current franchise rosters are loaded. Static results are not inserted into the HTML at build time. The current status of player exports is therefore essential. Models use historical fantasy scoring, not external dynasty market values.

## v24.2 — Weekly standings movement

- On Standings, the League Standings and Franchise Power Rankings tables show a compact `▲2`, `▼1`, or `—` beside each numerical rank. Green indicates a climb and red a drop.
- `N/A` means a prior verified completed-week snapshot is not available, the latest snapshot does not match the currently displayed week, or the scoring data cannot be verified.
- New `data/rank-history.json` holds permanent season/week ranking snapshots. The initial file is empty by design; do **not** invent prior weeks' HPI-F ranks based on today's roster.
- A new GitHub Actions workflow `.github/workflows/refresh-rank-history.yml` runs after the **successful** player-statistics export workflow and can be run manually. It executes `scripts/build_rank_history.js`, compares official standings with matchup history, and uses the site's exact HPI-F formulas to record the current completed week's power ranks.
- Previous League Standings ranks can be reconstructed from completed weekly Sleeper matchup records. HPI-F ranks need at least **two successful weekly captures** before movement can appear, because old rosters and HPI-F snapshots weren't previously preserved.
- This workflow does not install dependencies beyond Node.js 22. It fails without modifying the rank history if the player export is missing/incomplete, the Sleeper API is unavailable, roster mapping doesn't match, or the ratings cannot be calculated.
- If `scripts/build_player_stats.py` continues failing to fetch the unofficial NFL-wide stats feed, rank snapshot automation will not run. Fix/verify that export first.

### Minimal upgrade from v24.1
Replace `assets/app.js`, `assets/styles.css` and `README.md` (optional), and **add** `data/rank-history.json`, `scripts/build_rank_history.js`, `.github/workflows/refresh-rank-history.yml`. Keep your newer `player-stats-*.json` files and articles. The new workflow requires GitHub Actions **Read and write permissions** for repository contents.


## v24.3 — Playoff cutoff and confirmed postseason berths

- Home and League Standings visually distinguish current seeds 1–6 (playoff zone) and 7–10 (Toilet Bowl zone), with a subtle line at the sixth/seventh-place cutoff when the table is sorted in standings order. These zone accents **are not clinch markers**.
- The Franchise Power Rankings table uses each franchise's **official standings position** for zone colors and clinch indicators, never HPI-F rank.
- My Team Overview shows a postseason badge only when one of three outcomes has been mathematically proved: **Clinched Bye** (top two), **Clinched Playoffs** (top six), **Clinched Toilet Bowl** (bottom four). A bye replaces, rather than duplicates, the playoff marker.
- Clinch logic uses verified live ten-team standings and the 14-game regular season (Weeks 1–14). Before Week 14 ends, it uses conservative win-equivalent lower/upper bounds and assumes all ties/tiebreaks go against a franchise, so **some true clinches may not yet be displayed**. This avoids unsupported badges. When all 14 games are complete, official standing positions determine badges.
- No changes to HPI-F scoring, ranking-history workflow, official standings ordering, articles, or Constitution.

### Minimal upgrade from v24.2

**Replace ONLY** `index.html`, `assets/app.js`, and `assets/styles.css`. The full ZIP also contains static historical files from the v24.2 baseline, including an empty initial `data/rank-history.json`. **Do not replace your live `data/rank-history.json`, generated `data/player-stats-*.json`, or newly published stories with older copies from this ZIP.** If your GitHub repository contains a more recent history snapshot, preserve it.


## v24.3.1 corrective upgrade

Deploy only `index.html`, `assets/app.js`, and `assets/styles.css` to an existing v24.3 repository. Do not overwrite the live `data/rank-history.json`, generated player statistics, articles, or workflows.

The playoff (1–6) and Toilet Bowl (7–10) zones now shade entire standings rows rather than only the Rank cells. The top of official seed 7 has a clearer cutoff line. The zone for each team in the HPI-F table is based on official standings, not its power rank. No badge is shown for unclinched teams. Clinching uses individual games played, allowing unequal games completed during the current week; the test is intentionally conservative about unknown tiebreaks or unmodeled future fixtures, and may omit some truly clinched teams until final standings. No data or ranking formulas are modified.


## v24.4 — Live Championship & Toilet Bowl Brackets

- Full Championship (six seeds, two first-round byes) and Toilet Bowl (four seeds, lower score progresses) brackets on **Standings**; compact previews on **Home**.
- Uses Sleeper `winners_bracket`, `losers_bracket`, and Weeks 15–17 matchups in the browser, with a five-minute refresh while visible and a manual Refresh control. Shows only officially provided matchups and finalized advancements; unresolved participants and scores remain pending.
- Current standings seed preview is explicitly provisional. For Toilet Bowl, advancement displays the bracket's recorded losing side; verify league-specific Sleeper bracket conventions before trusting a last-place label.
- **Safest deployment:** use `HUSCFFL-v24.4-Upgrade-Only.zip`, which contains exactly `index.html`, `assets/app.js`, and `assets/styles.css`. The full release is built from the previous v24.3.1 ZIP and includes older article snapshots. **Never overwrite newer `articles/`, `data/stories.json`, `data/rank-history.json`, generated player stats, or workflows.**
- Future playoff data may differ if Sleeper changes the published bracket; the website does not fabricate bracket scores. If the Sleeper API is unreachable, the bracket preview remains and an unavailable-data note is displayed.
\n\n## v24.5 — Dedicated Playoffs page and connected tournament brackets\n\n**Release:** December 24, 2026. **Base:** v24.4.\n\n### Changes from v24.4\n\n- Adds a dedicated **Playoffs** item in the main navigation and supports shareable `?view=playoffs` URLs. The Standings page retains the League Standings, HPI-F Power Rankings, weekly movement arrows and clinch indicators; the full tournament display moves to Playoffs.\n- Converts both postseason views to **connected tournament brackets** with round columns, matchup cards, franchise logos, seed numbers, scores, advancing-team emphasis and SVG lines drawn from Sleeper's source-match references. Displays placeholders for unannounced matchups; no fabricated bracket participants or results.\n- **Championship:** 6-team competition; Weeks 15 (wild card with first-round byes), 16 (semifinals), and 17 (championship).\n- **Toilet Bowl:** 4-team inverted competition; Week 15 opening round, **Week 16 last-place final** (not Week 17). The lower-scoring side progresses when Sleeper confirms the losing team; no Week 17 Toilet Bowl matches are rendered.\n- Home keeps compact *Championship* and *Toilet Bowl* previews, both linking to the new Playoffs page; the full visual bracket is accessible from the navigation.\n- Connected bracket layout scrolls horizontally on narrow displays and redraws connections on resize; Sleeper data still refreshes every five minutes while the page is visible, with manual Refresh controls.\n- Preserves all article/recap/preview filters, team logos, franchise dashboards, scoring statistics, league and power rankings, current rank history, constitution, and GitHub Actions integration without editing their data files.\n\n### How to upgrade from v24.4\n\n**Use `HUSCFFL-v24.5-Upgrade-Only.zip`**, which includes only:\n\n- `index.html` — adds Playoffs navigation and dedicated page, updates cache versions.\n- `assets/app.js` — handles bracket navigation, connected paths, and Week 16 Toilet Bowl final.\n- `assets/styles.css` — tournament bracket layout and responsive styling.\n- `README.md` — this versioned changelog and deployment instructions.\n\nPlace files at the same paths on the publishing branch and commit. Wait for GitHub Pages to publish; verify that both JS and CSS are loading with `?v=24.5`. Do **not** replace the live `articles/` directory, `data/stories.json`, `data/rank-history.json`, NFL-wide player-statistics exports, constitution, or GitHub Actions workflows with older copies from the full archive. Editorial content generated through the separate weekly recap workflow is intentionally left in place.\n\n### Testing and limitations\n\n- Run syntax and package verification before deployment. Bracket results are pulled directly from Sleeper in the user's browser; production API data and playoff seeding depend on Sleeper's current responses.\n- Connector paths require Sleeper's `t1_from`/`t2_from` references. When the references are missing, only unambiguous two-to-one final paths are drawn; missing links are not guessed.\n- The HUSCFFL Toilet Bowl uses inverted advancement: lower scorer proceeds toward last place. If Sleeper supplies a differently configured losers bracket, verify the actual matchups and final outcome on the league's Sleeper page before accepting the visual result.\n

## v24.5.1 — Final matchup emphasis

**Base:** v24.5. **Scope:** Playoffs bracket presentation only.

- Give the **HUSCFFL Bowl Championship (Week 17)** matchup card an unmistakable gold outline (`#c9a227`) and subtly coordinated caption.
- Give the **Toilet Bowl last-place final (Week 16)** matchup card a brown outline (`#8b5a36`) and coordinated caption.
- The styles persist before and after results, including when the matchup also appears in the Home compact preview. Only the final round for each competition is highlighted; other matchups retain original styling.
- Preserve the complete connected bracket, Sleeper refresh behavior, advancement semantics, links, roster/player data, standings, Constitution, and all article/recap/preview content.

### Minimal GitHub deployment from v24.5

Use `HUSCFFL-v24.5.1-Upgrade-Only.zip` to replace **only** `index.html`, `assets/app.js`, `assets/styles.css`, and `README.md`. The cache query version changes to `?v=24.5.1`. Do not overwrite `articles/`, `data/stories.json`, `data/rank-history.json`, player-stat files, Constitution or workflows from an older full-site archive.


## v24.5.2 — Correct title-game highlighting

**Base:** v24.5.1. **Scope:** Bracket match selection and final-game display.

- Uses Sleeper's placement field (`p`) and tournament round to distinguish the true championship from same-round placement games. **Gold** applies only to the championship (Week 17, `p: 1`), not the third-place match (`p: 3`).
- **Brown** applies only to the inverted Toilet Bowl last-place final (Week 16, losers-bracket placement `p: 3`, or absolute ninth/tenth placement `p: 9`), not the seventh-place match (`p: 1`).
- Corrects the result banner to select the placement-final matchup rather than any game from the last round. Other matchup borders remain neutral.
- Adds a small **🏆 trophy** icon inside the actual HUSCFFL Bowl matchup and its champion result, and a **💩 icon** inside the actual Toilet Bowl final and its confirmed last-place result. No emojis appear on third-place or seventh-place cards.
- If Sleeper omits placement metadata, this update intentionally does **not** guess which card is the championship; colored outlines and title result stay absent until identified.
- Retains existing bracket scores, advancement, standings, historical ranks, connected match paths, article recaps/previews, Constitution and workflows.

### Deployment from v24.5.1

Use **HUSCFFL-v24.5.2-Upgrade-Only.zip** and replace only `index.html`, `assets/app.js`, `assets/styles.css`, and `README.md`. Do not overwrite live article or generated data directories. Browser asset versions update to `?v=24.5.2` to load the new JavaScript.


## v24.5.3 — Toilet Bowl final and Home current-week correction

**Base:** v24.5.2. **Scope:** Postseason bracket match identification, Home preview week selection, and documentation only.

- Corrects the **2026 Week 16 Toilet Bowl last-place final**: Tampa Bay Tyranny vs Dalla Dalla Dallas. Utah Yetis vs District of Daebak is the seventh-place placement game.
- Identifies inverted Toilet Bowl finals from the **two Week 15 losers** (via Sleeper `t1_from`/`t2_from` loser references or recorded Week 15 outcomes), not from a generic placement `p` field. A commissioner-confirmed 2026 roster-ID fallback covers missing source links; it is not used for other seasons. Only the correct last-place final receives brown outlining and the poop emoji / result banner.
- Home postseason preview displays the **latest week with real matchup scoring or confirmed advancement**, instead of automatically showing the most distant published round. Sleeper's official NFL state provides a fallback for weeks without scores. Toilet Bowl remains capped at Week 16.
- Labels the other Week 16 Toilet Bowl matchup **7th-Place Match** rather than the last-place championship. No changes to championship bracket formulas, ranking movement, clinch badges, HPI, or matchup scoring.
- The newer week-by-week recaps, previews, generated `data/stories.json`, history, player scores, Constitution and GitHub Actions remain preserved when using the upgrade ZIP.

### Deploying from v24.5.2

Extract **HUSCFFL-v24.5.3-Upgrade-Only.zip** into the existing repository, replacing only `index.html`, `assets/app.js`, and `README.md`. The existing `assets/styles.css` is unchanged. Do not overwrite the live articles, `data/`, or workflows with the full archived website. Asset cache version: `?v=24.5.3`.

**Validation note:** This update has been tested against representative bracket fixtures; live Sleeper responses were not accessible to the build environment.


## v24.5.4 — Toilet Bowl connectors and inverted advancement correction

**Base:** v24.5.3.

- Fixes Week 15 Toilet Bowl checkmarks so a completed matchup highlights the **lower-scoring franchise**, not Sleeper's potentially conflicting losers-bracket `l` field. Uses verified pairing scores and a recorded decision; it does not declare a winner from partial live scores alone.
- Simplifies the **connected Toilet Bowl bracket** into a clearly identifiable last-place path: each of the two Week 15 matches links once to the Week 16 Tyranny vs. Dalla Dalla final. The Week 16 Yetis vs. Daebak seventh-place game remains visible but is a **separate placement match**, avoiding four overlapping and misleading connector paths.
- Uses a shared elbow column for consistent connected lines and recalculates their positions on resize and bracket refresh. Championship bracket connectors are preserved. Gold trophy and brown poop-final emphasis remain reserved for the correct finals.
- Maintains latest Home week selection, matchup scores, seedings, playoffs navigation, historical rank data, all published recaps and previews, Constitution and GitHub Actions.

### Deploying v24.5.4

Use **HUSCFFL-v24.5.4-Upgrade-Only.zip**. Replace only `index.html`, `assets/app.js`, `README.md` and retain all existing live `articles/`, `data/stories.json`, `data/rank-history.json`, `data/player-stats-*.json` and `.github/workflows/` files. Cache version is `?v=24.5.4`.


## v24.5.5 — Clean advancement-only brackets

**Base:** v24.5.4. **Scope:** Playoffs rendering and documentation, no league data or article changes.

- Only championship-advancement paths get connector lines: Week 15 Wild Card → Week 16 Semifinals → Week 17 HUSCFFL Bowl. Week 16 **5th-Place** and Week 17 **3rd-Place** placement cards remain visible, standalone and unconnected.
- Only the Week 15 losing-team paths lead to the Week 16 Toilet Bowl last-place final. The **7th-Place Match** remains a standalone card without a connector.
- Connector paths use soft rounded elbow curves, responsive positioning and recalculation on window resize. Toilet Bowl final is centered between its two opening-round feeders.
- Future matchups displaying an unconfirmed `0.00–0.00` are rendered as `—` until scoring or a recorded result is available. Genuine zero-point performances in an otherwise scored matchup are preserved.
- Gold championship outline and 🏆, brown Toilet Bowl final outline and 💩, original Week 15 scores, Home previews, standings, ranking history, auto-refresh and the full recap/preview article catalog remain unchanged.

### Minimal GitHub deployment from v24.5.4

Use **HUSCFFL-v24.5.5-Upgrade-Only.zip**, replacing only `index.html`, `assets/app.js`, `assets/styles.css`, and `README.md`. Verify the updated asset query version `?v=24.5.5`. **Do not replace** live articles, `data/stories.json`, `data/rank-history.json`, player-statistics exports, Constitution, or workflows with files from the archived full-site ZIP.
