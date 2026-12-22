<!-- product-evolution-memory -->
- **Last Updated:** YYYY-MM-DD
- **Commit / Ref:** <short-sha>
- **Status:** Draft
- **Confidence:** High
- **Confirmed By:** Unconfirmed (Agent Discovery)

# Technical Architecture

> Copy into `<project-root>/.product-evolution/ARCHITECTURE.md` during Layer 0. Record verified technical facts with file citations.

## Stack & Frameworks
- **Languages:** `<languages & versions>` `[FACT]`
- **Frameworks & Core Libraries:** `<frameworks>` `[FACT]`
- **Package / Build Tooling:** `<package manager, bundler, monorepo setup>` `[FACT]`

## Application Structure
- **Architectural Style:** `<monolith / modular monolith / client-server / microservices / library>` `[FACT]`
- **Top-Level Modules:**
  - `<dir/>` — `<responsibility>` `[FACT]`
- **Shared Contracts / Single Source of Truth:** `<shared types, OpenAPI, schema paths>` `[FACT]`

## Data Models & Persistence
- **Database / Storage Engine:** `<engine>` `[FACT]`
- **Core Entities & Relationships:** `<key tables/models>` `[FACT]`
- **Migration & Seeding Strategy:** `<how schema evolves>` `[FACT]`

## API & Integration Surface
- **API Style & Auth Model:** `<REST/GraphQL/RPC/CLI, auth mechanism>` `[FACT]`
- **External / Third-Party Integrations:** `<services, webhooks, SDKs, or None>` `[FACT]`

## Testing & Deployment Infrastructure
- **Test Suites & Commands:** `<unit, integration, E2E commands & verified status>` `[FACT]`
- **CI/CD & Hosting Config:** `<workflows, Docker, cloud/edge targets>` `[FACT]`
