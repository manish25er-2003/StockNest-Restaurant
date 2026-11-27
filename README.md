# Royal Taste Restaurant Platform

One JavaScript React application for customer QR ordering and role-based restaurant management.

## Requirements

- Node.js 22.12 or newer
- pnpm 10.34.9

## Run the application

```sh
pnpm install
pnpm dev
```

Open the customer menu at `http://127.0.0.1:5183/menu/T05` or the management dashboard at `http://127.0.0.1:5183/admin/dashboard`.

The app uses local mock data and browser storage. No Firebase client connection or authentication is enabled. The existing Firebase Functions, rules, and environment examples remain in the repository for a later integration phase.

## Build

```sh
pnpm build
```

To check the retained Functions package separately:

```sh
pnpm build:functions
```

## Menu data

The available menu prices are limited to dishes and prices clearly visible in the supplied dashboard reference. Other listed categories are present, but are left without priced items until the restaurant menu image is supplied.
# StockNest-Restaurant
