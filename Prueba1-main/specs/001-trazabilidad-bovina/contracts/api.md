# API Contracts

La aplicación web utilizará las Next.js API Routes (`/api/*`) que actuarán como backend. El formato de intercambio será JSON.

## Autenticación
Todas las llamadas a `/api/v1/*` (excepto login) requerirán una sesión válida proporcionada por NextAuth.js. El token de sesión incluye el `role` y `farmId` del usuario para aplicar autorización.

## Endpoints Principales

### `GET /api/v1/animals`
- **Descripción**: Obtiene el inventario de animales de la finca del usuario autenticado.
- **Roles permitidos**: Súper Admin, Propietario, Técnico, Productor, Estudiante.
- **Respuesta Exitosa (200)**:
  ```json
  [
    {
      "id": "uuid",
      "identifier": "B001",
      "breed": "Angus",
      "status": "ACTIVE",
      "ageMonths": 24
    }
  ]
  ```

### `POST /api/v1/animals`
- **Descripción**: Registra un nuevo animal.
- **Roles permitidos**: Súper Admin, Propietario, Técnico, Productor. (Estudiantes denegados con 403).
- **Cuerpo**:
  ```json
  {
    "identifier": "B002",
    "breed": "Holstein",
    "birthDate": "2024-01-01T00:00:00Z",
    "gender": "FEMALE",
    "birthWeight": 35.5,
    "purpose": "DAIRY"
  }
  ```

### `GET /api/v1/animals/:id/events`
- **Descripción**: Obtiene el historial completo y cronológico de un animal.

### `POST /api/v1/animals/:id/events`
- **Descripción**: Agrega un nuevo evento a un animal.
- **Validación Bloqueante (400 Bad Request)**:
  Si el payload viola la lógica biológica o cronológica (ej. Fecha futura), retorna 400 con un mensaje de error claro.
- **Roles permitidos**: 
  - `type: "TREATMENT" | "VACCINE"` -> Solo Técnicos, Propietarios, Súper Admin.
  - `type: "WEIGHT" | "MOVEMENT"` -> Técnicos, Propietarios, Productores.
