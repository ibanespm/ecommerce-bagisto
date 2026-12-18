# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

Monorepo for "Sumaq Import": **Bagisto 2.4** (Laravel 12) in `backend/` used headless (admin + GraphQL API), and a **Next.js 16** storefront in `frontend/`. Everything runs in Docker. The client contract (`*.docx`, gitignored) defines scope.

Read before working:
- `README.md` — dev setup and the "what command after which change" table (dev and prod).
- `docs/ARQUITECTURA.md` — architecture, request flow, security, performance, known gaps.
- `deploy/DESPLIEGUE.md` — Ubuntu production deployment.
- `backend/CLAUDE.md` (Bagisto internals) and `frontend/AGENTS.md` (Next 16 has breaking changes: read `node_modules/next/dist/docs/` before writing Next code).

Key facts:
- Dev: `docker compose start` (backend http://localhost:8000/admin) + `cd frontend && npm run dev` (http://localhost:3000). PHP opcache does not revalidate: after PHP edits run `docker compose restart app queue`.
- Frontend checks: `npm run lint`, `npm run typecheck`, `npm run build` in `frontend/`.
- Prod: `docker-compose.prod.yml`, driven only by `deploy/sumaq.sh` (instalar, desplegar, actualizar, respaldo, importar, estado, logs, artisan, exportar). Do not add more deploy scripts; add subcommands.
- Bagisto's Blade storefront (`Webkul/Shop`) is not exposed (internal nginx redirects it to Next) but must NOT be removed: customer emails and some admin views depend on it.
- Storefront key is server-only (`BAGISTO_STOREFRONT_KEY`); never expose it via `NEXT_PUBLIC_*`. Browser calls go through the allowlisted proxy `frontend/src/app/api/graphql/route.ts`.
- The bundled `Webkul/PayU` package is PayU **India**; PayU Perú (Latam) is still pending.

## Project scope (from the contract)

In scope:
- Bagisto store with **PayU Perú** payment gateway integration
- Theme customization
- Peru-specific configuration: IGV (VAT), ubigeo (department/province/district), DNI/RUC customer fields, shipping by zones
- Initial load of up to 50 products, testing, production deployment, 2-hour training

Explicitly out of scope (quote separately, needs written acceptance): SUNAT electronic invoicing (PSE/OSE), mobile apps, ERP/marketplace integrations, extra product loading.

Deliverables: admin access, user manual, video tutorials. Design allows 2 review rounds. A backup must be taken before any production change.

Other constraints: delivery in 3–4 weeks; client owns hosting/domain (contracted in their name); the Bagisto platform and third-party components keep their own licenses; client data is handled per Peru's Ley 29733 (personal data protection).

## Working conventions

- Documentation and client-facing material are in Spanish; keep UI strings, manuals and communications in Spanish (es-PE) unless told otherwise.
- Treat anything outside the scope above as a change request, not something to implement silently.
- The contract contains personal/identity details of the parties; do not copy them into code, commits or external services.
