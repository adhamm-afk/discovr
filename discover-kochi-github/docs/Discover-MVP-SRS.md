# Discover — MVP Software Requirements Specification

---

| Document field | Value |
| --- | --- |
| Version | 1.2 |
| Date | 2026-12-05 |
| Status | Draft for team review |
| Product | Discover |
| Audience | Five-member project team |
| Launch area | Kochi, Kerala |
| Data approach | Curated Kochi places plus user reviews and photos |

## 1. Purpose

This specification defines the first focused version of Discover: a responsive website that helps people find a place or local experience around Kochi, check practical visit information, share a rating, review, and photos, and open directions in Google Maps. Admins can check content and keep place information accurate.

It is intended to help the five-person team divide implementation, agree what “done” means, and avoid adding features outside the selected MVP.

## 2. Product summary

Discover is for visitors and local residents who want to find a nearby place based on what they are interested in and how far they are willing to travel. The MVP provides a curated set of Kochi-area listings and a simple discovery-to-directions flow. People can browse without an account; signing in is required to contribute ratings, reviews, and photos.

Discover is **not** a booking, payment, or navigation service. Google Maps provides the actual route after the visitor chooses Directions.

### 2.1 MVP goals

1. Help a visitor find relevant Kochi-area places using search, category, and distance.
2. Show enough practical information for a visitor to decide whether to go.
3. Make it easy to open directions to a selected place.
4. Let signed-in visitors share ratings, written reviews, and up to three photos per review.
5. Let authorized admins verify and maintain places and review community content after it is published.
6. Keep the release focused enough for a five-person team to build and test.

### 2.2 Out of scope

The MVP does not include saving/favorites, new place submissions from visitors, events, video previews, recommendations or “Surprise Me,” live GPS, an interactive map, booking, payments, or a multi-city Kerala directory.

## 3. Current prototype and target release

The current web mockup demonstrates discovery and place-detail screens with sample data. It supports text search, category selection, a distance slider, distance sorting, empty-result feedback, and a Google Maps directions link. Authentication, persistent reviews/photos, an admin dashboard, and database-backed place editing have not been built.

The MVP uses Replit sign-in for account identity and Replit App Storage for image files. PostgreSQL stores place, review, and photo metadata. Public discovery remains available without signing in.

For this MVP:

- Limit the curated directory to Kochi and nearby areas.
- Persist place records, review text, ratings, moderation state, and photo metadata so changes survive reloads and are visible to other users.
- Publish reviews and photos immediately; admins may review them afterward and hide or remove invalid content.
- Protect admin actions on the server as well as in the interface. Regular users must not be able to grant themselves admin access.
- Use a fixed Kochi reference point or an explicitly curated Kochi-area starting point for distance calculations. Do not request device location.
- Clearly label estimated distances. Keep sample/demo place data visibly identified until its details have been verified.
- Use Replit App Storage for persistent photo files and store only their references and metadata in PostgreSQL.
- Limit each review image to 5 MB and allow JPEG, PNG, or WebP files.

## 4. Users and roles

| User / role | Need |
| --- | --- |
| Visitor | Search for nearby places, inspect details, and open directions without creating an account. |
| Signed-in member | Rate a place, write a review, and attach up to three photos to a review. |
| Admin | Inspect places and published community content; edit or remove place records and hide or remove invalid reviews/photos. Admin privileges are assigned through an owner-controlled process. |

## 5. User journeys

### 5.1 Find a place

1. Visitor opens the discovery page.
2. Visitor optionally enters a search term, chooses a category, and adjusts the distance radius.
3. The website shows matching places ordered from nearest to farthest.
4. Visitor opens a place card to see its details.
5. Visitor chooses Directions to open Google Maps in a new tab.

### 5.2 Handle no matches

1. Visitor applies search or filters.
2. No places match.
3. The website explains that there are no matches and offers a way to widen the radius, change the query/category, or reset filters.

### 5.3 Handle an unavailable place

If a visitor opens an unknown or removed place URL, the website shows a clear not-found message and a link back to discovery.

### 5.4 Contribute a review

1. Visitor chooses to rate or review a place.
2. If signed out, the website offers the Replit sign-in flow and returns the visitor to the review flow.
3. Signed-in member submits a 1–5 star rating, written review, and optionally up to three photos.
4. The review and photos appear on the place page immediately and remain visible unless an admin action changes their visibility.

### 5.5 Manage places and community content

1. An admin opens the protected admin dashboard.
2. Admin inspects place details and recently published reviews/photos.
3. Admin marks content as checked, edits place information, or removes an invalid place or contribution.
4. Changes persist and update the public discovery and detail pages.

## 6. Functional requirements

### FR-01 — Public discovery

The website shall allow visitors to use discovery and place details without signing in or creating an account.

### FR-02 — Curated Kochi directory

The website shall show curated sample places in Kochi and nearby areas. Each listing shall have a stable unique ID, name, area, category or categories, short description, coordinates, and an image or image fallback.

### FR-03 — Starting area and distance

The website shall use a Kochi-area reference point for distance calculations and show that distances are estimates. It shall not request or store device GPS coordinates.

The visitor shall be able to adjust the search radius. The initial mockup uses a 2–30 km range and a 12 km default; the team may tune those values during implementation while keeping the radius understandable and visible.

### FR-04 — Text search

The visitor shall be able to search place names, areas, descriptions, and categories. Search shall ignore letter case and leading or trailing spaces.

### FR-05 — Category filter

The visitor shall be able to select one category or “All.” The initial category set is Food, History, Culture, Adventure, Nature, and Local.

### FR-06 — Combined filtering and ordering

Search, category, and distance filters shall work together. Results shall be limited to places matching every active condition and sorted by estimated distance, nearest first.

### FR-07 — Result cards

Each result card shall show the place name, area, category, image, and estimated distance from the selected reference point. Selecting a card shall open that place’s detail page.

### FR-08 — Empty results and reset

When there are no matching places, the website shall show a useful empty state. When filters are active, the visitor shall be able to reset them to the initial discovery state.

### FR-09 — Place details

The detail page shall show the place name, area, categories, image, description, and available practical details. The curated record should include opening hours, best time to visit, entry/cost information, budget indication, coordinates, and getting-there guidance when known.

The detail page shall mark sample or unverified information clearly. It shall not present illustrative values as guaranteed facts.

### FR-10 — External directions

The detail page shall provide a Directions action that opens Google Maps with the selected place’s coordinates as the destination. It shall open in a new tab and use safe external-link attributes.

### FR-11 — Invalid place

If a place ID cannot be found, the website shall show a not-found state and a link back to the discovery page.

### FR-12 — Sign-in and account creation

The website shall use Replit sign-in to identify members. Browsing, search, place details, and directions shall remain available while signed out. Signing in shall be required to submit a rating, review, or photo.

### FR-13 — Ratings and reviews

A signed-in member shall be able to submit a 1–5 star rating and written review for a place. The place detail page shall show published reviews and an aggregate rating based on published ratings. Reviews shall be published immediately, not held for approval.

### FR-14 — Review photos

A signed-in member shall be able to attach up to three JPEG, PNG, or WebP image files of up to 5 MB each to one review. The interface shall show selected images and upload progress, reject unsupported or oversized files with a clear message, and display successfully uploaded photos with that review.

Photo bytes shall be stored in Replit App Storage, outside PostgreSQL. The application shall persist their storage references and related metadata. The server shall issue upload URLs only to signed-in users and serve an image publicly only while its review is public.

### FR-15 — Admin access

The website shall provide an admin dashboard that is accessible only to accounts assigned the admin role by an owner-controlled process. Admin privileges shall be checked by the server for every administrative action; hiding admin links in the interface alone is insufficient.

### FR-16 — Place validity and management

The admin dashboard shall show the curated place records and allow an admin to inspect validity, edit place information, and remove a place from the public directory. Updates and removals shall persist and be reflected in search results and place details.

### FR-17 — Review and photo moderation

The admin dashboard shall allow admins to inspect published reviews and photos, mark them as checked, and hide or remove invalid content. Newly submitted reviews and photos shall remain visible until an admin action changes their visibility.

### FR-18 — Persistent community data

Ratings, reviews, photo references, place edits, and moderation actions shall persist across reloads and be visible to other sessions. The server shall derive the signed-in user identity and ownership from the authenticated session, not from client-supplied IDs.

## 7. Data requirements

### 7.1 Place record

| Field | Required | Purpose |
| --- | --- | --- |
| `id` | Yes | Stable unique URL identifier. |
| `name` | Yes | Display name. |
| `area` | Yes | Neighborhood or locality. |
| `categories` | Yes | One or more supported categories. |
| `description` | Yes | Short, useful summary. |
| `coordinates` | Yes | Latitude and longitude used for distance and directions. |
| `image` | Yes, or fallback | Local image for the listing. |
| `hours` | Recommended | Opening or operating hours, when known. |
| `bestTime` | Optional | Suggested visit time, when known. |
| `entryFee` / `budget` | Recommended | Entry cost or general cost indication, when known. |
| `gettingThere` | Optional | Brief local arrival guidance. |
| `thingsToDo` | Optional | A small set of useful activity tips. |

### 7.2 Review and photo records

Each review shall be associated with one place and the authenticated author, and shall contain a 1–5 rating, written text, creation/update times, and a visibility/moderation state. A review may reference zero to three uploaded photos.

Each photo record shall contain a storage reference, owning review, uploader, image content type, and upload time. Do not store image bytes in PostgreSQL. Validate file type and size on the server before accepting a photo reference.

The application shall record enough moderation state to distinguish newly published content from content checked or hidden by an admin.

### 7.3 Data quality

- IDs must be unique and stable.
- Coordinates must be valid latitude/longitude values and point to the intended place.
- Listings must be within the agreed Kochi launch coverage.
- Unknown values must be omitted or labeled “Not available”; they must not be invented.
- Sample hours, prices, and descriptions must be identified as illustrative until verified.
- Image alternative text must describe the image or place meaningfully.
- User identity, review ownership, and admin permissions must come from trusted server-side authentication/authorization.

## 8. External interfaces and constraints

| Interface | Requirement |
| --- | --- |
| Web browser | The website shall work in current desktop and mobile browsers. |
| Google Maps | Directions shall open Google Maps using the selected place’s coordinates. Discover does not calculate or display the route itself. |
| Authentication | Replit sign-in identifies contributors; browsing stays available to signed-out visitors. |
| Application data | PostgreSQL shall persist places, reviews, ratings, photo metadata, and moderation state. The API shall validate requests and enforce permissions. |
| Photo storage | Replit App Storage stores image bytes outside PostgreSQL. The database stores file references and moderation-related metadata. |

## 9. Non-functional requirements

### NFR-01 — Responsive layout

Discovery and detail pages shall remain usable on narrow mobile screens and wider desktop screens without horizontal page scrolling.

### NFR-02 — Accessibility

Controls shall have accessible labels, keyboard focus shall be visible, images shall have useful alternative text, and status/empty messages shall be understandable without relying on color alone.

### NFR-03 — Usability

The visitor shall be able to move from a result card to place details and then to directions without an account or unrelated setup steps.

### NFR-04 — Performance

Search and filtering on the curated dataset shall update promptly without requiring a page reload. Images should be sized and compressed appropriately for web use.

### NFR-05 — Privacy

The website shall not request device location. Only collect account and contribution data needed for sign-in, reviews, and moderation. Do not expose private authentication details or storage credentials to the browser.

### NFR-06 — Reliability and clarity

Missing images, empty results, invalid place URLs, and unavailable optional listing details shall not break the page. The interface shall explain sample content and estimated distance clearly.

### NFR-07 — Authorization and upload safety

The API shall reject unauthorized review, upload, and admin actions. Only authenticated users may submit reviews/photos; only admins may edit/remove places or moderate content. The server shall validate rating range, review length, photo count, file type, and file size.

## 10. Acceptance criteria

### AC-01 — Search

**Given** the visitor is on discovery and the curated list contains a place matching a term  
**When** the visitor enters that term with different letter casing or surrounding spaces  
**Then** the matching place appears in the results.

### AC-02 — Category and distance

**Given** the visitor has selected a category and a radius  
**When** the results are displayed  
**Then** every result matches the selected category and is within the displayed radius.

### AC-03 — Nearest-first ordering

**Given** two or more places match the active filters  
**When** results are displayed  
**Then** they are ordered from the smallest estimated distance to the largest.

### AC-04 — Empty state

**Given** the visitor’s search and filters match no places  
**When** the results update  
**Then** a clear empty state appears and the visitor can adjust or reset the active filters.

### AC-05 — Place details

**Given** a visitor selects a result card  
**When** the detail page opens  
**Then** the page shows the selected place’s identity, area, description, available practical details, and sample-data notice.

### AC-06 — Directions

**Given** a place has valid coordinates  
**When** the visitor selects Directions  
**Then** Google Maps opens in a new tab with those coordinates as the destination.

### AC-07 — Public discovery without GPS

**Given** a signed-out visitor uses the MVP
**When** they search, filter, open details, or request directions
**Then** those discovery actions work without sign-in and the website does not request device location.

### AC-08 — Unknown place

**Given** a visitor opens a detail URL for an unknown place ID  
**When** the page loads  
**Then** a not-found message and a link back to discovery are shown.

### AC-09 — Sign-in methods

**Given** a visitor chooses to sign in
**When** they complete the Replit sign-in flow
**Then** they can authenticate and return to the intended place or review flow.

### AC-10 — Publish a review and photos

**Given** a signed-in member submits a valid rating, review, and up to three valid photos
**When** submission succeeds
**Then** the rating, text, and photos appear on the place page immediately and remain after reload.

### AC-11 — Photo limits

**Given** a member selects more than three photos or an unsupported/oversized image
**When** they submit the review
**Then** the website prevents the invalid upload and explains what needs to change.

### AC-12 — Admin-only access

**Given** a regular signed-in member opens the admin route or calls an admin action
**When** the request reaches the server
**Then** the request is denied and no place or moderation data is changed.

### AC-13 — Edit or remove a place

**Given** an admin changes or removes a place
**When** the action succeeds
**Then** the change persists and public discovery/detail pages reflect it.

### AC-14 — Review content after publication

**Given** a review or photo is newly submitted
**When** it is published
**Then** it is visible immediately, appears in the admin review list, and an admin can mark it checked or hide/remove it.

## 11. Five-member work split

| Member | Module | Main responsibilities | Key handoff |
| --- | --- | --- | --- |
| 1 | Place content and validity | Curate Kochi-area records; confirm required fields and coordinates; review accuracy; provide a content checklist for admin verification. | Reviewed starter place records and validity checklist. |
| 2 | Authentication, data, and API | Set up Replit sign-in; define persisted place/review/photo records; implement API validation, authorization, and App Storage uploads. | Secure, persistent API and data contracts for Members 3–5. |
| 3 | Discovery and account UI | Keep public discovery available to signed-out visitors; add sign-in entry points and account-aware review actions; integrate place data with the API. | Working discovery and authentication entry points. |
| 4 | Place details and contributions | Show persisted ratings/reviews/photos; build the rating/review form and up-to-three-photo upload flow; preserve directions. | Complete public contribution flow using the shared API. |
| 5 | Admin dashboard and quality | Build admin-only place validity/edit/remove and post-publication review/photo moderation; verify server-side role protection and end-to-end behavior. | Admin workflow, acceptance checks, and release checklist. |

### 11.1 Suggested work order

1. Member 1 confirms the Kochi coverage boundary and prepares reviewed starter records.
2. Member 2 sets up Replit sign-in, persistent data, API contracts, and App Storage uploads.
3. Members 3 and 4 build discovery, sign-in entry points, details, ratings, reviews, and photo uploads against the API contracts.
4. Member 5 builds the admin dashboard and verifies authorization, moderation, place editing/removal, and the full visitor flow.

## 12. Assumptions and open decisions

- Kochi and nearby localities are the only launch coverage.
- Reviews and photos appear immediately; admins review them afterward and may hide or remove invalid submissions.
- Contributors sign in through Replit; public discovery does not require an account.
- Each review can include up to three photos.
- Each photo can be up to 5 MB and must be JPEG, PNG, or WebP.
- An initial admin must be assigned by adding their account email to the owner-controlled `ADMIN_EMAILS` environment setting before admin features can be used.
- Sample listings are for a project demonstration and are not a guarantee of current business hours, prices, or availability.
- The current 12 km default and 2–30 km radius range are starting values, not immutable product policy.
- The team still needs to agree the exact Kochi coverage boundary and which localities or reference points belong in the curated dataset.
- The project lead/approver has not been named in this document.

## 13. Definition of done

The MVP is ready for team review when:

1. The release dataset contains only the agreed Kochi-area places and passes the data-quality checks.
2. Search, category, distance, place details, empty state, invalid-place state, and directions satisfy the acceptance criteria.
3. Replit sign-in works while public browsing remains available without an account.
4. Ratings, reviews, and up to three photos persist and publish immediately.
5. Admins can verify, edit, and remove places and can review, mark checked, hide, or remove published community content.
6. Server-side authorization prevents regular users from performing admin actions.
7. Discovery, contribution, and admin pages work on mobile and desktop, with no known blocker in the core flow.

---

### Change log

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 2026-12-04 | Drafted the focused Kochi discovery MVP specification. |
| 1.1 | 2026-12-05 | Added email/Google accounts, immediate reviews/photos, and admin place/content management. |
| 1.2 | 2026-12-05 | Switched to Replit sign-in and App Storage; set a 5 MB image limit and admin email allowlist. |
