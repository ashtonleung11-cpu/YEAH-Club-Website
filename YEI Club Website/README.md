# Youth Economics Advancement Hub — YEAH Club

A React + Vite website for the **Youth Economics Advancement Hub**, a student-founded and student-run club at **Miller Middle School**. The site introduces the club, its macroeconomics focus, student-led activities, AI discussions, and activities open to everyone.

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
| `/` | Short YEAH introduction and links to the club's main pages |
| `/signup` and `/login` | Create an account and log in after email verification |
| `/account` | View account details and log out |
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

- Use **Youth Economics Advancement Hub** consistently.
- Macroeconomics is the primary focus: GDP, GNP, inflation, employment, economic growth, and global trends.
- AI and emerging technology discussions explore possible effects on industries, employment, and financial opportunities.
- Activities include student-led presentations, interactive activities, Kahoot competitions, discussions, and real-world examples.
- YEAH is open to everyone, regardless of prior economics knowledge. Website accounts are optional. Club information, resources, and MONEYVERSE are publicly accessible.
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
    ClubIllustration.jsx  # Original YEAH graphic
    GameContainer.jsx     # Launch card for the standalone game
    Controls.jsx          # Keyboard and touch control guide
    Layout.jsx            # Sticky navigation, separate page links, Home button
    TownIllustration.jsx  # Original MONEYVERSE concept artwork
    ui.jsx                # Shared links and page introductions
  pages/                  # Club pages and optional website accounts
  styles/global.css       # Layouts, responsive styles, and component foundations
  styles/light.css        # Cream, teal, and pastel theme; navigation styling
  App.jsx                 # Routes
  main.jsx                # React entry point
../api/auth/              # Repository-level Vercel account function routes
server/accounts.js        # Better Auth, PostgreSQL, and verification mail
server/migrate-accounts.js # Initialize the account database
```

## Add downloadable club slides

The slideshow page displays an empty state until presentations are available. Add approved PDF, PPT, PPTX, PPS, PPSX, or ODP files to `src/assets/slides/`. The catalog discovers them automatically and displays a labeled Download link for each presentation. Filenames become titles; use readable filenames. Vite bundles the files into the production assets, and download links preserve their original filenames. Do not add sample or invented club presentations.

## Playable game

The Play MONEYVERSE button opens `/moneyverse/index.html` in a new browser tab. Vite serves that path from the sibling `MONEYVERSE Game` folder during development and includes the game files in `dist/moneyverse/` on production builds. Make gameplay changes in `MONEYVERSE Game` and build the website again to package them.

## Deploy to Vercel

Keep both project folders as siblings in the repository. In Vercel, use the repository root as Root Directory. The repository-level `vercel.json` installs and builds the website from `YEI Club Website`, writes its deployment output to the root `dist/`, and routes account requests to the repository-level `api/auth/` function.

The build includes MONEYVERSE at `/moneyverse/index.html`. Use Node.js 24.x or a supported version that meets the website package's requirement.

## Enable signup and login

Accounts require PostgreSQL, a random auth secret, and an SMTP sender. The Vercel project already has the club Gmail SMTP settings. Add the following in the project's Production Environment Variables.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Connection URL for the PostgreSQL account database |
| `BETTER_AUTH_SECRET` | A random secret with at least 32 characters |
| `APP_URL` | Public site origin, such as `https://your-project.vercel.app`. Vercel's production-domain variable is used when this is omitted. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Server-side settings for the verification sender |

Generate the auth secret with `openssl rand -hex 32`. Put secrets in Vercel or in the ignored `.env.local` file for local development. Before using accounts on Vercel, initialize the PostgreSQL database once. A local `.env.local` containing `DATABASE_URL` is enough for the migration.

```sh
npm ci
npm run auth:migrate
```

For local signup testing, use `.env.example` as a template for `.env.local`, set local account and SMTP test settings, and run `npm run dev`. Match `APP_URL` to the Vite URL. A verification email contains a link that expires after one hour, and a verified account can then log in. The site offers a resend action for expired or missing links.

## MONEYVERSE developer code

Set `MONEYVERSE_DEVELOPER_EMAIL` to the private recipient and `MONEYVERSE_DEVELOPER_CODE_SECRET` to a random 64-character hexadecimal secret in the Vercel production environment. The hourly `moneyverse-developer-code` schedule calls a private function that sends through the club’s SMTP service. The function uses PostgreSQL to record successful deliveries and skip repeat sends in the same hour.

A new code starts on the hour. The previous code stays valid for 20 minutes after the hour to cover scheduled email delivery. In the published game, choose **Pause → Enter developer code** and paste the latest code from the email to unlock bug-testing tools in that browser tab. Open a separate test save or copy your regular run into it. Use a built-in scenario, control time and events, adjust cash and actions, teleport, restore a checkpoint, or download a snapshot. **Return to regular game** switches back to the regular save.

## Credits

- YEAH graphic, brand mark, and MONEYVERSE town: original artwork for this website; no external game artwork.
- Interface icons: [Lucide](https://lucide.dev/license), ISC license.
- [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) and [Space Grotesk](https://github.com/google/fonts/tree/main/ofl/spacegrotesk): SIL Open Font License. Fonts and licenses are bundled in `public/fonts/`.

Game-project reflections, acknowledgments, and any required disclosures remain clearly labeled author placeholders on `GameProjectPage.jsx`. The student's required school explanation should be prepared separately according to the school's rules.

Artwork and fonts load locally. Website accounts use PostgreSQL and the configured SMTP sender.

## Verification

The production build and server-rendering checks for all eight pages plus the 404 fallback pass. Checks cover distinct page content, links to separate routes, accessible icon-only Home and Previous page controls on every secondary page, everyone-welcome wording, removal of enrollment language, and MONEYVERSE's secondary placement. Main body text, buttons, Home links, and pastel card text meet a 4.5:1 contrast ratio.

For a release check, open the production preview on desktop and mobile, follow Resources to MONEYVERSE, and start a game. Check the Next club meeting link and slideshow page.
