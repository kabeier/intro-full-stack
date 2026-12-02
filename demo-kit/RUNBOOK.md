# Live demo runbook: the Task Manager goes full stack

**The story:** Lecture 1 opens by cloning the starter (github.com/kabeier/task-manager-starter: the Project Layout template run with the Pokedex's Docker Compose setup) and a tour of the class project. Students arrive with the Project Layout template (React client, Django server, a Postgres Dockerfile) that doesn't run as one app.
- **Day 1 · Thu Dec 3:** Lecture 1 puts Postgres + Django (on Gunicorn) in Docker Compose. Lecture 2 adds Nginx, which serves the React build and proxies `/api/`.
- **Day 2 · Fri Dec 4:** Lecture 3 connects React to Django with token auth. Lecture 4 adds CRUD for each user's own tasks.

## What's in the kit

| Where | What |
|---|---|
| `/mnt/storage/CP/new_Lectures/intro-full-stack-demo` | **Your demo folder.** A clone of the class code repo; every step is a tag. `DEMO.md` in it = every command |
| https://github.com/kabeier/intro-full-stack-code | The class code: one branch per lecture (students catch up here), README lists every "different from the curriculum" fix |
| each `lecture-N-…/terminal-lab/` | The student follow-along page (Copy buttons, expected output, "when something breaks") |
| `/mnt/storage/CP/Cohorts/eagle/Notes/Full-Stack - Teacher Guide` | Timings + activity answer keys |

## Typing live vs jumping

You can type every file live (the slides show each one). Fall behind? `git reset --hard <tag>` in the demo folder jumps to the end of that step. It keeps `server/.env`, `client/dist` and `node_modules` (all git-ignored). Every code slide's notes have a red **RUN ON YOUR LAPTOP** box with its tag.

## Setup (once, the night before Day 1)

```bash
# 1. Your CP portal holds ports 8000, 5433 and 5173: stop it
docker stop $(docker ps -q --filter name=code-platoon-portal)
# 2. Leftovers from a dry run (fine if it says "No such container")
docker rm -f django-container postgres-container nginx-container
# 3. Pull the images on good Wi-Fi (node:24 is 1.14 GB)
docker pull python:3.15.2-slim-trixie && docker pull python:3.13-trixie && docker pull postgres:15 && docker pull node:24 && docker pull nginx:alpine
# 4. The demo folder at the start
cd /mnt/storage/CP/new_Lectures/intro-full-stack-demo
git fetch code --tags --force
git reset --hard l1-0-start
```

## Dry run, then reset

1. Walk `DEMO.md` top to bottom (about 20 minutes with the tags).
2. Reset:
   ```bash
   docker compose down -v
   docker volume rm intro-full-stack-demo_task_data   # the starter's volume (later compose files don't list it)
   git reset --hard l1-0-start
   rm -f server/.env
   docker run --rm -v $PWD/server:/s alpine sh -c 'find /s -name __pycache__ -type d -exec rm -rf {} +'   # root-owned leftovers
   rm -rf client/dist     # permission denied? docker run --rm -v $PWD/client:/w alpine rm -rf /w/dist
   ```
3. Chrome: DevTools → Application → Local Storage → `http://localhost` → right-click → Clear.

## Lecture 1 · The class project + Docker Compose for the back end (Thu Dec 3)

### Before class
```bash
cd /mnt/storage/CP/new_Lectures/intro-full-stack-demo
docker compose down -v; docker rm -f django-container postgres-container nginx-container   # dry-run leftovers (errors are fine)
docker volume rm intro-full-stack-demo_task_data   # the starter's volume (fine if "no such volume")
git reset --hard l1-0-start          # = the task-manager-starter repo
rm -f server/.env
code .
```
- Ports 8000, 5433 and 5173 free (see Setup step 1).
- Tabs: deck, Lab 1, `activity-what-happens/`, VS Code, a terminal with a big font, a 2nd terminal for `npm run dev`.

### Per slide
| Slide (~min) | Do | Say |
|---|---|---|
| 1 (0) | Press T | "Tour of the class project first, then the back end + database in Compose." |
| 2 (1) | Point at the three cards, left to right | "Tour, four upgrades to the file you know, then you predict what breaks." |
| 3 (2) | Paste the starter link in chat. `docker compose up -d --build` → `docker compose exec backend python manage.py makemigrations` → `... migrate` → browser `localhost:8000/api/v1/test/` | "Brand-new app, same Docker setup as the Pokedex. Start it now; we tour while it builds." |
| 4 (3) | Diagram: red bar first, then left to right | "Today two separate halves. By Friday one app, three containers." |
| 5 (4) | VS Code: expand `client/src`, `db/`, `server/`, `docker-compose.yml` | "The Pokedex setup plus a client folder. services/ is empty." |
| 6 (6) | `settings.py`, `urls.py` | "authtoken, AppUser, HOST 'db', the password written in the file, the test endpoint." |
| 7 (8) | `user_app/views.py` + `task_app/views.py`; optional sign-up curl → 401 | "UserView protects everything. request.user.tasks = only hers. CreateUser needs a token: Lecture 3." |
| 8 (10) | `router.jsx`, `App.jsx`, the two pages | "App holds user and shares it with the Outlet context." |
| 9 (12) | 2nd terminal: `cd client && npm run dev`; fake sign-up, Console shows the password, add a task, refresh → gone | "Every fake line becomes a real request by Friday." Ctrl+C when done. |
| 10 (14) | Walk the table | "You know this file. Only these rows change. The task_data volume stays." |
| 11 (16) | Type the Dockerfile, or `git reset --hard l1-1-compose`; delete `db/` | "Gunicorn instead of runserver. `PYTHONUNBUFFERED=1` stays, so your `print()`s show in the logs." |
| 12 (18) | Show `docker-compose.yml` | Read both yellow tags neutrally (no `version:`; `cp_user`). Point at the kept `task_data` volume. |
| 13 (20) | — | image, container_name, `sh -c`, `task_api.wsgi`, `--bind`, `--reload`. |
| 14 (22) | `docker compose up -d --build` → `ps` → test → login curl **401** → `logs backend` | "Recreated with our names. Still 401 "No user matching credentials": the data came along. Gunicorn in the log." |
| 15 (25) | Type `server/.env` (no `.env.example` exists yet at `l1-1`; or `printf 'POSTGRES_DB=task_db\nPOSTGRES_USER=cp_user\nPOSTGRES_PASSWORD=password\n' > server/.env`); add `env_file` ×2 | `git status`: .env must not be listed. |
| 16 (28) | `git reset --hard l1-2-env` (or type); `docker compose up -d`; login still 401 | `import os` (yellow tag). HOST 'db' → 'postgres-container'. |
| 17 (31) | `docker compose down` → `up -d` → login **401** → `docker exec -it django-container bash` → makemigrations (*No changes detected*) → migrate (*No migrations to apply.*) → exit | "down removed the containers, not the volume. Migrations always run inside the container." |
| 18 (33) | `activity-what-happens/`, 5 min. One change per card, predict the login result | "Which line of today's files decided it?" |
| 19 (38) | — | "Three things that differ." Keep it running for Lecture 2. |
| 20 (39) | Homework | Same list as Lecture 2's homework slide. |
| 21 (40) | Summary: done today + why React still can't talk to Django | "Back end is production-style. React: not in Compose, different origin, no API calls. Lecture 2 fixes the first two." |

### Time checks
- **~min 14:** tour done. Running late? Skip the live `npm run dev` on slide 9 (the table says it all).
- **~min 25:** `docker compose up` done. Still building? Do slide 14 (.env) while it builds.
- **~min 31:** settings done. Running late? Activity = the 6 core cards. Not done: `git reset --hard l1-2-env && (test -f server/.env || cp server/.env.example server/.env) && docker compose up -d`.

### Things to expect
- `port is already allocated`: something holds 8000 or 5433, usually the Pokedex. `docker compose down` in that folder (its data stays in its volume).
- After a failed `up`, then a good one: db says Healthy, but `migrate` fails with `failed to resolve host 'db'`. The db container was left with no network. `docker compose down`, then `up -d`, then migrate. (Seen in the dry run.)
- `Conflict … container name "/postgres-container" already in use`: `docker rm -f postgres-container django-container`.
- `127.0.0.1:8000` → **400** (ALLOWED_HOSTS). Use `localhost`.
- No `import os`: `NameError … Did you forget to import 'os'?`; the container exits, `ps` hides it, `ps -a` shows Exited (3). Fix the file, then `up -d`.
- Linux: migration files made in the container are root-owned → `sudo chown -R $USER server`.
- Login curl prints a wall of HTML + 500 = Django's debug page; the top says `relation "user_app_appuser" does not exist`. Slide 2's migrate was skipped (or a dry-run reset deleted the volume): `docker exec django-container python manage.py migrate`. (Seen in the dry run.)
- `docker compose down -v` (or a fresh clone of a lecture branch) = empty database: login 500 "relation does not exist" → migrate. Plain `down` keeps the `task_data` volume.
- Jumped several tags at once while the stack runs and the new code doesn't answer (e.g. sign-up still 401)? Gunicorn's `--reload` missed it: `docker compose restart backend`. (Seen in the dry run.)
- Git Bash on Windows: `winpty docker exec -it …`. PowerShell `curl` takes different flags: use Git Bash or Postman.

## Lecture 2 · Docker Compose full stack: front end + Nginx (Thu Dec 3)

### Before class
Right after Lecture 1, with its containers still running. On a fresh laptop:
```bash
docker ps                       # anything else on 80, 8000, 5433? stop it (Setup step 1)
cd /mnt/storage/CP/new_Lectures/intro-full-stack-demo
git reset --hard l1-2-env
ls server/.env                  # must exist (cp server/.env.example server/.env)
docker compose up -d --build
```
Tabs: deck, Lab 2, `activity-who-answers/`, VS Code on the demo folder, a browser tab for `http://localhost/`.

### Per slide
| Slide (~min) | Where | Do | Say |
|---|---|---|---|
| 1 (0) | deck | Press **T** | "Same project as this morning. Lab 2 has every file." |
| 2 (1) | VS Code | Open `client/Dockerfile` (node:18, `npm run dev`, 5173) | "This runs the dev server in a box. We replace it today." |
| 3 (3) | deck | the table | "Production React is a folder of files: dist/." |
| 4 (5) | terminal | `cd client` → `npm run build` → `ls dist dist/assets` → `cat dist/index.html` → `cd ..` | "Many modules in, 3 files out." |
| 5 (8) | diagram | traffic cop | "/api/ → Django. Everything else → dist." |
| 6 (10) | VS Code | `nginx/default.conf` (or `git checkout l2-1-nginx -- nginx/default.conf`) | line-by-line table in the notes |
| 7 (13) | deck | try_files table | "/home is not a file. A refresh would 404 without the fallback." |
| 8 (15) | diagram | two-stage | "Node builds, Nginx serves. 1.14 GB vs 69.7 MB." |
| 9 (16) | VS Code | `git reset --hard l2-1-nginx` (Dockerfile + .dockerignore) | two yellow tags, neutral |
| 10 (19) | VS Code | `git reset --hard l2-2-compose-nginx`; `ls client/dist` | **"Build first or Nginx gives 500."** |
| 11 (22) | terminal | `docker compose up -d --build`, `docker compose ps` | "It builds now. Activity while it runs." |
| 12 (23) | activity | 6:00 countdown; cards 1–6, 10 bonus | "Which line of default.conf decided it?" |
| 13 (29) | browser | `localhost/`, `localhost/home` + refresh, `localhost/api/v1/test/`; DevTools → Network | "One address. Nothing goes to :8000." |
| 14 (32) | 2nd terminal | `cd client && npm run watcher`; edit the AuthPage h1; refresh; Ctrl+C; `git checkout src/pages/AuthPage.jsx` | "Save, refresh. No restart." |
| 15 (35) | deck | ports table | "80 is the only door. 8000 still answers; the browser doesn't need it." |
| 16 (36) | deck | summary: done today + why they still don't talk | "No API calls, no token (tasks 401), tasks hard-coded. Lecture 3 and 4 fix them." |
| 17 (37) | deck | docs tabs: try_files, proxy_pass | "Nobody memorizes this." |
| 18 (38) | deck | homework (same as Lecture 1) | "Portfolio Projects II = today, on your own project." |

### Time checks
- **Not at slide 11 by ~min 24:** paste from the lab page, or `git reset --hard l2-2-compose-nginx`.
- **Build still running when the activity ends:** do slide 15 first, then slide 13.
- **Short on time:** docs slide in 20 seconds.

### Things to expect
- **500 on `localhost/`:** dist didn't exist when Compose started → `cd client && npm run build`, refresh.
- **Linux `EACCES … client/dist/favicon.svg`:** Docker made dist as root → `sudo rm -rf client/dist` → `npm run build` → `docker compose restart nginx`.
- **Still 500 after a rebuild:** dist was deleted while Nginx ran → `docker compose restart nginx`.
- **`SyntaxError … 'styleText'`:** still `FROM node:18`.
- **400 on `127.0.0.1`:** use `localhost` (ALLOWED_HOSTS).
- **"Where's Django admin at localhost/admin/?"** Only `/api/` is proxied; `/admin/` gets index.html.
- **YAML errors:** paste the whole compose file from the lab page; its Copy button keeps the spaces.
- **Slow first build:** `node:24` is 1.14 GB. The activity covers the wait.

## Lecture 3 · Full-stack authentication (Fri Dec 4, Part 1 of 2)

### Before class
- Ports 8000 and 5433 free (Setup step 1).
- In `intro-full-stack-demo`:
  ```bash
  git reset --hard l2-2-compose-nginx
  docker compose down -v                 # empty DB: maria@example.com must be new
  (cd client && npm run build)           # dist must exist before up
  docker compose up -d --build
  docker exec -it django-container python manage.py migrate
  cd client && npm run watcher           # 2nd terminal, leave it running
  ```
- Chrome on http://localhost, DevTools open. Application → Local Storage → right-click http://localhost → Clear.
- Tabs: deck, Lab 3, activity page, VS Code on the demo folder. Font big.

### Per slide
| Slide (~min) | Where | Do | Say |
|---|---|---|---|
| 1 (0) | deck | Press T | "Assessment day: hands-on and short. Lab 3 has every file with Copy buttons." |
| 2 (1) | terminal + browser | `docker compose up -d`; `npm run watcher`; fake login with any email | "You MUST run the watcher. Nginx only serves client/dist." |
| 3 (3) | VS Code | package.json, pages/, user_app/urls.py | "users/create/ needs a token... remember that." |
| 4 (5) | VS Code → Console | `git reset --hard l3-1-test-connection`, refresh, expand the logged object | "Same origin, so no CORS. Nginx forwards /api/." |
| 5 (8) | utilities.jsx | `git reset --hard l3-2-auth-form`, show the api block | "We add validateStatus: axios throws on 4xx/5xx." |
| 6 (11) | utilities.jsx | show userAuth | "The token goes two places: localStorage + header." |
| 7 (13) | diagram | boxes 1-2-3, then the bottom bar | "The token is a key card." |
| 8 (14) | Console + Application | setItem / getItem / removeItem("hi") | "Survives a refresh. XSS: never store secrets." |
| 9 (16) | AuthForm.jsx → browser | (already in `l3-2-auth-form`) Create Account → `[object Object]`; Network create/ → 401 | "Why 401? Next slide." |
| 10 (18) | views.py → browser | `git reset --hard l3-2-auth`; sign up maria@example.com → /home; Application → token; F5 → email gone | "Open view vs authenticated view." |
| 11 (22) | deck | NEW: loaders, what / when / read it / why (useEffect bounces to / and back; a loader doesn't) | "useEffect runs after the first draw. A loader runs before it." |
| 12 (25) | diagram | left to right | "The loader asks Django 'who is this?' first." |
| 13 (26) | 3 files → browser | `git reset --hard l3-3-loader`; F5 keeps Welcome; Network users/ → Authorization header | "There's the key card on its way." |
| 14 (29) | utilities + HomePage | `git reset --hard l3-4-logout`; Log Out → token gone, still /home | "Logged out but still on /home: last step." |
| 15 (31) | App.jsx → browser | `git reset --hard l3-5-user-flow`; Log Out → /; type /home → /; log in → /home; type / → /home; wrong password → alert, / | "React guards screens, Django guards data." |
| 16 (33) | activity | 5 min: the 6 core cards (bonus only if time) | "Which URL, and which function decided?" |
| 17 (38) | docs | DRF TokenAuthentication; Router loader; axios validateStatus | "Nobody memorizes this." |
| 18 (39) | deck | homework | Same slide as Lecture 4. |

### Time checks
- Slide 10 not done by ~min 24: skip the F5 demo on slide 10 (slide 12 shows it).
- Slide 13 not done by ~min 31: activity = the 6 core cards (4 min).
- A student is stuck: "Copy from Lab 3, or clone the lecture-3-authentication branch after class."

### Things to expect
- The change doesn't show up → the watcher isn't running (or no `npm run build`).
- Sign-up → 500 with a long IntegrityError alert → that email already exists. Live: untick the box and log in.
- `localhost/` → 500 → client/dist missing: `npm run build`, then `docker compose restart nginx`.
- Port 8000 / 5433 already allocated → another stack is still up (Setup step 1).
- Login → 500 "relation user_app_appuser does not exist" → run migrate.
- Windows students: everything today is in the browser and editor, no curl.

## Lecture 4 · Full-stack CRUD (Fri Dec 4, second lecture)

### Before class
- In `intro-full-stack-demo`: `git reset --hard l3-5-user-flow` · `docker compose up -d` · `cd client && npm run watcher` (leave running).
- Browser at `http://localhost/home`, logged in as **maria@example.com**. Maria has no tasks in the database yet (only the hard-coded "Code some more"). DevTools open on **Network**, filter **Fetch/XHR**.
- Tabs: deck, Lab 4, VS Code on the demo folder. The four "Your turn" activities are inside the deck (slides 8, 10, 13, 15): students open the deck on their own laptop at that slide.
- Behind at any step: `git reset --hard <tag>`. The watcher rebuilds; refresh.

### Per slide
| # | Min | Do | Say |
|---|---|---|---|
| 1 | 0 | Press T | "This morning Maria got a token; now she uses it for everything." |
| 2 | 1 | Show "Code some more" in HomePage.jsx; Create "Test" → no Network row; refresh → gone | "Django never heard about it." |
| 3 | 2 | FW4-01: read one row left to right | "The UI only changes after Django says yes. No refetch." |
| 4 | 3 | Open task_app/urls.py + views.py (quick) | "All five need a token; we already send it." |
| 5 | 4 | Students: `docker compose up -d`, `npm run watcher`, log in, Network open | "Edit, save, refresh, look at Network." |
| 6 | 6 | getTasks + loader + useLoaderData (or `git reset --hard l4-1-get`) | the loader runs before HomePage draws |
| 7 | 9 | Refresh; click the `tasks/` row → Headers (Authorization) → Response `[]` | no loading flash; `[]` is right for a new user |
| 8 | 11 | **Your turn R · 3 min** (Movie Night): paste `kabeier.github.io/intro-full-stack/lecture-4-crud/slides.html#8` in chat; click the countdown; show one wrong try (plain `axios` → 401) | "One line. Read the path in urls.py." |
| 9 | 14 | createTask + handleSubmit (or `l4-2-create`); create "Buy milk", "Walk the dog"; refresh | 201 + the task with a real id; we add it ourselves |
| 10 | 17 | **Your turn C · 4 min** (Recipe Box): `#10`. They write the whole body: request + status check. Show `return response.data` with no check → hidden blank-name run fails | "Send it, check the status, handle the no." |
| 11 | 21 | updateTask + editTaskHandle (or `l4-3-update`); edit to "Buy oat milk"; refresh | yellow line: `updateTask as editTask`, different from the curriculum |
| 12 | 23 | Create with an empty box (quick) | 400; alert `[object Object]`; real message in Network → Response |
| 13 | 24 | **Your turn U · 5 min** (Road Trip Playlist): `#13`. updateSong + updateSongInList (`setSongs(songs.map(…))`). Show `setSongs(songs)` after changing one → "same array" | "Django saved it. Now tell React: a new list." |
| 14 | 29 | deleteTask + deleteTaskHandle (or `l4-4-delete`); delete "Walk the dog"; refresh | 200 with a sentence, so the `=== 200` check works |
| 15 | 31 | **Your turn D · 5 min** (Pet Adoption): `#15`. Both functions from empty bodies, + `.filter`. Show `return true` → hidden missing-pet run fails | "Everything from today in one go. Hints one at a time." |
| 16 | 36 | Log Out → create sam@example.com → empty list → back to Maria (quick) | "The token decides whose tasks." |
| 17 | 37 | Walk Browser → Nginx → Gunicorn/Django → Postgres and back | "Real full-stack development." |
| 18 | 38 | Click the three docs tabs | "Nobody memorizes this." |
| 19 | 39 | Homework (same as Lecture 3) | P1 auth, P2 CRUD in their portfolio project |

**The four activities step up:** R one line (3 min) → C the whole body + status check (4) → U + state with `.map` (5) → D both functions from scratch + `.filter` (5). Each has hidden runs: other input (no hard-coding) and, from C on, bad input (Django says no). Hint gives one step per click.

### Time checks
- Slide 8 (Your turn R) by 11, slide 10 (Your turn C) by 17, slide 13 (Your turn U) by 24, slide 15 (Your turn D) by 31.
- Behind at 24? Cut U to 3 min (the Answer button, talk through `.map`), keep D at 5.

### Things to expect
- `tasks/` twice in Network right after login: fine.
- "Nothing changed": the watcher isn't running, or no refresh.
- Typed the curriculum's TaskDisplay without our import → `editTask is not defined`.
- Fresh clone → login 500 `relation "user_app_appuser" does not exist` → run `migrate` (Lab step 0).
- Same email on Create Account → 500 → log in instead.
- Ids differ from the slides': normal.

