# Supermarket Expiry System: Frontend

The web interface for a system that helps supermarkets and shops in Kigali stop
losing money to expired stock: restocking by batch and shelf location, a till
that sells first-expired-first-out and blocks expired goods, expiry monitoring,
sales forecasts, selling strategies, stock counts, reports and more. It follows
the project's Software Requirement Specification (SRS).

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

Open http://localhost:3000. The frontend expects the backend at
http://127.0.0.1:8000. To use another address, set `BACKEND_URL` in a file named
`.env.local`. To check the connections, open http://localhost:3000/status.

For a demo, run the backend's `scripts\generate_demo_data.py` and log in as
`owner@kigalifresh.rw`, `manager@kigalifresh.rw`, `stock@kigalifresh.rw` or
`cashier@kigalifresh.rw` with the password `Demo-2026!`.

## What each role sees

The menu shows only what a role may use; the backend checks every request too.

| Role | Main pages |
|---|---|
| Owner, Manager | Dashboard, approvals, everything below, forecasts, selling strategies, reports, staff, settings, audit log |
| Stock keeper | Today's work, restock, stock and batches, expiry and shelf check, shelf lists, store layout, counts, damage and disposal, stock reports |
| Cashier | Point of sale, own sales, customer returns, products |
| System administrator | Shops, jobs and backups, email and SMS outbox, audit log |

## How the code is organised

| Folder | Contents |
|---|---|
| `src/app/(app)/` | The pages behind the login, one folder per page |
| `src/app/login`, `signup`, `forgot-password` | The public pages |
| `src/components/` | Shared pieces: `ui.tsx` (cards, tables, badges), `json-form.tsx`, `action-button.tsx`, charts, scanner, menu |
| `src/lib/backend.ts` | The server action every page uses to send changes to the backend |
| `src/lib/session.ts` | The logged-in person, their branches, and page access by role |
| `src/lib/messages-rw.ts`, `src/lib/rw/` | Kinyarwanda text |

Pages read data on the server with `getAsUser()`. Forms and buttons send changes
with `callBackend()`, which also shows the backend's error next to each field.
The login is kept in an HttpOnly cookie that page scripts cannot read.

## Languages

All text is written in English inside `t("...")`. The Kinyarwanda version of
each string is in `src/lib/rw/`. Text without a Kinyarwanda entry shows in
English, and so do some messages that come from the backend.

**The Kinyarwanda text is a first draft written without a native speaker. Have
it reviewed before the system is used in a shop or presented.**

## The till

The point of sale works on a 10-inch tablet and with keyboard-style barcode
scanners. It can also use the device camera. Sales can be held and resumed.
When the server cannot be reached, a sale is kept on the device and sent when
the connection returns; it is saved only once, even if sent twice. While offline
the till shows list prices, and approved discounts apply when the sale is sent.

## Check

```powershell
npm.cmd run lint
npm.cmd run build
```
