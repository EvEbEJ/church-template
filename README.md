# Trinity Chapel Website

A responsive, data-driven church website built with React, Vite, Tailwind CSS, and an Express API. It includes a landing page, reusable content pages, and shared listing pages for sermons, blog posts, events, and staff. Sermons and blog posts are managed in SQLite; the JSON files provide repeatable initial content. Other placeholder content lives in `server/data/`.

## Requirements

- Node.js 20 or newer
- npm

## Setup

From the repository root, install all workspace dependencies:

```bash
npm install
```

Copy the example server environment file:

```bash
cp server/.env.example server/.env
```

SQLite is used in both development and production; no database server or account is
required. Set `DATABASE_PATH` in `server/.env` to the database file. The example setting
`./var/church-template.sqlite3` resolves to `server/var/church-template.sqlite3`, outside
the public and build folders and ignored by Git. You can use an absolute path for a
persistent production volume.

Apply the database migrations and create the first admin account:

```bash
npm run migrate --workspace server
npm run admin:create --workspace server
```

The account command prompts for a username and a password without echoing the password.
Passwords are stored as scrypt hashes. There are no default admin credentials or public
account registration. The server also applies pending migrations during startup. All
migrations are SQLite SQL files in `server/migrations/` and run transactionally.

SQLite is configured with foreign-key enforcement, WAL journaling, and a 5-second busy
timeout. Keep the database on a local persistent filesystem that supports SQLite locking;
do not place it on an ephemeral filesystem or a network share that does not provide
SQLite-compatible locking. In production, mount a durable volume and set `DATABASE_PATH`
to a file on that mount. Backups are not a replacement for persistent storage.

## Run in development

```bash
npm run dev
```

The Vite site is available at [http://localhost:5173](http://localhost:5173). Its `/api` requests are proxied to the Express API at [http://localhost:4000](http://localhost:4000).

Set `PORT` in `server/.env` to change the API port. If needed, set `VITE_API_TARGET` to
the matching Express API origin for the Vite proxy and admin route checks.

## Project structure

```text
client/
  public/images/              Landing page and card images
  src/
    components/               Landing page sections and shared page templates
      blocks/                 Reusable blocks for JSON-driven content pages
      listings/               Sermon, blog, event, and staff cards
    config/listings.js        Listing page titles, filters, and card configuration
    config/details.js         Detail page routes, metadata, and section configuration
    hooks/useListing.js       Listing data fetching and URL-backed state
    hooks/useDetail.js        Detail data fetching with request cancellation
    utils/                    Date, detail navigation, video embed, and calendar helpers
    admin/                    Admin login, workspace layout, and isolated styles
    api.js                    Frontend API helpers
    App.jsx                   Landing, listing, detail, and content routes
server/
  controllers/                API request handlers
  data/                       JSON content for pages and listings
    pages/                    Individual content pages by slug
  migrations/                 Ordered SQLite schema migrations
  scripts/                    Migration runner and admin account setup
  db.js                       SQLite connection configured by DATABASE_PATH
  routes/                     Express route definitions
  utils/listingQuery.js       Shared listing filters, sorting, facets, and pagination
```

The four listing routes (`/sermons`, `/blog`, `/events`, and `/staff`) use the shared
`ListingPage` component, with per-type settings in `client/src/config/listings.js` and
type-specific cards in `client/src/components/listings/`. Listing search, filters, sort,
and pagination are synchronized with the URL. The landing page, listings, facets, and details read published sermons and posts from SQLite
and events from their JSON data file. Sermon, blog, and event detail routes use the shared
`DetailPage` component and settings in `client/src/config/details.js`.
Ministry category cards link to events filtered by category; Sunday Worship is listed with
service times rather than in the events collection.

## Placeholder content and images

- Church information: `server/data/info.json`
- Sermons: `server/data/sermons.json`
- Blog posts: `server/data/posts.json`
- Events: `server/data/events.json`
- Staff: `server/data/staff.json`
- Landing-page and content images: `client/public/images/`

Some sermon audio, video, and notes URLs are examples/placeholders; replace them with the
church's published media URLs and files before launch.

## Landing page reveals

The reusable `Reveal` component in `client/src/components/Reveal.jsx` is used only by the
landing page. It observes elements with one shared `IntersectionObserver`, reveals each
once, and leaves elements visible if JavaScript, the observer, or motion support is
unavailable. The available `animation` values are `fade-up` (default), `fade-in`,
`fade-left`, `fade-right`, and `scale-in`; `delay` accepts milliseconds.

Adjust the shared duration, distance, and easing in `client/src/index.css` with
`--reveal-duration`, `--reveal-distance`, and `--reveal-easing`. Reduced-motion preferences
disable transitions and transforms and show the final state immediately. Elements already
visible on first paint are not scroll-animated, and keyboard focus reveals an element at once.

## Giving page

The `/give` page reads its content from `server/data/giving.json` through `GET /api/giving`.
It only links to an external giving provider; the site does not process payments, collect
payment details, or embed provider forms or scripts. Replace the example content and URLs
with the church's information before launch. Provider URLs must use `https://`; invalid
URLs are omitted from the API response and logged by the server.

| Field | Purpose |
| --- | --- |
| `providerName` | Name of the external giving provider. |
| `givingUrl` | HTTPS destination for the Give Online action. Change this value to switch providers. |
| `manageGivingUrl` | Optional HTTPS destination for managing recurring gifts; omit or leave empty to hide the link. |
| `navLinkTarget` | `page` sends the navigation button to `/give`; `provider` sends it to `givingUrl` in a new tab. |
| `headline`, `intro` | Page heading and introductory message; `intro` is also used for the meta description. |
| `scripture` | Optional `text` and `reference`; leave the object empty or omit its text to hide this section. |
| `securityNote` | Optional note displayed beside the secure-giving icon; leave empty to hide it. |
| `funds` | Optional array of designation cards, each with a `name` and optional `description`; use an empty array to hide the section. |
| `otherWays` | Optional object containing the other-way cards below; omit it or leave all entries empty to hide the section. |
| `otherWays.textToGive` | Optional `number` and `keyword` for a text-to-give card; both are needed to display it. |
| `otherWays.mail` | Optional `payableTo` and `address` array for the check-by-mail card; leave both empty to hide it. |
| `otherWays.inPerson` | Optional in-person giving instructions; leave empty to hide the card. |
| `otherWays.recurring` | Optional recurring-gift instructions; leave empty to hide the card. |
| `otherWays.assets` | Optional asset-gift `description` and `contactEmail`; leave both empty to hide the card. |
| `otherWays.matching` | Optional employer-matching information; leave empty to hide the card. |
| `transparency.taxStatement`, `transparency.ein`, `transparency.receipts` | Optional tax, organization, and receipt information. Each empty field is hidden; the section is hidden if no transparency content remains. |
| `transparency.reportUrl`, `transparency.reportLabel` | Optional HTTPS annual-report link; both values are needed to display it. |
| `contact.name`, `contact.email`, `contact.phone` | Optional giving contact details; invalid email and phone values are not linked. |
| `faq` | Optional array of question-and-answer entries; use an empty array to hide the FAQ. |

For any optional item, leave its value empty or omit it to hide the corresponding content.
To change the provider, update `givingUrl` (and `manageGivingUrl` if applicable) to the
provider's HTTPS giving page. Set `navLinkTarget` to `page` to keep visitors on this site's
giving information, or to `provider` to send the navigation button directly to the giving
provider. The navigation uses `/give` until its configuration loads and is hidden if that
configuration request fails.

## Data-driven content pages

Content pages are served by `GET /api/pages/:slug` and rendered at `/:slug`. The four
documents in `server/data/pages/` seed the SQLite page store; the admin editor can update
their text without changing the page structure. New pages are not yet creatable in admin.
For a seed document, `slug` must use lowercase letters, numbers, and hyphens. Choose
`editorial`, `visual`, or `guide` for `variant`, then provide a `title`, `subtitle`, and `blocks` array.
`heroImage` and `heroImageAlt` are optional page-level fields. The visual variant uses them for its
full-width hero; the guide variant displays a smaller banner. Set `heroImagePosition` to `bottom` to
keep the bottom edge centered when cropping a visual hero; otherwise the image remains centered.

Each block has a `type` and the fields listed below. Headings are optional unless noted, and any
block image should include a descriptive `imageAlt`.

| Type | Fields |
| --- | --- |
| `richText` | Optional `heading`; `body` array of paragraphs |
| `imageText` | `heading`, `body` array, `image`, `imageAlt`, `imagePosition` (`left` or `right`); optional `link` (`label`, `to`), `layout` (`spacious`), `imageCrop` (`top` or `two-thirds`, with a 4:3 crop), and visual `surface` (`neutral`, `white`, or `primary`; `white` uses `neutral-100`) |
| `cardGrid` | Optional `heading`; `cards` array with `title`, `text`, optional `image`, `imageAlt`, and `link` (URL string) or `href` for a clickable card. Legacy `link` objects with `href` are also supported. |
| `accordion` | Optional `heading`; `items` array with `question` and `answer` |
| `callout` | `title`, `text`, optional `tone` (`success` or `warning`) and `button` (`label`, `href`) |
| `steps` | Optional `heading`; `steps` array with optional `number` and required `title`, `text` |
| `quote` | `text`; optional `attribution` |
| `cta` | `heading`, `text`; optional `buttons` array of up to two `label` plus either `href` or landing-page `section` (`visit`, `sermons`, `ministries`, `contact`) |

Sample pages:

- [Beliefs](http://localhost:5173/beliefs) — editorial
- [Ministries](http://localhost:5173/ministries) — visual
- [Plan Your Visit](http://localhost:5173/plan-your-visit) — guide
- [About Us](http://localhost:5173/about) — visual

About Us is a normal data-driven content page initially defined in
`server/data/pages/about.json`. Page files are imported once when missing; the importer
does not overwrite database edits. Use `/admin/pages` to save text as a draft, preview it,
and publish it. The editor does not expose page variants, block types/order, layout,
surfaces, images, or link destinations. To change page structure, edit the seed JSON and
apply the change through a deliberate code/data update rather than the admin editor.
Internal paths use client-side navigation; external destinations open as ordinary links.

## Listing pages

The shared listing pages are available at [Sermons](http://localhost:5173/sermons),
[Blog](http://localhost:5173/blog), [Events](http://localhost:5173/events), and
[Staff](http://localhost:5173/staff). Sermons and posts are stored in SQLite and initially
imported from `server/data/sermons.json` and `server/data/posts.json`; events and staff
remain in `server/data/events.json` and `server/data/staff.json`.
These are functional listing pages. Individual items are available at
`/sermons/:slug`, `/blog/:slug`, and `/events/:slug`.

| Type | Fields |
| --- | --- |
| Sermons | Shared fields plus `speaker`, optional `series`, `scripture`, `mediaType` (`video`, `audio`, or `both`), `mediaUrl`, optional `videoUrl`, `audioUrl`, `notesUrl`, `discussionQuestions`, and `transcript` |
| Posts | Shared fields plus `author`, `readingTime` (minutes), optional `authorBio` and `authorPhoto` |
| Events | Shared fields plus `startTime`, `endTime`, `location`, `contactName`, and `cost`; optional `recurring`, `registrationUrl`, `address`, `contactEmail`, and `whatToBring` |
| Staff | `name`, `role`, `photo`, `photoAlt`, `shortBio`, `fullBio`, optional `email`, `order` |

Sermons, posts, and events share `slug`, `title`, ISO date-only `date`, `summary`, `image`,
`imageAlt`, `category`, and `tags`.

`GET /api/:type` accepts `page` (default 1), `limit` (default 9), `q`, `category`, `tag`,
`series`, `speaker`, `year`, `when` (`upcoming` or `past`, events only), and `sort`
(`newest` or `oldest`). It returns `{ items, total, page, pageSize, totalPages, facets }`;
facets are calculated from the full dataset. Staff ignores filters and pagination and is
returned in `order`. Draft sermons and posts are excluded from public listings and facets.
`client/src/hooks/useListing.js` handles the API request, aborts stale
requests when query state changes, and keeps the query string in sync.

To add a listing type, add its data array under `server/data/`, register the type in
`server/controllers/listingsController.js`, add a card component and config entry in
`client/src/config/listings.js`, then register its route in `client/src/App.jsx`.

## Detail pages

`GET /api/:type/:slug` returns detail data for `sermons`, `posts`, and `events` (the blog
route uses the `posts` type). The slug must contain lowercase letters, numbers, or hyphens.
Its response is `{ item, related, prev, next }`: `related` contains up to three related
items; `prev` and `next` are `{ slug, title }` references for neighboring sermons or posts,
and are `null` for events.

Detail items can include a `body` array using the same block types and fields documented in
[Data-driven content pages](#data-driven-content-pages). For example:

```json
{
  "type": "richText",
  "heading": "A message of hope",
  "body": ["A first paragraph.", "A second paragraph."]
}
```

Sermon detail fields include `videoUrl` (YouTube or Vimeo), `audioUrl`, `notesUrl`,
`discussionQuestions` (string array), and `transcript`. Posts can include `authorBio` and
`authorPhoto`. Events can include `address`, `contactName`, `contactEmail`, `cost`, and
`whatToBring` (string array). The event page can download a calendar `.ics` file and adds
a weekly recurrence rule when `recurring` indicates a weekly event.

Create and edit sermons and posts in ``/admin/sermons` and `/admin/posts`. New items begin
as drafts; use Publish to make an item public. Editing never changes its slug. Deletion
uses a retained database tombstone so later imports cannot restore deleted items. Events
remain in `server/data/events.json`; include a valid slug and any desired body blocks.
Detail page types are configured in `client/src/config/details.js`.

Example pages with the included placeholder data:

- Sermon: [Hope for the Journey](http://localhost:5173/sermons/hope-for-the-journey)
- Blog post: [Small Practices of Hope](http://localhost:5173/blog/small-practices-of-hope)
- Event: [Community Breakfast](http://localhost:5173/events/community-breakfast-2027-01)

The detail pages update Open Graph and Twitter metadata in the browser. Most social media
crawlers do not execute client-side JavaScript, so rich link previews will require
server-side rendering or a prerender step in the future; SSR/prerendering is not included.

## Admin area

The unlinked `/admin` area uses the same React application, but its login and workspace
layout are separate from public navigation and styles. Express protects `/admin` routes
and `/api/admin/*` endpoints with server-side SQLite sessions. The session cookie is
HTTP-only, SameSite strict, and Secure in production. Session tokens are stored as SHA-256
hashes in SQLite. Login attempts are rate-limited to five per IP in a 15-minute window,
with rate-limit state stored in SQLite. State-changing authentication requests require a
same-origin request, and admin responses include `noindex` directives. Add schema changes
as numbered SQLite SQL files in `server/migrations/`; the migration runner applies each
file once and records it in `schema_migrations`.

The admin workspace manages the four existing content pages, sermons, and blog posts. Its
API requires an authenticated session for reads and writes, and same-origin checks for every
content change. Page drafts are visible only through the authenticated admin preview;
public page reads and the page index continue to serve published content in their original
response formats. Sermon and post drafts never appear in public listings, details, related
items, previous/next navigation, facets, or landing-page selections. Public listing and
detail response shapes are unchanged.

Migration `002_content_items.sql` stores each record's fields as validated JSON text with
SQLite `json_valid` checks and a unique `(type, slug)` key. On startup, the server imports
missing records from `server/data/sermons.json` and `server/data/posts.json`. To repeat the
import manually after adding JSON records, run:

```bash
npm run content:import --workspace server
```

The import is safe to repeat: it inserts missing records only, never overwrites existing
admin edits, and never revives deleted records. Existing JSON records are imported as
published; create future drafts in the admin workspace.

`richText.body` continues to support its original plain paragraph strings. A paragraph
may instead use structured inline nodes:

```json
{
  "type": "paragraph",
  "children": [
    { "text": "Bold and italic", "bold": true, "italic": true },
    { "text": " with a link", "href": "/sermons/hope-for-the-journey" }
  ]
}
```

Only bold, italic, and links are supported. Links must be HTTPS URLs without credentials
or same-site paths beginning with one `/`; protocol-relative paths, backslashes, control
characters, and empty links are rejected. Content is rendered as React elements rather
than HTML. The admin editor applies the same restrictions and pastes plain text.

Migration `003_editable_pages.sql` stores each page's published and optional draft
documents as JSON text with SQLite `json_valid` checks. On startup, missing page records
are imported from `server/data/pages/`. Re-run that insert-only import after adding a new
seed page:

```bash
npm run pages:import --workspace server
```

Page text updates are restricted to existing text fields and validated on the server. The
published document remains unchanged until Publish; the preview route requires an admin
session and is marked `noindex`. This phase covers only the existing JSON-backed pages;
landing, contact, and giving page editing remains deferred for separate approval.

Run the API and client checks with `npm test --workspace server` and
`npm run build --workspace client`.

### SQLite backup and restore

Create a consistent online backup while the server is running by choosing a new destination
file. With npm workspaces, put the workspace selector before the forwarded script argument:

```bash
npm run db:backup --workspace server -- /secure/backups/church-2026-12-26.sqlite3
```

The backup uses SQLite's online backup API, refuses to overwrite an existing file, and
sets restrictive file permissions. Store backups on a separate secure persistent location
and copy them off-host according to your retention policy. To restore, stop the app, keep
a separate copy of the current database, and replace the configured database file with a
verified backup. Remove stale `-wal` and `-shm` sidecars for the old database after
stopping the app and before restoring. For example:

```bash
cp /secure/backups/church-2026-12-26.sqlite3 /path/on/persistent-volume/church-template.sqlite3
```

Set `DATABASE_PATH` to that restored path, then start the app. Do not copy a database while
the app is running with ordinary file-copy commands; use `db:backup` so the WAL contents
are included consistently. Ensure the production host preserves the `DATABASE_PATH`
volume across deploys, restarts, and instance replacement.

## Contact and prayer requests

The `/contact` page provides a general contact form, a private prayer-request form, church
contact information, service and office hours, and a map. Its information comes from
`GET /api/info`. Ministry options are shared from `server/data/ministries.json` through
`GET /api/ministries`.

The forms submit to:

- `POST /api/contact` — name, email, optional phone, topic, optional ministry, and message
- `POST /api/prayer` — optional name and email, request, and required sharing preference

Both endpoints validate and trim all submitted fields on the server. They accept only the
documented fields and values, limit request bodies to 20 KB, and return `400` field errors
for invalid submissions. Each endpoint allows five submissions per IP in 15 minutes and
returns `429` when that limit is reached. A hidden honeypot and a three-second minimum
submission time provide additional basic spam protection.

### Email configuration and local testing

The server reads these optional delivery settings from `server/.env` (see
`server/.env.example`):

| Variable | Purpose |
| --- | --- |
| `SMTP_HOST`, `SMTP_PORT` | SMTP server hostname and port |
| `SMTP_USER`, `SMTP_PASS` | SMTP authentication credentials |
| `MAIL_FROM` | Sender address/name for outgoing mail |
| `CONTACT_TO_EMAIL` | Recipient for general messages |
| `PRAYER_TO_EMAIL` | Recipient for prayer requests |

With the SMTP settings and recipient unset/incomplete outside production, submissions are
appended to the local JSON-lines backup and printed to the server console for development.
To test actual delivery, put credentials for a test SMTP inbox (for example, an isolated
Mailtrap inbox) in `server/.env`, set both recipient variables, restart `npm run dev`, wait
at least three seconds after opening either form, then submit and check that inbox. Do not
use a real church mailbox for test messages.

Each accepted submission is also appended to `server/data/submissions/contact.jsonl` or
`server/data/submissions/prayer.jsonl`. This directory is gitignored. Submissions contain
personal information, and prayer requests may be especially sensitive: restrict access to
the server logs and backup files, use secure storage and retention practices, and do not
copy this data into issue trackers or public logs. Development console output is the only
intentional logging of submission contents; IP addresses are not stored in these files or
included in application logs.

To try the forms locally, run `npm run dev`, then visit
[http://localhost:5173/contact](http://localhost:5173/contact). The contact tab can be
prefilled for outreach at
[http://localhost:5173/contact?topic=get-involved&ministry=outreach](http://localhost:5173/contact?topic=get-involved&ministry=outreach);
the prayer form is directly linkable at `/contact?tab=prayer`. Submit either form after
three seconds to exercise the development flow.

Run the server-side validation tests with `npm test --workspace server`.

## Not-found pages and production routing

The reusable `NotFound` component in `client/src/components/NotFound.jsx` is used for
unknown content pages and unmatched site routes. Detail pages use it in contextual mode
with a return link to the relevant listing. Edit the `popularPages` array in that component
to change the popular-page cards. Site-wide not-found pages can also suggest close matches
from the static route names and the content-page index returned by `GET /api/pages`.

The client normalizes uppercase paths and trailing slashes. In production, build the client
with `npm run build --workspace client` before starting the server with
`NODE_ENV=production npm run start --workspace server`. Express serves `client/dist` and
returns the app shell for client-side routes, while requests for missing files with an
extension return a real 404. Unknown `/api/*` requests return JSON 404 responses.

Because routing is client-side, an unknown page URL generally receives the app shell with
HTTP 200 unless the server itself knows the requested route is invalid. Visitors still see
the not-found page, and its `noindex` metadata tells search engines not to index it. A
server-side rendering or prerender step would be needed to return true page-level 404
statuses later; neither is included.

To check the not-found behavior locally, try `/does-not-exist`, `/foo/bar/baz`, `/sermon`,
and `/sermons/not-a-real-slug`. `/Sermons/` should normalize to `/sermons`. In production,
`/images/missing.jpg` should return a 404 rather than the app shell.
