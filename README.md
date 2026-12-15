# Build and test a multi-tier application with GitHub Copilot

<img src="https://octodex.github.com/images/Professortocat_v2.png" align="right" height="200px" />

Hey buitranngocbinh!

Mona here. I'm done preparing your exercise. Hope you enjoy! 💚

Remember, it's self-paced so feel free to take a break! ☕️

[![](https://img.shields.io/badge/Go%20to%20Exercise-%E2%86%92-1f883d?style=for-the-badge&logo=github&labelColor=197935)](https://github.com/buitranngocbinh/skills-build-applications-w-copilot-agent-mode/issues/1)

## Run the OctoFit Tracker

Start MongoDB on port `27017`. In separate terminals, run the API and frontend from the repository root:

```bash
npm run dev --prefix octofit-tracker/backend
npm run dev --prefix octofit-tracker/frontend
```

The API listens on port `8000`, and Vite serves the frontend on port `5173`. The API uses `mongodb://localhost:27017/octofit_db` by default; set `MONGODB_URI` to use a different MongoDB connection.

To load demo users, teams, activities, and workouts, run this once while MongoDB is available:

```bash
npm run seed --prefix octofit-tracker/backend
```

## Activity API examples

List activities:

```bash
curl -i http://localhost:8000/api/activities
```

An empty database returns `200 OK` with `{"activities":[]}`. Creating an activity requires existing user and team IDs; an empty JSON object is invalid and returns `400 Bad Request`:

```bash
curl -i -X POST http://localhost:8000/api/activities \
  -H "Content-Type: application/json" \
  -d '{}'
```

For a successful create, use a user's ID and its team's ID from the seeded records (available in `GET /api/teams` as team `_id` and member IDs):

```bash
curl -i -X POST http://localhost:8000/api/activities \
  -H "Content-Type: application/json" \
  -d '{"userId":"<existing-user-id>","teamId":"<existing-team-id>","type":"run","minutes":30}'
```

