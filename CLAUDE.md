# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

This directory contains no code yet (not a git repo, no build/lint/test tooling). The only file is `Contrato de desarrollo – Ecommerce Bagisto.docx`, a Spanish-language (Peru) service contract for building an online store on **Bagisto** (open-source Laravel ecommerce platform). Update this file with real commands and architecture once the Bagisto project is scaffolded here.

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
