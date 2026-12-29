# Product requirements: mediateka-api

## Product

A REST API to keep a personal list of books, movies, series and games. Each user is one person who keeps their own list. There is no frontend. The project runs only locally.

## Features

- Account: register, log in, log out, get the current user.
- Media items: create, read, update and delete an item.
- List: get the items page by page, with optional filters by type and status and optional sorting by rating.
- API documentation: read and try every endpoint on one page in the browser, without login.

The product has no other features.

## Business rules

### Access

- A user sees and changes only their own items. For another user's item, the API answers as if the item does not exist.
- All media endpoints need a logged-in user.
- An email belongs to one account. Upper and lower case do not matter.
- A password has at least 8 characters.
- Registration also logs the user in. A session lasts 7 days.

### Media items

- An item has a title of 1 to 100 characters, a type and a status.
- The type is `book`, `movie`, `series` or `game`.
- The status is `planned`, `in_progress` or `completed`. A new item is `planned` by default.

### Rating and completion date

- A rating is a whole number from 1 to 5. Only completed items have a rating.
- A completed item can have no rating.
- The API sets the completion date when an item becomes completed. The date does not change while the item stays completed.
- When an item is no longer completed, the API removes its rating and completion date.

### List

- The newest items are first by default.
- The list can be sorted by rating, from the highest (default) or from the lowest. Items without a rating are always last. Items with the same rating, and items without a rating, are ordered newest first.
- A page has 20 items by default and 100 at most.
- The response includes the total number of items and pages for the current filters.

## Open questions

- Can a user remove the rating of a completed item and keep the item completed? The API has no way to do this now.
- Can a list have two items with the same title and type? The API allows this now.
