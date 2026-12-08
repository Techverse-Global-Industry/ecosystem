# TechVerse

Three connected products in one monorepo:

- **TechVerse Global:** the public ecosystem hub and Projects marketplace.
- **TG Housing:** property discovery and the tenant portal.
- **TG Management:** the internal operating system.

Start with [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Requirements: [the spec](docs/TechVerse_Global_Three_System_Product_Specification.pdf). Data model: [docs/ER.md](docs/ER.md). Decisions: [docs/DECISIONS.md](docs/DECISIONS.md).

## Quick start

```bash
pnpm install
cp .env.example .env
pnpm db:local                 # terminal 1: local Postgres 17
pnpm db:deploy && pnpm db:seed
pnpm dev                      # techverse :3000 · housing :3001 · management :3002
```

## Checks (same as CI)

```bash
pnpm check   # lint + boundaries + typecheck + tests
```
