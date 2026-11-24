# Todo frontend

Requires Node.js 22.13 or later within the 22.x line, Node.js 24.x, or
Node.js 26 or later, and the .NET 10 backend. From the repository root:

```powershell
dotnet run --project sources\backend\src\Todo.Api
```

In another terminal:

```powershell
Set-Location sources\frontend
npm install
npm run dev
```

Open the address printed by Vite. Its development and preview servers proxy
`/api` to the backend at `http://127.0.0.1:5284`. A production deployment must
serve the built frontend and reverse-proxy `/api` to the backend on the same
origin.

Run `npm run test`, `npm run lint`, and `npm run build` in the frontend
directory to validate the application.
