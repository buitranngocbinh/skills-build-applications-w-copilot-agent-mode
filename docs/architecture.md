# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Implement route components under `octofit-tracker/frontend/src/components` and use `src/api/client.ts` for every API request. Each capability view will render explicit loading, empty, success, and error states with accessible status and alert text.
- Logic tier decision: Keep Express route handlers thin and place validation and database behavior in `octofit-tracker/backend/src/services/octofitService.ts`. Return status `400` for malformed or incomplete input, `404` for missing users or references, and avoid exposing Mongoose cast errors as `500` responses.
- Data tier decision: Define required fields and references in Mongoose schemas, use the shared database configuration, and seed only stable demo records with upserts. Preserve unrelated application data and reconcile a demo user's membership when its team changes.
- Activity tracking approach: Validate `userId` and `teamId` as ObjectIds and verify that both referenced records exist before creating an activity. Store `minutes`, the submitted activity `type`, and a computed points value and timestamp. Reject malformed or missing references with a deliberate 4xx response.
- Team management approach: Require `name` and `mascot` in the team schema and create-team service, default `members` to an empty array, and preserve submitted names, mascots, and member ObjectIds in list/create responses.
- Leaderboard approach: Aggregate activity `points` by team, sum each team's points, sort descending, and attach a 1-based rank. Include each entry as `teamName`, `totalPoints`, and `rank`.
- Workout suggestions approach: Find the user by email, determine a matching focus from the user's fitness goal or recent activity type, and rank matching workout records first. Add a human-readable reason referencing the goal or activity and return `404` for unknown emails.

## Test plan

Run the smallest relevant suite after completing each tier, then build and verify the integrated application.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Passes when Mongoose schemas enforce required fields, team members default correctly, and the seed is representative and idempotent.
  - A failure means the data model or seed should be corrected before API implementation.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Passes when activity/team create-list behavior, deliberate 4xx validation, leaderboard ranking, and personalized workout responses match the API contract.
  - A failure means the route/service implementation or shared database behavior needs correction.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Passes when each route renders API data and exposes loading, meaningful empty, and accessible error states.
  - A failure means presentation logic or the shared API client needs correction.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Passes when Express, Mongoose, and service code type-check without emitting JavaScript.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Passes when React/TypeScript type-checking and the Vite production bundle complete successfully.
