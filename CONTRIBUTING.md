# Contributing to Bilimora

## Core Principle

**HUMAN FIRST. AI SECOND.**  
New educational features and AI agent behaviors must prioritize independent student reasoning, explicit assumptions, dimensional/logical verification, and clear Socratic scaffolding over instant answer dumps.

## Development Workflow

1. **Branching & Setup:** Work from clean feature branches with Node 22+ and `npm install`.
2. **Code Style:**
   - Strict TypeScript across `src/`, `server/`, and `tests/`.
   - Formatting managed with `.prettierrc`; linting enforced by `eslint.config.js`.
   - Validate all external inputs with Zod schemas in `server/validators/schemas.ts`.
   - Use `server/utils/atomicStore.ts` (`readJsonStore` / `writeJsonStore`) for JSON persistence — never write directly with `fs.writeFileSync`.
3. **Security Requirements:**
   - Never hardcode passwords, fallback secrets, or admin tokens.
   - Use `apiFetch` (`src/services/apiClient.ts`) or `credentials: 'include'` on frontend `/api/*` requests — never store auth secrets in `localStorage`.
   - Never modify or bypass `ssrfGuard.ts`, `cryptoAuth.ts`, or `resolveScopedCognitiveUser`.
4. **Verification Gate:** Before opening a PR or finalizing changes, ensure all checks pass:
   ```bash
   npm run lint
   npm test
   npm run build
   ```
