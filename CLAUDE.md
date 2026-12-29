# mediateka-api

REST API for a personal media list. Each feature folder in `src/` follows one path: router → `validate` → controller → service → Prisma.

## Docs

- `PRD.md`: product scope and business rules. Read it before you add or change behavior that an API client can see.
- `ROADMAP.md`: tasks in priority order with their status. Read it when you choose, start or finish a task.
- `specs/`: one specification per feature. Read the feature's file before you plan, implement, review or change that feature.
- `docs/openapi.yaml`: the OpenAPI description behind the `/docs` page. When an endpoint changes, update it in the same change. `npm test` compares only methods and paths, so check fields and errors by hand.
- `CLAUDE.uk.md` and `PRD.uk.md`: Ukrainian translations for people. The English files are the source of truth. Update the translation in the same change as its English file.

## Checks

Run all four before you report a change as done:

- `npm test`
- `npm run lint`
- `npm run typecheck`
- `npm run format:check`

## Reuse

Extend these instead of writing new ones:

- Request validation: `validate({ body, query, params })` in `src/middleware/validate.ts`, with a Zod schema in the feature's `*.schema.ts`.
- Media fields: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema` and `listMediaQuerySchema` in `src/media/media.schema.ts`. The type and status values come from the Prisma enums.
- Status, rating and completion date: every write goes through `applyCompletionRule` in `src/media/completion-rule.ts`.
- Media response fields: `mediaSelect` in `src/media/media.service.ts`.
- Current user: `authenticate` on the router, then `getAuthUser(res)` in the controller. Both are in `src/middleware/authenticate.ts`.
- Errors: throw `createError(status, message)` from `http-errors`, or a `ZodError` for a 400 with field errors. `src/middleware/error-handler.ts` builds the response body.
- Session tokens: `hashToken` in `src/helpers/hash-token.ts`. The database stores only the hash.

## Gotchas

- Read the parsed query and params from `res.locals.query` and `res.locals.params`. `req.query` and `req.params` keep the raw strings. Only `req.body` is replaced with the parsed value.
- A new list parameter needs three edits: `listMediaQuerySchema`, the `list` controller, which passes each field by name, and `list` in the service.
- Unknown fields in a body give a 400. Unknown query parameters are ignored.
- Scope every media query by `userId`. An item of another user gives the same 404 as a missing item.
- Node runs the `.ts` files directly: write the `.ts` extension in relative imports, and use only syntax that Node can strip (union types instead of `enum`, explicit fields instead of parameter properties).
- `generated/prisma` is generated and not in Git. Run `npx prisma generate` after a change in `prisma/schema.prisma`.
- `npm run db:reset` deletes all data in `dev.db`. Ask the user before you run it.
- All test files share `test.db`, so they run one after another. Keep `fileParallelism: false`, and run one `npm test` at a time.
- npm 12 blocks the install script of `better-sqlite3`. When every database call fails because the native binding is missing, ask the user to allow the script, then run `npm run install` in `node_modules/better-sqlite3`.
