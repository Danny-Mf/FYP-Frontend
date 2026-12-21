# Supermarket Expiry System: Frontend

The web pages for a system that helps supermarkets track products close to
expiry, forecast sales, plan price cuts and schedule restocking.

Built with Next.js, TypeScript and Tailwind CSS. It needs the API from the
separate `FYP-Backend` repository. Commands are for Windows PowerShell and run
from this folder.

## First-time setup

You need Node.js 20.9 or newer.

```powershell
npm.cmd install
```

## Run

Start the backend first, then:

```powershell
npm.cmd run dev
```

Open http://localhost:3000. To check the connections, open
http://localhost:3000/status. The frontend expects the backend at
http://127.0.0.1:8000. To use another address, set `BACKEND_URL` in a file named
`.env.local`.

## Check

```powershell
npm.cmd run lint
npm.cmd run build
```
