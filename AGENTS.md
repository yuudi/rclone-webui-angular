# AGENTS.md - Project Maintenance & Architecture Guide

Welcome to the **rclone-webui-angular** project! This repository contains an Angular-based Web UI for managing [rclone](https://rclone.org/) remote control endpoints (`rclone rcd`).

---

## 1. Project Overview

- **Name**: `rclone-webui-angular`
- **Current Framework Version**: Angular 22.3.4
- **Primary Purpose**: Managing rclone remotes, backends, file exploration, job transfers, mounts, cron jobs, and serve instances via rclone's HTTP Remote Control API (`rclone rcd`).
- **Core Technology Stack**:
  - **Framework**: Angular (Standalone Components / Services / RxJS)
  - **UI Library**: Angular Material & CDK
  - **HTTP Communication**: Angular `HttpClient` interacting with `rclone` RC API
  - **Linting & Formatting**: ESLint, Prettier

---

## 2. Project Directory Structure

```
rclone-webui-angular/
├── docs/                      # Documentation assets & guides
├── src/
│   ├── app/
│   │   ├── cores/             # Core singletons and fundamental infrastructure
│   │   │   ├── not-found/     # 404 handler
│   │   │   ├── remote-control/# Rclone RC connection & communication services
│   │   │   └── storage/       # Local storage abstraction
│   │   ├── features/          # Feature modules
│   │   │   ├── connection/    # Remote connection editor & list
│   │   │   ├── dashboard/     # Status dashboard & summary
│   │   │   └── functions/     # Rclone operations
│   │   │       ├── backend/   # Backend / remote management
│   │   │       ├── cron/      # Scheduled tasks
│   │   │       ├── explorer/  # File browser / transfers
│   │   │       ├── job/       # Async job monitoring
│   │   │       ├── mount/     # Remote mount management
│   │   │       └── serve/     # Serve protocol management
│   │   └── shared/            # Shared pipes, directives, and utility components
│   ├── assets/                # Static assets & icons
│   ├── environments/          # Build environment configs
│   ├── locale/                # i18n translation files
│   ├── index.html
│   ├── main.ts
│   └── styles.scss            # Global styling
├── angular.json               # Angular CLI configuration
├── package.json               # Project dependencies and npm scripts
└── tsconfig.json              # TypeScript compilation configuration
```

---

## 3. Core Architecture & Key Services

1. **`RemoteControlService` (`src/app/cores/remote-control/remote-control.service.ts`)**:
   - Central HTTP gateway for invoking rclone `rc` endpoints (`/rc/...` or operation routes like `operations/list`).
   - Responsible for setting basic HTTP authorization headers and parsing response payloads.
2. **`ConnectionService` (`src/app/cores/remote-control/connection.service.ts`)**:
   - Manages active and stored rclone connection credentials in local storage (`StorageService`).
3. **Features Module Breakdown**:
   - **Backend**: List, inspect, create, and delete rclone remotes/backends.
   - **Explorer**: Navigate remote file systems, download/upload, copy/move files.
   - **Job**: Track running rclone asynchronous tasks and execution stats.
   - **Mount / Serve / Cron**: Interact with `mount/mount`, `serve/...`, and scheduled tasks.

---

## 4. Development Workflow & Scripts

Each subagent that edits files works in its own Git worktree. The primary agent merges completed changes, then removes the temporary worktree and branch.

On the local Windows setup, use PowerShell and invoke `rclone.exe` explicitly.
The `rclone` alias has been redefined.

- **Install Dependencies**: `npm install`
- **Start Dev Server** (Angular only): `npm run start:angular`
- **Start Dev Server with Local Rclone**: `npm run start` (starts rclone rcd on port 5572 and ng serve)
- **Build Applications**:
  - `npm run build:standalone` - Standalone web build
  - `npm run build:embed` - Embedded rclone GUI build
  - `npm run build:native` - Native wrapper build
- **Linting & Formatting**:
  - `npm run lint` (runs ESLint and Prettier with automatic fixes)
  - `npm run lint:eslint`
  - `npm run lint:prettier`
- **Testing**: `npm run test`
- **Explorer end-to-end tests**: `npm run e2e` uses local Chrome and a fresh rclone configuration per test. See `docs/CONTRIBUTING.md` for prerequisites and CI browsers.

---

## 5. Ongoing Modernization & Refactoring Goals

1. **Error Handling Architecture**:
   - Deprecate custom Rust-like `Result<T, E>` (`src/app/shared/result.ts`).
   - Standardize on JavaScript `Error` throwing, `async/await try-catch`, and RxJS `catchError` operator.
2. **Framework & Dependencies Upgrade**:
   - Keep Angular, Angular CLI, Material, and CDK on supported matching major versions.
   - Migrate legacy `@angular/material` components and styles.
   - Adopt modern Angular features: Standalone Components, New Control Flow (`@if`, `@for`), and Signals where appropriate.
3. **Code Quality & Architecture Enhancements**:
   - Improve global error feedback (Notification/Toast system for uncaught UI errors).
   - Strengthen TypeScript types for rclone API request/response contracts.
   - Optimize state management across services.

## 6. Roadmap

- **Explorer visual regression tests**. Once the design stabilizes, add Playwright screenshot comparisons for light and dark themes, list and grid views, and narrow and wide panels. Use consistent test data, fonts and viewport sizes.
- **Signals and zoneless Angular**. Migrate features incrementally. Prefer signal inputs, computed state, immutable updates and OnPush. Verify async UI updates in zoneless tests before removing the global Zone.js provider, polyfill and dependency.
- **Explorer tabs**. Add drag sorting within a panel, moving tabs between panels and splitting a tab into a new side-by-side panel. Keep a stable tab ID and one store per logical tab. Moving or remounting a tab must preserve its location, directory results, pending reads, selection, sort order, view mode and scroll position. Dispose its resources when the tab closes or the workspace is destroyed. Test keyboard alternatives and moves involving the last tab in a panel.
- **File drag and drop**. Support dragging selections to folders and other panels. Reuse the copy and move job flow, make the destination and operation explicit, and refresh affected directories after jobs finish. Handle files dropped from the operating system through the upload flow and its size limits.
