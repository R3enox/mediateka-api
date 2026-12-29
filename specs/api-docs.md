# API documentation

## Goal

A person who uses the API can read what every endpoint accepts and returns, and try it, on one page in the browser. The description stays true to the code.

## Behavior

The feature is done when:

### Description

- `docs/openapi.yaml` describes every account and media endpoint in OpenAPI format, in English.
- `/docs` is a page for people, so the description leaves it out.
- Each endpoint lists its input, its successful response and every error it can really return, including the general 500 for an unexpected server failure.
- Inputs and responses have example values that the API accepts. The login example is the demo user from `README.md`.
- The described limits, allowed values and defaults match the business rules in `PRD.md`.
- The description shows which endpoints need a logged-in user.

### Page

- `/docs` shows the description as a Swagger UI page and opens without login.
- "Try it out" sends real requests for every endpoint, including those that create, change and delete data.
- After a login or registration from the page, requests to the media endpoints from the same page work as that user.

### Keeping the description current

- `CLAUDE.md` has a rule: when an endpoint changes, `docs/openapi.yaml` is updated in the same change.
- `npm test` fails when an endpoint exists in the code but not in the description, and when it exists in the description but not in the code. The author of a change checks fields and errors by hand.
- `npm test` fails when the file is not a valid OpenAPI description.

### Error fixes

- `GET /media` accepts `page` up to 1,000,000. A larger value gives a 400 with an error for the field `page`.
- For a logged-in user, `GET`, `PATCH` and `DELETE` on a media item address that cannot be decoded, such as `/media/%E0`, give a 400 with an error for the field `id`, in the same format as `/media/abc`.
- The description lists both cases as 400.

### Project docs

- `PRD.md` and `PRD.uk.md` list the documentation page as a feature and the `page` limit as a list rule.
- `README.md` gives the address of the page and says what a person can do there.

## Edge cases

- `page` is within the limit but after the last page: 200 with an empty list, as now.
- `/media/%E0` without login: 401, as for every other media address.
- `docs/openapi.yaml` is missing or is not valid YAML: the server stops at startup with an error.
- `docs/openapi.yaml` is valid YAML but not a valid OpenAPI description: the server starts, and `npm test` fails.
- The demo data is not loaded: the login example gives a 401, as for any unknown user.

## Out of scope

- Sorting by rating and filtering by type.
- The open questions in `PRD.md`.
- Any change to API behavior other than the two error fixes above.
- A separate address that serves the description file.
- Generating the description from the code.
- An automatic check of fields and errors against the description.
- A translation of the description.
- A custom design for the page.

## Open questions

- Do the two error fixes replace real 500 responses? This comes from reading the code. Confirm it with requests before the fix.
