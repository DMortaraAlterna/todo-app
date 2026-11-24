# Todo backend

## Run and test

Prerequisite: .NET SDK 10.

```powershell
dotnet run --project sources\backend\src\Todo.Api
dotnet test sources\backend\Todo.sln
```

By default the API listens on `http://127.0.0.1:5284`. The local Vite
development origins `http://localhost:5173` and `http://127.0.0.1:5173` are
allowed by CORS.

Data is stored in `sources\backend\src\Todo.Api\data\todos.json`, relative to
the API content root. Set the `Data__FilePath` environment variable to use a
different file. The file is created on the first write. The repository
coordinates access within a single backend instance; do not share the file
between instances. The data directory is excluded from Git.

## API

All endpoints are under `/api/todos`. Responses and request bodies use JSON.
The `status` values are the case-sensitive strings `Todo`, `Doing`, and `Done`.

### List

`GET /api/todos` accepts optional query parameters:

| Parameter | Meaning |
| --- | --- |
| `search` | Case-insensitive substring search in title and description. |
| `status` | Filter by one status. |
| `createdFrom` | Inclusive creation timestamp with an explicit UTC offset. |
| `createdBefore` | Exclusive creation timestamp with an explicit UTC offset. |
| `page` | One-based page number; defaults to 1. |

Use ISO 8601 timestamps such as `2026-03-28T23:00:00Z`, URL-encoding query
values as needed. For a local calendar-date range, the client converts the
start of the first day and the start of the day after the last day to UTC.

The response contains `items`, `page`, and `total`. Pages contain at most 10
items; `total` is the count before pagination. Items are ordered by creation
date descending and then by ID.

### Create

`POST /api/todos`

```json
{ "title": "Buy milk", "description": "Two bottles" }
```

Returns `201` and the created item. The server assigns the ID, UTC creation
date and initial `Todo` status. The description may be omitted or null.

### Update

`PUT /api/todos/{id}`

```json
{ "title": "Buy milk", "description": null, "status": "Doing" }
```

Returns `200` and the updated item, or `404` if it does not exist. Creation
date and ID are preserved.

### Delete

`DELETE /api/todos/{id}` returns `204`, or `404` if the item does not exist.

Title is required, is trimmed, must be one line, and is limited to 200
characters. Description is optional and limited to 2,000 characters. Invalid
input returns `400`; storage failures return `500` and are logged. Malformed
or invalid stored data is never silently replaced with an empty list.
