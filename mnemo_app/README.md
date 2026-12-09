# Mnemo frontend

The Expo SDK 58 client uses React Native, TypeScript and Expo Router. File-based routes live in `src/app/`.

Use Node.js 24 and run the following from this directory.

```sh
npm ci
npm start
```

Use `npm run web` for browser development. Copy [the frontend environment template](.env.example) to `.env.local` and start the Express service to load standard list templates. The [project README](../README.md#getting-started) covers setup for both packages and device addressing.

Run `npm test` and `npx --no-install tsc --noEmit` with the project dependencies installed. See the [frontend guide](../docs/FRONTEND.md) for editor workflows and the [deployment guide](../docs/DEPLOYMENT.md) for guarded static builds and verification.
