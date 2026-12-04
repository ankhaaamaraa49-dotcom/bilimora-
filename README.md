# Bilimora

**Philosophy:** `HUMAN FIRST. AI SECOND.`  
**Founder:** Амаржаргал · **AI Mentor:** Архи (101 specialized educational & research agents)

Bilimora is a next-generation intelligent educational platform combining cognitive skill tracking, Socratic mentoring, knowledge-graph claim verification, predictive pre-generation caching, scientific experiment sessions, and presentation authoring across RU, MN, and EN.

## Quick Start

1. Copy environment template and configure secrets:
   ```bash
   cp .env.example .env
   ```
   Configure `GEMINI_API_KEY`, `SERVER_SECRET` (32+ random bytes), and `ADMIN_SECRET`.

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run development server (port 3000):
   ```bash
   npm run dev
   ```

4. Production build and start:
   ```bash
   npm run build
   npm start
   ```

## Quality Checks

- **Lint & Typecheck:** `npm run lint` (`eslint . && tsc --noEmit`)
- **Typecheck only:** `npm run typecheck`
- **Test suite (27 tests):** `npm test`

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System boundaries, unified Express/Vite entry points, and ARCHI multi-agent orchestrator
- [SECURITY.md](./SECURITY.md) — Authentication, cryptographic sessions, RBAC, SSRF guard, CSRF/CORS, and error sanitization
- [API.md](./API.md) — Full HTTP API contract
- [DATABASE.md](./DATABASE.md) — Atomic JSON persistence, backups, schema guarantees, and Firebase config
- [TESTING.md](./TESTING.md) — Unit, integration, and security test architecture
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Engineering workflow and code standards
