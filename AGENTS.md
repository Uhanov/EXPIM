# EXPIM prototype

## Purpose
Build a static Russian-language management analytics prototype for Ozon and Wildberries, using the supplied assignment PDF and the user's implementation brief.

## Stack and limits
Vue 3, TypeScript, Vite, Tailwind CSS, shadcn-vue-style components, Lucide icons, JSON seed data, and localStorage. No backend, database runtime, authentication, router dependency, or test framework. Keep calculations in pure TypeScript and money in integer kopecks.

## Architecture
Keep the domain independent from Vue and storage. Use a single application state and one derived FIFO result. Validate and calculate a candidate state before saving it; publish it to the UI only after storage succeeds. Use native hash navigation for the four required sections. Avoid abstractions that do not solve a current requirement.

## Commands
Use the scripts declared in `package.json`:

- `npm run dev` — local Vite server.
- `npm run verify` — three focused FIFO/report checks.
- `npm run typecheck` — Vue and TypeScript check.
- `npm run build` — typecheck and production Vite build.
- `npm run preview` — serve the production build locally.

Do not add tests or infrastructure beyond the compact business verification script.

## Git
Keep user data and secrets out of Git. Do not rewrite existing history or publish a remote. Commit only completed, coherent work and leave the final tree clean.

## Agents
Assign independent directories and interfaces before delegating. The root agent owns project configuration and integration. Do not create further levels of delegation.

## Assignment priority
The attached PDF is the source for the employer's acceptance criteria. The user's pasted request supplies the implementation plan and additional constraints. If their details differ, satisfy the PDF's required behavior while keeping within the user's explicitly selected technology limits.

## Scope
Implement only the requested prototype, required documentation, and minimum verification. Clearly separate implemented behavior from future production recommendations.
