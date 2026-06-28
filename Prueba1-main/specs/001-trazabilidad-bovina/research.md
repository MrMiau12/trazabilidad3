# Research & Technical Decisions: Trazabilidad Bovina

## Phase 0: Outline & Research

**Goal**: Resolve any ambiguities in the Technical Context and establish the foundational technology stack for the project, aligned with the Constitution (Calidad de código, Seguridad, Arquitectura modular) y las preferencias del usuario.

### Decision 1: Stack Tecnológico (Separación Frontend / Backend)
- **Decision**: React para el Frontend y Node.js con Express para el Backend.
- **Rationale**: El usuario ha solicitado explícitamente esta separación. Esta arquitectura permite escalar y desplegar ambos servicios de forma independiente. Express proporcionará la API REST y React consumirá los servicios.
- **Alternatives considered**: Next.js (Fullstack). Descartado en favor de la solicitud explícita del usuario por React puro + Express.

### Decision 2: Base de Datos y ORM
- **Decision**: PostgreSQL (ORM a definir, sugerido Prisma o Sequelize).
- **Rationale**: Requerido por el usuario. PostgreSQL garantiza ACID e integridad referencial perfecta para los requerimientos de trazabilidad.

### Decision 3: Autenticación y Control de Acceso (RBAC)
- **Decision**: JWT (JSON Web Tokens) con Autenticación por roles en Express.
- **Rationale**: Requerido por el usuario. Se creará un middleware en Express que decodifique el token JWT y verifique si el rol del usuario (Súper Admin, Propietario, Técnico, Productor, Estudiante) tiene permisos para el endpoint REST solicitado.

### Decision 4: Despliegue y Versionamiento
- **Decision**: Docker y GitHub.
- **Rationale**: Solicitado por el usuario. Se crearán `Dockerfile`s y `docker-compose.yml` para empaquetar el frontend, backend y la base de datos PostgreSQL, asegurando reproducibilidad en cualquier entorno. GitHub se usará como repositorio central y control de versiones.
