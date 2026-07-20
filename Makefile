COMPOSE = docker compose -f docker-compose.yml -f docker-compose.dev.yml

.PHONY: help up down build restart dev logs ps shell migrate seed db-shell reset dev-local setup test

help: ## Show this help message
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
		| sort \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'


# Docker Compose with hot-reload (recommended)

up: ## Start containers in the background
	$(COMPOSE) up -d

down: ## Stop and remove containers
	$(COMPOSE) down

build: ## Build Docker images
	$(COMPOSE) build

restart: down up ## Restart containers

dev: ## Start everything with hot-reload, run migrations + seed, follow logs
	@echo "    Starting with hot-reload..."
	$(COMPOSE) up -d
	@echo "    Running migrations..."
	$(COMPOSE) exec -T server npm run db:migrate 2>/dev/null || true
	@echo "    Seeding database..."
	$(COMPOSE) exec -T server npm run db:seed 2>/dev/null || true
	@echo ""
	@echo "  ┌─────────────────────────────────────────────────────────┐"
	@echo "  │  Frontend : http://localhost:5173  (HMR enabled)       │"
	@echo "  │  API      : http://localhost:3001/api                  │"
	@echo "  │  DB       : postgres://localhost:5432                  │"
	@echo "  └─────────────────────────────────────────────────────────┘"
	@echo ""
	$(COMPOSE) logs -f

logs: ## Tail logs from all services
	$(COMPOSE) logs -f

ps: ## Show running containers
	$(COMPOSE) ps

shell: ## Open a shell inside the server container
	$(COMPOSE) exec server sh

# ── Database ─────────────────────────────────────────────────────────

migrate: ## Run database migrations
	$(COMPOSE) exec -T server npm run db:migrate

seed: ## Seed the database with test users and products
	$(COMPOSE) exec -T server npm run db:seed

db-shell: ## Open a psql shell in the database container
	$(COMPOSE) exec db psql -U linkby -d linkby_marketplace

reset: ## Wipe all volumes and start fresh
	$(COMPOSE) down -v
	$(COMPOSE) up -d
	$(COMPOSE) exec -T server npm run db:migrate
	$(COMPOSE) exec -T server npm run db:seed
	@echo "Fresh start complete. Run 'make dev' to launch."

# Development (local, no Docker)

dev-local: ## Start both servers locally (requires local PostgreSQL & Node.js)
	@echo "Make sure PostgreSQL is running and the database exists."
	@echo "Copy .env files:  cp server/.env.example server/.env"
	@echo ""
	@echo "Starting server on :3001 and client on :5173..."
	@trap 'kill 0' EXIT; \
		(cd server && npm run dev) & \
		(cd client && npm run dev) & \
		wait

setup: ## Install dependencies, migrate, and seed (local dev)
	@echo "Installing server dependencies..."
	cd server && npm install
	@echo "Installing client dependencies..."
	cd client && npm install
	@echo "Generating migrations..."
	cd server && npm run db:generate
	@echo "Running migrations..."
	cd server && npm run db:migrate
	@echo "Seeding database..."
	cd server && npm run db:seed
	@echo ""
	@echo "Setup complete. Run 'make dev-local' to start."

# Tests

test: ## Run server tests (requires the server to be running on :3001)
	cd server && npm test
