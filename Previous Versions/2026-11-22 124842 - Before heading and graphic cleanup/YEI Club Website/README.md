# Youth Economics Initiative — YEI Club

A React + Vite website for the **Youth Economics Initiative**, a student-founded and student-run club at **Miller Middle School**. The site introduces the club, its macroeconomics focus, student-led activities, AI discussions, and activities open to everyone.

**MONEYVERSE is an optional club resource**, with a launch page and game guide. It is not the main identity of the website.

## Run locally

Install [Node.js](https://nodejs.org/en/download) 22.12 or later, including npm, then open a terminal in this folder:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite, usually http://127.0.0.1:5173. Stop the server with Control-C. If `npm` is not found after installing Node, reopen your terminal.

The development machine did not initially have Node/npm on its shell PATH. A temporary standard Node 24.14.0 runtime at `/private/tmp/node-v24.14.0-darwin-arm64` was used for verification. Install Node normally for ongoing development; this project does not depend on that temporary runtime.

## Build and preview

```sh
npm run build
npm run preview
```

Production files are generated in `dist/`.

## Pages and hierarchy

The primary navigation is **Home · About · Activities · Resources**. All four navigation links open separate pages. Resources opens the resources page, where two prominent choices at the top lead directly to **MONEYVERSE** (the game launch page) and **club slide show** (a separate downloads page). The homepage is a short introduction with previews linking to those pages. Every secondary page has adjacent icon-only **Home** and **Previous page** controls below the sticky header. Both have accessible labels and hover tooltips. Previous page follows the site history, falling back to Home for a direct visit.

| Route | Contents |
| --- | --- |
| `/` | Short YEI introduction and links to the club's main pages |
| `/about` | Club purpose, macroeconomics and AI topics, everyone-welcome message |
| `/activities` | Presentations, Kahoots, discussions, possible competitions, and the next meeting section |
| `/resources` | Learning materials placeholder and optional MONEYVERSE resource |
| `/play` | MONEYVERSE launch page and controls |
| `/moneyverse/index.html` | Playable MONEYVERSE game |
| `/how-to-play` | MONEYVERSE rules, financial examples, and scoring |
| `/resources/moneyverse` | Game project background, development placeholders, credits |
| `/resources/slideshow` | Presentation downloads with an empty state until files are added |

Unknown routes display a helpful 404 page. Page changes update titles and descriptions and move focus to the main content. Section links scroll to and focus their destination. Mobile navigation supports Escape. A floating up-arrow appears after scrolling down 80 pixels and returns to the top of the current page. Reduced-motion preferences are respected.

## Club content

`src/content/club.js` holds the shared club name, description, focus areas, and activities, based on the founder's supplied summary.

- Use **Youth Economics Initiative** consistently.
- Macroeconomics is the primary focus: GDP, GNP, inflation, employment, economic growth, and global trends.
- AI and emerging technology discussions explore possible effects on industries, employment, and financial opportunities.
- Activities include student-led presentations, interactive activities, Kahoot competitions, discussions, and real-world examples.
- YEI is open to everyone, regardless of prior economics knowledge. There are no enrollment sections, registration forms, or gated resources.
- Economics competition participation is described as a possibility, not a confirmed event.

Add confirmed meeting times, room, and contact in the Next club meeting section of `src/pages/ActivitiesPage.jsx`. Add approved learning materials through Resources. No schedule, donation rules, election procedures, or officer details have been invented. The website does not resolve or amend the constitution's conflicting provisions.

## Project structure

```text
public/
  favicon.svg
  fonts/                  # Local fonts and their OFL licenses
src/
  assets/slides/          # Actual presentation files; intentionally empty
  content/club.js          # Shared, supplied club information
  content/resources.js     # The two Resources menu destinations
  content/slideshows.js    # Automatic slideshow download catalog
  components/
    ClubIllustration.jsx  # Original YEI graphic
    GameContainer.jsx     # Launch card for the standalone game
    Controls.jsx          # Keyboard and touch control guide
    Layout.jsx            # Sticky navigation, separate page links, Home button
    TownIllustration.jsx  # Original MONEYVERSE concept artwork
    ui.jsx                # Shared links and page introductions
  pages/                  # One component per route
  styles/global.css       # Layouts, responsive styles, and component foundations
  styles/light.css        # Cream, teal, and pastel theme; navigation styling
  App.jsx                 # Routes
  main.jsx                # React entry point
```

## Add downloadable club slides

The slideshow page displays an empty state until presentations are available. Add approved PDF, PPT, PPTX, PPS, PPSX, or ODP files to `src/assets/slides/`. The catalog discovers them automatically and displays a labeled Download link for each presentation. Filenames become titles; use readable filenames. Vite bundles the files into the production assets, and download links preserve their original filenames. Do not add sample or invented club presentations.

## Playable game

The Play MONEYVERSE button opens `/moneyverse/index.html` in a new browser tab. Vite serves that path from the sibling `MONEYVERSE Game` folder during development and includes the game files in `dist/moneyverse/` on production builds. Make gameplay changes in `MONEYVERSE Game` and build the website again to package them.

## Deploy to Vercel

Keep both project folders as siblings in the deployment source. Set the Vercel project root to `YEI Club Website` and allow the build to read the sibling `MONEYVERSE Game` folder. Use these build settings.

- Framework: **Vite**
- Install command: **npm ci**
- Build command: **npm run build**
- Output directory: **dist**
- Node version: **24.x**, or a supported version meeting `package.json`'s requirement

`vercel.json` serves client-side routes through the website entry point and leaves the game files at their static paths. The `dist` folder contains both projects for static hosting.

## Credits

- YEI graphic, brand mark, and MONEYVERSE town: original artwork for this website; no external game artwork.
- Interface icons: [Lucide](https://lucide.dev/license), ISC license.
- [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) and [Space Grotesk](https://github.com/google/fonts/tree/main/ofl/spacegrotesk): SIL Open Font License. Fonts and licenses are bundled in `public/fonts/`.

Game-project reflections, acknowledgments, and any required disclosures remain clearly labeled author placeholders on `GameProjectPage.jsx`. The student's required school explanation should be prepared separately according to the school's rules.

Artwork and fonts load locally. No third-party runtime services or analytics are configured.

## Verification

The production build and server-rendering checks for all eight pages plus the 404 fallback pass. Checks cover distinct page content, links to separate routes, accessible icon-only Home and Previous page controls on every secondary page, everyone-welcome wording, removal of enrollment language, and MONEYVERSE's secondary placement. Main body text, buttons, Home links, and pastel card text meet a 4.5:1 contrast ratio.

For a release check, open the production preview on desktop and mobile, follow Resources to MONEYVERSE, and start a game. Check the Next club meeting link and slideshow page.
