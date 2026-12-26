# Bilimora

**Philosophy:** `HUMAN FIRST. AI SECOND.`  
**Founder:** Амаржаргал · **AI Mentor:** Архи (101 specialized educational & research agents)

Bilimora is an educational intelligence and cognitive discovery platform combining Socratic AI mentoring (server-enforced autonomy modes A–D), deterministic CAS/SI step-by-step reasoning verification, cognitive capability tracking, isomorphic knowledge-transfer labs, predictive pre-generation caching, Pre/Post/Transfer empirical research workflows, autonomous SHIVA 3D simulations, Harvard & FIPI exam preparation, Deep Research Marathon, and saved conversations across RU, MN, and EN.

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
- **Production bundle:** `npm run build`
- **Full automated test suite (31 test files, 239 verified tests):** `npm test`

## Documentation

- [AUDIT_REPRODUCIBILITY.md](./AUDIT_REPRODUCIBILITY.md) — Independent audit commands, exact test taxonomy (9 HTTP integration, 22 unit/OS-process, 0 browser E2E), and honest limitations
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System boundaries, unified Express/Vite entry points, and ARCHI multi-agent orchestrator
- [SECURITY.md](./SECURITY.md) — Authentication, cryptographic sessions, RBAC, Safety Core kill switch, minor consent, MODE A autonomy enforcement, SSRF guard, and CSRF/CORS
- [API.md](./API.md) — Full HTTP API contract
- [DATABASE.md](./DATABASE.md) — Atomic JSON persistence, backups, schema guarantees, and Firebase config
- [TESTING.md](./TESTING.md) — Unit, integration, math/SI verification, cognitive simulation, and security test architecture
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Engineering workflow and code standards
