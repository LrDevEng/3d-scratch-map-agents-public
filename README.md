# Terra Scratch

Terra Scratch is not only a travel diary application. It is a social community of travel enthusiasts journaling about their feelings, experiences and adventures while exploring our beautiful planet.

Join the community today. Scratch countries you have visited off the map by creating journeys and diaries. Upload your best images and keep your memories forever. Share those valuable moments with your friends or follow them on their journeys.

In combination with its stunning 3D map of the earth, Terra Scratch offers a truly unique journaling experience.

Bon voyage.

**Live version:** https://3d-scratch-map-agents-public.vercel.app/

## Features

- **3D scratch map:** an interactive globe on which the countries you have visited are scratched off
- **Journeys and diaries:** write about your trips and add photos. Large photos are shrunk in the browser before the upload
- **Photo pins:** show photos on the globe where they were taken. This is optional, and the location is rounded to about 1 km
- **Wish list:** mark the countries you want to visit next
- **Travel stats:** countries, continents, days travelled and a timeline of your journeys
- **Friends:** follow others, comment on their diaries and like their photos. Only followers you have accepted can see your journeys
- **Activity feed:** new journeys and diaries of the people you follow, and reactions to your own
- **Shareable globe:** a public link for friends without an account. It shows only your first name and the countries you have visited, and can be turned off at any time
- **Phones and tablets:** a separate layout for small screens, with countries selected by tapping

## How this project is developed

Terra Scratch started as my final project at the [UpLeveled](https://upleveled.io/) full stack web development bootcamp. Today I develop it further with an AI coding agent, [Claude Code](https://claude.com/claude-code), in a workflow I set up myself: the agent writes the code within clear limits, and I stay in control of what goes live.

```mermaid
flowchart LR
  A[I describe a task] --> B[Agent works on its own branch]
  B --> C[Agent runs tests and checks]
  C --> D[Pull request]
  D --> E[I review and merge]
  E --> F[Vercel deploys]
  D -. feedback .-> B
```

- **Isolated:** the agent runs in a Podman container on my home server, with restricted rights and limited internet access. It has its own copy of the code and its own test database.
- **Clear rules:** [CLAUDE.md](CLAUDE.md) defines how it works. For example, it never pushes to the main branch, asks before adding dependencies, and only opens a pull request after all checks have passed.
- **I decide:** I choose what is built, try out the changes and merge them myself. Automated checks do not find everything. A wrong color on the globe, for example, only showed up when I used the app.

## Technologies

- Next.js 15 (App Router) and React 19
- TypeScript
- Node.js 24
- PostgreSQL with Postgres.js, migrations with ley
- Tailwind CSS and daisyUI
- Zustand state management
- Zod validation
- RESTful APIs
- Cloudinary API for image uploads
- Server Sent Events (SSE)
  - PostgreSQL's LISTEN/NOTIFY design pattern
  - EventSource
- Jest and Playwright
- GitHub Actions and Vercel

### 3D Technologies

- [three.js](https://threejs.org/)
- [react-three/fiber](https://docs.pmnd.rs/) (r3f)
- [react-three/drei](https://docs.pmnd.rs/)
- [three-conic-polygon-geometry](https://github.com/vasturiano/three-conic-polygon-geometry)
- [three-geojson-geometry](https://github.com/vasturiano/three-geojson-geometry)

## Impressions

### Landing page

![final-project-screenshot-07](https://github.com/user-attachments/assets/5d1ae419-a14c-42ba-874b-227ccd5c33f8)

### Interactive 3D globe

![final-project-screenshot-01](https://github.com/user-attachments/assets/18d2575a-7028-4b77-9656-91887811c8fc)

### Journey form

![final-project-screenshot-04](https://github.com/user-attachments/assets/b42bad19-c8aa-4d2c-9e4b-5aa134e322b9)

### Created journey

![final-project-screenshot-02](https://github.com/user-attachments/assets/2625dca8-d901-4a82-87ff-5be8cbdb2dc9)

### Created diary

![final-project-screenshot-03](https://github.com/user-attachments/assets/ddbacd29-c48e-4296-a4a8-8c36c365967a)

### Follower overview

![final-project-screenshot-06](https://github.com/user-attachments/assets/8e284845-809d-4a3c-9bb4-b0ebc5cf0b3e)

### User profile

![final-project-screenshot-05](https://github.com/user-attachments/assets/a99c01bf-21ee-4331-81e3-4c1c90638755)

## Getting started (locally)

You need [Node.js 24](https://nodejs.org/), [pnpm](https://pnpm.io/installation) and a PostgreSQL database.

### 1. Install the dependencies

```bash
git clone https://github.com/LrDevEng/3d-scratch-map-agents.git
cd 3d-scratch-map-agents
corepack enable # provides the pnpm version of this project
pnpm install
```

### 2. Set up the database

Choose one of the two options. Both create a database `terra` with the user `terra` and the password `terra`, which is only suitable for local development.

**Docker or Podman** (with Podman, replace `docker` with `podman`):

```bash
docker run -d --name terra-db -p 5432:5432 \
  -e POSTGRES_USER=terra -e POSTGRES_PASSWORD=terra -e POSTGRES_DB=terra \
  docker.io/library/postgres:17
```

Start it again later with `docker start terra-db`. `docker rm -f -v terra-db` deletes the container **including all its data**.

**Installed PostgreSQL:** connect as administrator with `sudo -u postgres psql` (Linux), `psql postgres` (macOS) or `psql -U postgres` (Windows), and run:

```text
CREATE USER terra PASSWORD 'terra';
CREATE DATABASE terra OWNER terra;
```

### 3. Create the `.env` file

Copy `.env.example` to a new file called `.env`, which is ignored by Git, and fill in the values:

```bash
PGHOST=localhost
PGDATABASE=terra
PGUSERNAME=terra
PGPASSWORD=terra

CLOUDINARY_CLOUD_NAME=xxxxxxxx
CLOUDINARY_API_KEY=xxxxxxxx
CLOUDINARY_API_SECRET=xxxxxxxx
```

The Cloudinary values are in the dashboard of your [Cloudinary](https://cloudinary.com/) account. They are only needed to upload photos. Everything else also works with placeholders, but the values must not be empty.

If your database does not use port 5432, add `PGPORT` as well.

### 4. Create the tables and start the app

```bash
pnpm migrate up
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) and register an account. To try the app on your phone, open `http://<IP address of your computer>:3000` in the same network.

After pulling new changes, run `pnpm install` and `pnpm migrate up` again.

### Troubleshooting

| Error                                     | Solution                                                                                                                                                  |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getaddrinfo EAI_AGAIN` or `ENOTFOUND`    | `PGHOST` is wrong. Use `localhost`, and check with `echo $PGHOST` that your terminal does not set another value, because that takes priority over `.env`. |
| `ECONNREFUSED`                            | The database is not running. Start it, for example with `docker start terra-db`.                                                                          |
| Port 5432 is already in use               | Another PostgreSQL is running. Stop it, or use `-p 5433:5432` in the `docker run` command and add `PGPORT=5433` to `.env`.                                |
| Container name `/terra-db` already in use | The container already exists. Start it with `docker start terra-db`.                                                                                      |

## Testing

Unit tests:

```bash
pnpm jest
```

End-to-end tests run against the production build. They need the database, and port 3000 must be free, so stop `pnpm dev` first. They create test users in the database.

```bash
pnpm exec playwright install chromium # only once
pnpm build
pnpm exec playwright test # add --ui to watch the tests
```

Type check and linting (run `pnpm migrate up` and `pnpm build` first, because eslint checks the SQL against the database and both need the types generated by the build):

```bash
pnpm tsc
pnpm eslint . --max-warnings 0
pnpm stylelint '**/*.{css,scss,less,js,tsx}'
```

GitHub Actions runs all of these checks on every push.

## Deployment

The app is deployed on Vercel. New migrations run automatically before each build (`vercel.json`).

## Project structure

[CLAUDE.md](CLAUDE.md) contains an overview of the architecture and the rules for working on the project. The [original database design](https://drawsql.app/teams/myteam-1160/diagrams/finalproject) is on drawSQL, the current tables are defined in `migrations/`.
