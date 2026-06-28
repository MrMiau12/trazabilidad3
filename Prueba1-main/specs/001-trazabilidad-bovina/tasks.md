---
description: "Task list for feature implementation"
---

# Tasks: Trazabilidad Bovina

**Input**: Design documents from `/specs/001-trazabilidad-bovina/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md

## Phase 1: Setup (Shared Infrastructure)
**Purpose**: Project initialization and basic structure

- [ ] T001 Initialize backend Node.js/Express project with TypeScript in `backend/package.json`
- [ ] T002 Initialize frontend React project (e.g. Vite + React + TS) in `frontend/package.json`
- [ ] T003 [P] Setup base `docker-compose.yml` for PostgreSQL, Backend and Frontend
- [ ] T004 [P] Configure ESLint and Prettier for backend in `backend/.eslintrc.js`
- [ ] T005 [P] Configure ESLint and Prettier for frontend in `frontend/.eslintrc.js`

## Phase 2: Foundational (Blocking Prerequisites)
**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

- [ ] T006 Initialize Prisma ORM in `backend/prisma/schema.prisma`
- [ ] T007 Setup Express server, routing structure and error handling in `backend/src/app.ts`
- [ ] T008 [P] Implement JWT Authentication middleware in `backend/src/middlewares/auth.middleware.ts`
- [ ] T009 [P] Create React Context for Auth and API client (Axios) in `frontend/src/contexts/AuthContext.tsx`
- [ ] T010 Setup base UI Layout components (Navbar, Sidebar) in `frontend/src/components/Layout/`
- [ ] T011 Create base Data Models (User, Farm) in `backend/prisma/schema.prisma`

## Phase 3: User Story 1 - Registro de Entidades Base e Identidad Bovina (Priority: P1) 🎯 MVP
**Goal**: Los productores y administradores pueden registrar propietarios, fincas y animales individuales con un identificador único.
**Independent Test**: Puede probarse creando una finca, un usuario propietario y registrando un animal B001 de forma exitosa.

- [ ] T012 [P] [US1] Define `Animal` entity in `backend/prisma/schema.prisma`
- [ ] T013 [P] [US1] Create Animal Service (logic and validations) in `backend/src/services/animal.service.ts`
- [ ] T014 [US1] Create REST Endpoints for Animals (GET, POST) in `backend/src/routes/animal.routes.ts`
- [ ] T015 [P] [US1] Build Farm Registration UI in `frontend/src/pages/FarmSetup.tsx`
- [ ] T016 [US1] Build Animal Registry Form UI in `frontend/src/pages/AnimalRegister.tsx`
- [ ] T017 [US1] Integrate Frontend Animal Form with Backend API in `frontend/src/services/animal.api.ts`

## Phase 4: User Story 2 - Historial Médico y Físico (Priority: P2)
**Goal**: Los técnicos veterinarios y productores pueden registrar eventos sanitarios y pesajes para cada animal.
**Independent Test**: Buscar un animal existente y agregarle una vacunación y un pesaje, verificando validaciones biológicas.

- [ ] T018 [P] [US2] Define `Event` entity (WEIGHT, VACCINE, TREATMENT) in `backend/prisma/schema.prisma`
- [ ] T019 [P] [US2] Create Event Service with strict biological/chronological validations in `backend/src/services/event.service.ts`
- [ ] T020 [US2] Create REST Endpoints for Events in `backend/src/routes/event.routes.ts`
- [ ] T021 [P] [US2] Build Medical/Weight Event Form UI in `frontend/src/components/forms/EventForm.tsx`
- [ ] T022 [US2] Integrate Event Form with API in `frontend/src/services/event.api.ts`

## Phase 5: User Story 3 - Ciclo Reproductivo y Movimientos (Priority: P3)
**Goal**: Registrar eventos de reproducción (partos) y traslados de animales entre fincas.
**Independent Test**: Trasladar animal de Finca A a Finca B y verificar actualización de inventario. Registrar cría con madre asignada.

- [ ] T023 [P] [US3] Extend Event Service to handle MOVEMENT and REPRODUCTION logic in `backend/src/services/event.service.ts`
- [ ] T024 [P] [US3] Update Animal Service to support `farmId` changes and `motherId` linking in `backend/src/services/animal.service.ts`
- [ ] T025 [US3] Build Movement/Reproduction UI modals in `frontend/src/components/forms/MovementForm.tsx`
- [ ] T026 [US3] Integrate Movement API calls in `frontend/src/services/event.api.ts`

## Phase 6: User Story 4 - Consulta de Trazabilidad Completa y Reportes (Priority: P4)
**Goal**: Generar reportes a nivel de finca o buscar el historial completo de un animal.
**Independent Test**: Consultar ID B001 y ver línea de tiempo cronológica. Exportar reporte PDF de inventario activo.

- [ ] T027 [P] [US4] Create Timeline Service to aggregate animal history chronologically in `backend/src/services/timeline.service.ts`
- [ ] T028 [P] [US4] Implement PDF Export Endpoint (using pdfkit/jspdf) in `backend/src/routes/report.routes.ts`
- [ ] T029 [US4] Build Animal Timeline UI view in `frontend/src/pages/AnimalDetails.tsx`
- [ ] T030 [US4] Build Farm Dashboard with Export Buttons in `frontend/src/pages/Dashboard.tsx`

## Phase 7: Polish & Cross-Cutting Concerns
**Purpose**: Improvements that affect multiple user stories

- [ ] T031 [P] Dockerize frontend for production build in `frontend/Dockerfile`
- [ ] T032 [P] Dockerize backend for production build in `backend/Dockerfile`
- [ ] T033 Code cleanup and refactoring across frontend components
- [ ] T034 Verify all Edge Cases (biological logic locks) manually through UI
- [ ] T035 Complete Quickstart validation scenarios

---

## Dependencies & Execution Order

### Phase Dependencies
- **Setup (Phase 1)**: No dependencies
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-6)**: Sequential execution recommended (P1 → P2 → P3 → P4), but US2 and US3 could theoretically be parallelized once US1 is done.
- **Polish (Phase 7)**: Depends on all user stories being complete.

### Parallel Opportunities
- Backend and Frontend setups (T001, T002) can run in parallel.
- Prisma schema definition (Backend) and UI Form building (Frontend) can run in parallel for any given User Story.
- Dockerization of frontend and backend can happen simultaneously.

## Implementation Strategy

### MVP First (User Story 1 Only)
1. Complete Phase 1 & 2.
2. Complete Phase 3 (US1).
3. **VALIDATE**: Ensure Farm creation and Animal registry works. This proves DB and Auth are working.

### Incremental Delivery
- Add Event Registry (US2) to allow adding data to the MVP.
- Add Movements (US3) to support multi-farm lifecycles.
- Add Reporting (US4) to close the traceability loop.
