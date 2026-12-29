# Sort by rating

## Goal

A user can see their media list in order of rating, with the best or the worst items first.

## Behavior

The feature is done when:

### Order

- `GET /media?sort=rating` returns the items from the highest rating to the lowest.
- `order=desc` gives the same order as no `order`. `order=asc` returns the items from the lowest rating to the highest.
- Items without a rating come after all rated items, for both values of `order`.
- Items with the same rating are ordered newest first, for both values of `order`. The same rule applies among the items without a rating.
- Without `sort` and `order`, the list keeps its current order: newest first.

### With the status filter and pages

- Sorting works together with `status`, `page` and `perPage`, in any combination.
- The whole filtered list is sorted first and then divided into pages. Going through all pages returns each item exactly once.
- Sorting does not change `totalItems` and `totalPages`.

### Errors

Each case gives a 400 in the same format as an invalid `status`:

- A `sort` value other than `rating`: an error for the field `sort`.
- An `order` value other than `asc` or `desc`: an error for the field `order`.
- `order` without `sort`, even when the `order` value is valid: an error for the field `order`.

### Project docs

- `PRD.md` and `PRD.uk.md` list sorting by rating as a feature and state its order rules.

## Edge cases

- No item in the result has a rating, for example with `status=planned`: 200, newest first.
- The list is empty: 200 with an empty list.
- `page` is after the last page: 200 with an empty list, as without sorting.
- `sort` or `order` is empty (`?sort=`), in upper case (`?sort=RATING`) or given twice: 400 with an error for that field, as for `status`.
- The request has no login: 401, even when `sort` or `order` is invalid.

## Out of scope

- Sorting by any other field, or by several fields.
- Filtering by rating.
- Filtering by type.
- Remembering the chosen order between requests.
- The open questions in `PRD.md`.

## Open questions

None.
