# Task Manager
React + Vite, Express, MongoDB. Needs Node.js 20.19+ (22 recommended).

## Run locally (Windows, macOS, Linux)
1. `npm run install:all`
2. Copy `server/.env.example` to `server/.env`; fill in your Atlas connection string and a long random JWT_SECRET.
3. Terminal 1: `cd server` then `npm run dev`
4. Terminal 2: `cd client` then `npm run dev`
5. Open http://localhost:5173

## Test
`npm test` (the first run downloads a temporary MongoDB; your Atlas data is not touched).

## Deploy (one Node web service, e.g. Render)
- Build command: `npm run build`
- Start command: `npm start`
- Environment variables: `MONGODB_URI`, `JWT_SECRET`
- In Atlas Network Access, allow your host's outbound IPs.

## GitHub
`git init && git add . && git commit -m "Task manager"`, then push to a new repository.
GitHub Actions builds and tests on every push and pull request.
