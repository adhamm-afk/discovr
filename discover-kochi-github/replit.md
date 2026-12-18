# Discover

Discover helps Kochi visitors find sample local places, see practical details, and open directions; signed-in members can add reviews and photos.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed-places` — insert curated sample places without overwriting edits
- Required env: `DATABASE_URL` — Postgres connection string
- Admin setup: set `ADMIN_EMAILS` to a comma-separated allowlist of Replit account emails; without it, admin actions stay disabled

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Authentication: Replit OIDC with PostgreSQL-backed sessions
- User photos: Replit App Storage; image references and review metadata live in PostgreSQL

## Where things live

- `artifacts/discover` — public discovery, place detail, reviews, and admin screens
- `artifacts/api-server` — authentication, public place/review API, protected photo access, and admin routes
- `lib/db/src/schema` — authentication, place, review, photo, and upload-intent tables
- `lib/api-spec/openapi.yaml` — source of truth for generated browser/API schemas and hooks
- `docs/Discover-MVP-SRS.md` — agreed MVP requirements and team split

## Architecture decisions

- Public place browsing works without signing in; contributions require Replit sign-in.
- Reviews publish immediately; admins can later mark, hide, or remove them.
- Uploaded photos are readable only by their owner before a review is published, and by everyone while its review is public.
- Admin identity comes from the server-side `ADMIN_EMAILS` allowlist, never from client data.
- Published review photos are generation-pinned copies in a server-only final location; reusable upload URLs target staging objects only.

## Product

The MVP provides Kochi-area sample discovery, place details and directions, member ratings/reviews with up to three photos, and an admin dashboard for place validity and content moderation.

## User preferences

The user chose Replit sign-in, built-in App Storage, immediate review publication, and at most three photos per review.

## Gotchas

- Add an owner-controlled `ADMIN_EMAILS` setting before expecting an account to access the admin dashboard.
- Run database push before the sample-place seed script.
- Storage regression: `RUN_STORAGE_INTEGRATION_TESTS=1 pnpm --filter @workspace/scripts exec tsx --test ../artifacts/api-server/src/lib/finalizeReviewPhoto.test.ts` exercises a real upload/copy/overwrite and cleans up its objects.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
