# Mini Social — Full Stack MERN Assignment

A complete, functional **mini social post application**: users sign up, log in, create text / image / text+image posts, like and comment — with a clean, responsive feed.

Built strictly with the required stack: **React (Vite) · Express · MongoDB Atlas · JWT + bcrypt · plain CSS (no Tailwind) · Cloudinary image hosting** — and only **two collections** (`users`, `posts`).

---

## 1. Features

### Authentication
- Signup (username, email, password) with server-side validation
- Login with email + password
- Passwords hashed with **bcrypt** (10 rounds) — hashes never leave the server
- **JWT** authentication (`Authorization: Bearer <token>`)
- Logout, protected routes, and **session persistence across page refresh** (token in `localStorage` + `/api/auth/me` restore)

### Create Post
- Text-only, image-only, or text + image posts (at least one required)
- Image upload to **Cloudinary** with instant preview and uploading state
- Author username + avatar shown on every post

### Social Feed
- All posts from all users, **newest first**
- Each card shows: username, avatar (profile pic or default initials avatar), text, image, like count, comment count, relative time
- Loading, empty, and error states; responsive on desktop / tablet / mobile

### Like System
- Like / unlike toggle for logged-in users
- Duplicate likes impossible (toggle over an array of user references)
- Count updates **instantly** in the UI (optimistic update, auto-revert on API error)

### Comment System
- Comments stored **inside the Posts collection** (`comments[]` subdocuments)
- Each comment shows username, text, and timestamp
- Total comment count shown on the card; comments appear instantly without refresh

---

## 2. Project Structure

```
project/
├── frontend/                 # React + Vite
│   ├── src/
│   │   ├── components/       # Navbar, PostCard, PostComposer, CommentSection, Avatar, guards…
│   │   ├── pages/            # Login, Signup, Feed, NotFound
│   │   ├── context/          # AuthContext (session state)
│   │   ├── services/         # api.js (fetch wrapper), authService, postService
│   │   ├── hooks/            # useTimeAgo
│   │   ├── styles/           # global.css, auth.css, feed.css (no Tailwind)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── public/
│   ├── index.html
│   ├── vite.config.js        # dev proxy /api → localhost:5000
│   └── package.json
│
├── backend/                  # Node + Express (ES modules)
│   ├── config/db.js          # Mongoose connection
│   ├── controllers/          # authController, postController, uploadController
│   ├── middleware/           # auth.js (JWT protect), errorHandler.js
│   ├── models/               # User.js, Post.js (the only two collections)
│   ├── routes/               # authRoutes, postRoutes, uploadRoutes
│   ├── utils/                # validators, asyncHandler, AppError, cloudinary
│   ├── scripts/smoke-test.mjs# end-to-end API test (in-memory MongoDB)
│   ├── server.js
│   └── package.json
│
├── README.md
└── .gitignore
```

---

## 3. Getting Started (local)

**Prerequisites:** Node.js ≥ 18, npm, a MongoDB Atlas cluster (or any MongoDB), a Cloudinary account.

### Step 1 — Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `backend/.env`:

| Variable | Description |
|---|---|
| `PORT` | API port (default `5000`) |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Long random string, e.g. `openssl rand -hex 64` |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLIENT_URL` | Frontend origin, e.g. `http://localhost:5173` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary dashboard → Cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary dashboard → API key |
| `CLOUDINARY_API_SECRET` | Cloudinary dashboard → API secret |

```bash
npm run dev        # or: npm start
# → Server running on http://localhost:5000
```

### Step 2 — Frontend

```bash
cd frontend
npm install
cp .env.example .env        # local dev works with the default value (/api → proxied)
npm run dev
# → http://localhost:5173
```

The Vite dev server proxies `/api/*` to `http://localhost:5000`, so no extra configuration is needed locally.

### Step 3 — Verify (optional)

```bash
cd backend
npm run test:smoke
```

Runs an end-to-end test against an **in-memory MongoDB**: 37 assertions covering signup, login, `/me`, post CRUD, ordering, likes (incl. duplicate prevention), comments, authorization (401/403), invalid IDs (400), missing posts (404) and upload error handling.

---

## 4. API Documentation

Base URL: `http://localhost:5000/api` — all responses are JSON: `{ "success": boolean, ... }`, errors: `{ "success": false, "message": "..." }`.

### Auth

| Method | Endpoint | Auth | Body | Success | Notes |
|---|---|---|---|---|---|
| POST | `/auth/signup` | — | `{ username, email, password }` | `201` `{ token, user }` | 3–30 chars, letters/numbers/`_`; valid email; password ≥ 6 |
| POST | `/auth/login` | — | `{ email, password }` | `200` `{ token, user }` | `401` on wrong credentials |
| GET | `/auth/me` | Bearer | — | `200` `{ user }` | Restores the session after refresh |

### Posts

| Method | Endpoint | Auth | Body | Success | Notes |
|---|---|---|---|---|---|
| POST | `/posts` | Bearer | `{ text?, image? }` | `201` `{ post }` | At least text or image required (`400` otherwise) |
| GET | `/posts` | Bearer | — | `200` `{ posts }` | Newest first, author populated |
| GET | `/posts/:id` | Bearer | — | `200` `{ post }` | `400` invalid id, `404` not found |
| DELETE | `/posts/:id` | Bearer | — | `200` | **Author only** — `403` for others |
| POST | `/posts/:id/like` | Bearer | — | `200` `{ liked, likeCount, likes }` | Toggle; no duplicates possible |
| POST | `/posts/:id/comments` | Bearer | `{ text }` | `201` `{ comment, commentCount }` | Stored in the post's `comments[]` |

### Upload

| Method | Endpoint | Auth | Body | Success |
|---|---|---|---|---|
| POST | `/upload` | Bearer | `multipart/form-data`, field `image` (JPEG/PNG/WebP/GIF, ≤ 5 MB) | `201` `{ url }` |

### Health

| Method | Endpoint | Success |
|---|---|---|
| GET | `/api/health` | `200` `{ status: "ok" }` |

---

## 5. Database Structure (exactly 2 collections)

**`users`**
```js
{
  username: String  (unique, 3–30, [a-zA-Z0-9_]),
  email: String     (unique, lowercase),
  password: String  (bcrypt hash, select: false),
  profilePicture: String (optional),
  createdAt, updatedAt
}
```

**`posts`**
```js
{
  user: ObjectId → users,
  text: String (≤ 2000, default ''),
  image: String (Cloudinary URL, default ''),
  likes: [ObjectId → users],
  comments: [{ user: ObjectId → users, username, text (≤ 500), createdAt, updatedAt }],
  createdAt, updatedAt
}
```

---

## 6. Security & Code Quality

- Passwords hashed with bcrypt; `password` has `select: false` and is stripped by `toJSON` — **never appears in any API response**
- All secrets live in `.env` (git-ignored; only `.env.example` is committed)
- JWT verified on every protected route; expired/tampered tokens → `401`
- CORS restricted to `CLIENT_URL`
- Input validation on every write (backend `utils/validators.js` + Mongoose schema validation)
- Unauthorized deletion → `403`; invalid ObjectIds → `400`; unknown routes → `404`
- Duplicate likes prevented by user-reference toggle; duplicate signup → `409`
- Generic login error (`Incorrect email or password`) to prevent email enumeration
- Centralized error handler with proper HTTP status codes; multer limits (5 MB, MIME whitelist)

---

## 7. Deployment

### 7.1 MongoDB Atlas
1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com)
2. **Database Access** → add a user with *Read and write to any database*
3. **Network Access** → allow `0.0.0.0/0` (or restrict later)
4. **Connect → Drivers** → copy the connection string and replace `<password>`:
   ```
   mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/mini-social?retryWrites=true&w=majority
   ```

### 7.2 Backend → Render
1. Push the repo to GitHub
2. Render → **New → Web Service** → select the repo
3. Settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. **Environment** → add: `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL` (your Vercel URL, e.g. `https://mini-social.vercel.app`), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NODE_ENV=production`
5. Deploy → note the URL, e.g. `https://mini-social-api.onrender.com` (health check: `/api/health`)

> Free Render instances spin down after inactivity — the first request after idle may take ~30 s.

### 7.3 Frontend → Vercel
1. Vercel → **New Project** → import the repo
2. Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite (auto-detected)
3. **Environment Variable:** `VITE_API_URL = https://mini-social-api.onrender.com/api`
4. Deploy → set Render's `CLIENT_URL` to the Vercel URL (and redeploy the backend if needed)

> Vercel builds read `VITE_API_URL` at build time — re-deploy the frontend after changing it.

---

## 8. Notes & Assumptions

- **TaskPlanet inspiration:** the TaskPlanet social interface is not publicly browsable, so the UI follows standard social-feed patterns (sticky top nav, centered feed column, composer card, avatar/name/time post header, like/comment action bar, inline comments) implemented from scratch.
- Cloudinary is required only for **image uploads**; text posts work without it (the API returns a clear 500 message if Cloudinary env vars are missing).
- `mongodb-memory-server` is a **dev-only** dependency used by `npm run test:smoke`; it is not needed to run the app.
- No credentials or API keys are committed anywhere in this repository.
