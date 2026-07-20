# LinkBy Marketplace Assessment

A full-stack web app where people buy and sell their stuff, with a
threaded negotiation system that lets buyers and sellers go back and
forth on price until someone says yes.

---

## What it does

- **List items for sale**: upload up to 5 photos, set a price, write a
  description. Your listing starts as _Available_.
- **Browse products**: a card grid shows everything on the platform.
- **Buy outright**: see something you like at the listed price? Buy it
  with one click (as long as you haven't started a negotiation).
- **Negotiate**: not happy with the price? Make a counter-offer. The
  seller can counter back. You can go back and forth as many times as
  you want. Every step is logged in a timeline.
- **Reserve & complete**: when someone accepts an offer, the product
  gets _Reserved_ for that buyer. They can then buy it. Everyone else
  gets locked out.

### Test accounts

The database comes seeded with three users. Every account has the password `password123`:

| Email              | Name  | Selling                          |
|--------------------|-------|----------------------------------|
| alice@example.com  | Alice | Vintage Polaroid Camera, Guitar  |
| bob@example.com    | Bob   | Mechanical Keyboard, Headphones  |
| carol@example.com  | Carol | Mountain Bike, Kindle             |

Log in as one user to buy from another, then log out and log in as the
seller to see the negotiation from the other side.

---

## Tech stack

| Layer       | Technology                                                    |
|-------------|---------------------------------------------------------------|
| Backend     | Node.js, TypeScript, Express, Drizzle ORM, PostgreSQL         |
| Frontend    | React 18, TypeScript, Vite, TailwindCSS, React Query, PWA     |
| Auth        | JWT + bcrypt                                                  |
| Infra       | Docker Compose (PostgreSQL, Express API, nginx / Vite)        |

### Why I picked what I picked

- **Express**: battle-tested, great file upload support via multer, and
  every Node dev knows it. No surprises.
- **Drizzle ORM**: type-safe SQL without the weight of a full ORM.
  Schema is defined once and flows through every query.
- **React Query**: no more manual `loading`/`error` state in every
  page component. Mutations auto-invalidate the cache. Clean.
- **JWT**: stateless auth. Horizontally scalable without a shared
  session store.
- **Docker Compose**: one command boots everything. No "works on my
  machine" problems.

---

## Project structure

```
├── server/
│   ├── src/
│   │   ├── db/          # Schema, migrations, seed
│   │   ├── routes/      # HTTP layer
│   │   ├── services/    # Business logic (testable, no HTTP)
│   │   ├── middleware/  # Auth middleware
│   │   └── lib/         # JWT, file storage
│   └── tests/
├── client/
│   ├── src/
│   │   ├── api/         # Domain-split API modules
│   │   │   ├── auth/        # Login types + calls
│   │   │   ├── products/    # Product types + calls + React Query hooks
│   │   │   └── offers/      # Offer types + calls + React Query hooks
│   │   ├── components/  # Shared UI components
│   │   │   ├── ui/          # StatusBadge, FlashMessage, LoadingSpinner
│   │   │   ├── layout/      # AppHeader
│   │   │   ├── product/     # ProductCard, ProductImages
│   │   │   └── offer/       # OfferItem, OfferInput
│   │   ├── pages/       # Login, List, Registration, Details
│   │   └── context/     # AuthContext with session restore
│   └── public/
├── docker-compose.yml       # Production setup
├── docker-compose.dev.yml   # Dev override with HMR
├── Makefile                 # All the commands you need
└── README.md
```

### Negotiation model

The `counter_offers` table is a **linked list**:

```
Buyer's initial offer (parent = null)
  └─ Seller's counter (parent = buyer's offer)
       └─ Buyer's counter (parent = seller's offer)
            └─ …
```

Accepting doesn't create a new row. it flips the latest offer's status
to `accepted` and sets the product to `reserved` for that buyer. Keeps
the timeline clean and the state machine simple.

---

## Running the thing

### Docker (recommended with hot-reload)

```bash
make dev
```

This builds the images, starts everything, runs migrations, seeds the
database, and follows the logs. You'll see:

```
Frontend : http://localhost:5173  (changes appear instantly)
API      : http://localhost:3001  (auto restarts on file save)
DB       : postgres://localhost:5432
```

Change a file in `client/src/` and Vite pushes the update via HMR.
Change a file in `server/src/` and `tsx watch` restarts the server.

### Docker (production mode)

```bash
make up
make migrate
make seed
```

This uses the nginx-based client on port 80:

```
Frontend : http://localhost
API      : http://localhost:3001
DB       : postgres://localhost:5432
```

### Local (no Docker)

You need Node.js 22+ and PostgreSQL 16 running locally.

```bash
make setup    # Install deps, migrate, seed
make dev-local  # Start both servers
```

```
Frontend : http://localhost:5173  (Hot Reload)
API      : http://localhost:3001
```

Before running `make setup`, copy the env files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### Makefile cheat sheet

| Command | What it does |
|---|---|
| `make dev` | Build, start, migrate, seed, follow logs (HMR) |
| `make up` | Start containers in background |
| `make down` | Stop everything |
| `make rebuild` | Full clean rebuild |
| `make reset` | Wipe the database and start fresh |
| `make logs` | Follow logs |
| `make shell` | Shell into the server container |
| `make db-shell` | psql into the database |
| `make migrate` | Run migrations |
| `make seed` | Seed test data |
| `make dev-local` | Start both servers locally |
| `make setup` | Install deps, migrate, seed (local) |
| `make test` | Run server tests |

---

## Running tests

```bash
make test
# or: cd server && npm test
```

The API needs to be running on port 3001. Tests cover:

- Making an initial offer
- Preventing duplicate offers
- Seller countering a buyer's offer
- Buyer accepting a seller's counter-offer
- Preventing other buyers from purchasing a reserved product
- Reserved buyer completing the purchase
- Direct purchase of an available product
- Preventing self-purchase
- Preventing purchase of sold products

---

## API reference

| Method | Endpoint                                        | Auth | Description                            |
|--------|--------------------------------------------------|------|----------------------------------------|
| POST   | `/api/auth/login`                                | No   | Log in with email + password            |
| GET    | `/api/products`                                  | No   | List all products                       |
| GET    | `/api/products/:id`                              | No   | Get product details + offers            |
| POST   | `/api/products`                                  | Yes  | Create a new listing (multipart/form)   |
| POST   | `/api/products/:id/purchase`                     | Yes  | Buy a product at list price             |
| POST   | `/api/products/:id/offers`                       | Yes  | Make an initial counter-offer           |
| POST   | `/api/products/:id/offers/:offerId/counter`      | Yes  | Counter an existing offer               |
| POST   | `/api/products/:id/offers/:offerId/accept`       | Yes  | Accept an offer (reserves the product)  |
| GET    | `/api/health`                                    | No   | Health check                            |

### Example: Login

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "alice@example.com", "password": "password123"}'
```

```json
{
  "token": "eyJ…",
  "user": { "id": "…", "email": "alice@example.com", "name": "Alice" }
}
```

### Example: Make a counter-offer

```bash
curl -X POST http://localhost:3001/api/products/<product-id>/offers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"price": 80}'
```

---

## What's next (if I had more time)

- **User registration**: a sign-up flow so you don't need seeded accounts
- **Status filter**: filter the product grid by Available / Reserved / Sold
- **Image S3 uploads**: swap local disk storage for signed S3 URLs
- **WebSocket notifications**: real-time alerts when someone counters you
- **Pagination**: once the platform grows past a few dozen products
- **CI/CD**: GitHub Actions to run tests, lint, build, deploy

---

## Notes for the assessor

- The UI is intentionally minimal
- Counter-offer logic is the core business rule and has the most test
  coverage.
- The API is stateless (JWT) and horizontally scalable out of the box.
- `make dev` boots the whole system with one command. You don't need to
  install anything beyond Docker.
- Business logic lives in `server/src/services/` and no HTTP coupling, easy
  to unit test.
- The API (`client/src/api/`) is split by domain with co-located React
  Query hooks. Each domain owns its types, calls, and cache logic.
- Auth persistence is handled by `isRestoring` in `AuthContext` and no
  flash-of-login-page on refresh.

---

Built with ☕ for the LinkBy Senior Full-Stack Developer assessment.