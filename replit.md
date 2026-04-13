# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### Time Doctor (`artifacts/time-doctor`)
- **Type**: Expo (React Native) mobile app
- **Preview path**: `/` (root)
- **Stack**: Expo Router, React Native, AsyncStorage, react-native-gesture-handler, react-native-reanimated, expo-blur, @expo-google-fonts/inter, @react-native-community/slider
- **Features**:
  - Swipeable main frame (Countdown, Stopwatch, Alarm tabs)
  - Countdown Timer: scroll-wheel time picker, multiple timers with swipe gestures (+30s, +1m, delete)
  - Stopwatch: HH:MM:SS.cs display, saves history cards on reset
  - Alarm: 12-hour time picker, toggle on/off, swipe to delete
  - Settings screen: alarm tone picker, volume slider, vibration toggle
  - Dark/light mode via system preference
  - Liquid-glass/frosted-glass card aesthetic
  - Inter font with tabular numerals
  - All state persisted with AsyncStorage

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
