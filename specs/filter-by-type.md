# Filter by type

## Goal

A user can see only the books, movies, series or games from their media list.

## Behavior

The feature is done when:

### Filter

- `GET /media?type=book` returns only the user's items with the type `book`. The same works for `movie`, `series` and `game`.
- A request has one type at most.
- Without `type`, the list has items of every type, as now.
- The filter does not change the order: newest first, or the order that `sort` and `order` set.

### With the other parameters

- `type` works together with `status`, `sort`, `order`, `page` and `perPage`, in any combination.
- With `type` and `status`, the list has only the items that match both.
- The list is filtered first and then divided into pages. Going through all pages returns each matching item exactly once.
- `totalItems` and `totalPages` count only the items that match the filters.

### Errors

- A `type` value other than `book`, `movie`, `series` or `game` gives a 400 with an error for the field `type`, in the same format as an invalid `status`.

### Project docs

- `docs/openapi.yaml` describes the `type` parameter and its allowed values.
- `PRD.md` and `PRD.uk.md` list filtering by type as a feature.

## Edge cases

- No item matches: 200 with an empty list, `totalItems` 0 and `totalPages` 0.
- `page` is after the last page of the filtered list: 200 with an empty list and the totals of the filtered list.
- `type` is empty (`?type=`), in upper case (`?type=BOOK`) or given twice, even with the same value: 400 with an error for the field `type`, as for `status`.
- `type` and another parameter are both invalid: 400 with an error for each of these fields.
- Another user has items of the requested type: they are not in the list or in the totals.
- The request has no login: 401, even when `type` is invalid.

## Out of scope

- Several types in one request.
- Excluding a type.
- Filtering by any other field.
- The number of items of each type in the response.
- Any change to the `status` filter or to sorting.
- The open questions in `PRD.md`.

## Open questions

None.
