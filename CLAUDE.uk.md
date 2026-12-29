# mediateka-api

> Переклад `CLAUDE.md`. Якщо тексти відрізняються, правильний англійський.

REST API для особистого списку медіа. Кожна папка фічі в `src/` влаштована однаково: роутер → `validate` → контролер → сервіс → Prisma.

## Документи

- `PRD.md`: межі продукту і бізнес-правила. Прочитай його, перш ніж додавати або змінювати поведінку, яку бачить клієнт API.
- `ROADMAP.md`: задачі в порядку пріоритету з їхнім статусом. Прочитай його, коли обираєш, починаєш або завершуєш задачу.
- `CLAUDE.uk.md` і `PRD.uk.md`: українські переклади для людей. Основні файли — англійські. Оновлюй переклад у тій самій зміні, що й англійський файл.

## Перевірки

Запусти всі чотири, перш ніж повідомити, що зміна готова:

- `npm test`
- `npm run lint`
- `npm run typecheck`
- `npm run format:check`

## Що використовувати повторно

Розширюй наявне, а не пиши нове:

- Валідація запитів: `validate({ body, query, params })` у `src/middleware/validate.ts` разом зі схемою Zod у файлі `*.schema.ts` цієї фічі.
- Поля медіа: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema` і `listMediaQuerySchema` у `src/media/media.schema.ts`. Значення типу і статусу беруться з enum-ів Prisma.
- Статус, оцінка і дата завершення: кожен запис у базу проходить через `applyCompletionRule` у `src/media/completion-rule.ts`.
- Поля медіа у відповіді: `mediaSelect` у `src/media/media.service.ts`.
- Поточний користувач: `authenticate` на роутері, потім `getAuthUser(res)` у контролері. Обидві функції в `src/middleware/authenticate.ts`.
- Помилки: кидай `createError(status, message)` з `http-errors` або `ZodError` для 400 з помилками полів. Тіло відповіді будує `src/middleware/error-handler.ts`.
- Токени сесій: `hashToken` у `src/helpers/hash-token.ts`. У базі зберігається тільки хеш.

## Пастки

- Розібрані query і params читай з `res.locals.query` і `res.locals.params`. У `req.query` і `req.params` лишаються сирі рядки. Розібраним значенням замінюється тільки `req.body`.
- Новий параметр списку потребує трьох правок: `listMediaQuerySchema`, контролер `list`, який передає кожне поле за назвою, і `list` у сервісі.
- Невідомі поля в тілі запиту дають 400. Невідомі query-параметри ігноруються.
- Обмежуй кожен запит до медіа за `userId`. Запис іншого користувача дає такий самий 404, як і неіснуючий.
- Node запускає файли `.ts` напряму: пиши розширення `.ts` у відносних імпортах і використовуй тільки синтаксис, який Node може прибрати (union-типи замість `enum`, явні поля замість parameter properties).
- `generated/prisma` генерується, і його немає в Git. Після зміни `prisma/schema.prisma` запусти `npx prisma generate`.
- `npm run db:reset` видаляє всі дані в `dev.db`. Спитай користувача, перш ніж запускати.
- Усі тестові файли використовують спільну `test.db`, тому виконуються по черзі. Залишай `fileParallelism: false` і запускай тільки один `npm test` за раз.
- npm 12 блокує установчий скрипт `better-sqlite3`. Якщо всі звернення до бази падають через відсутній нативний модуль, попроси користувача дозволити скрипт, а потім запусти `npm run install` у `node_modules/better-sqlite3`.
