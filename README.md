# Things CRUD app

A small full stack app for keeping a list of things. The browser interface reads and writes through the Express API, and SQLite stores the list in `data/items.db` so it survives server restarts. The interface includes live search, inline editing, delete confirmation, responsive layouts, and clear loading and save feedback.

## Requirements

- Node.js 22.5 or newer (the app uses Node's built-in SQLite module)
- npm

## Run locally

```sh
npm install
npm start
```

Open <http://localhost:3000>. Set `PORT` to choose another port. The SQLite database is created on the first run.

## Data model

The `items` table has an integer auto-incrementing `id`, a required `name` (1 to 120 trimmed characters), and UTC `created_at` and `updated_at` timestamps. Both the API and the database enforce the name constraint.

## API

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/items` | List items |
| GET | `/api/items/:id` | Get one item; `404` when missing |
| POST | `/api/items` | Create from `{ "name": "..." }`; returns `201` |
| PUT | `/api/items/:id` | Update an item's name; `404` when missing |
| DELETE | `/api/items/:id` | Delete; returns `204`, or `404` when missing |

Invalid names and malformed JSON return `400`. The frontend uses these API routes for create, read, update, and delete; it does not access SQLite directly.

## Try the API

```sh
curl http://localhost:3000/api/items
curl -X POST http://localhost:3000/api/items -H "Content-Type: application/json" -d '{"name":"A new thing"}'
curl -X PUT http://localhost:3000/api/items/1 -H "Content-Type: application/json" -d '{"name":"A renamed thing"}'
curl -i -X DELETE http://localhost:3000/api/items/1
```

The brief asks for a compact app with a designed schema, API-backed frontend, and validated input. This uses SQLite for local persistence and keeps the schema to the single resource in scope.
