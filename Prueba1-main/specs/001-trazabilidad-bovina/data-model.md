# Data Model: Trazabilidad Bovina

## Entities & Relationships

### `User`
Representa a un usuario del sistema (Súper Admin, Propietario, Técnico, Productor, Estudiante).
- **Fields**:
  - `id` (UUID, PK)
  - `email` (String, Unique)
  - `name` (String)
  - `role` (Enum: `SUPER_ADMIN`, `OWNER`, `TECHNICIAN`, `FARMER`, `STUDENT`)
  - `farmId` (UUID, FK -> `Farm.id`, opcional para Súper Admins)
- **Relationships**:
  - Pertenece a una `Farm` (1:N).

### `Farm` (Finca)
Representa la ubicación física y establecimiento.
- **Fields**:
  - `id` (UUID, PK)
  - `name` (String)
  - `location` (String)
  - `ownerId` (UUID, FK -> `User.id`)
- **Relationships**:
  - Tiene muchos `User` (1:N).
  - Tiene muchos `Animal` (1:N).

### `Animal`
Representa al bovino.
- **Fields**:
  - `id` (UUID, PK)
  - `identifier` (String, Unique) - Ej. Número de arete oficial.
  - `breed` (String) - Raza.
  - `birthDate` (DateTime)
  - `gender` (Enum: `MALE`, `FEMALE`)
  - `birthWeight` (Float) - Peso al nacer en kg.
  - `purpose` (Enum: `MEAT`, `DAIRY`, `DUAL`)
  - `status` (Enum: `ACTIVE`, `INACTIVE`, `SOLD`, `DECEASED`)
  - `farmId` (UUID, FK -> `Farm.id`)
  - `motherId` (UUID, FK -> `Animal.id`, opcional)
- **Relationships**:
  - Pertenece a una `Farm` (1:N).
  - Tiene una Madre `Animal` (1:1).
  - Tiene muchos `Event` (1:N).

### `Event`
Representa cualquier suceso en la vida del animal.
- **Fields**:
  - `id` (UUID, PK)
  - `animalId` (UUID, FK -> `Animal.id`)
  - `type` (Enum: `WEIGHT`, `VACCINE`, `TREATMENT`, `MOVEMENT`, `REPRODUCTION`, `BIRTH`, `DEATH`)
  - `date` (DateTime)
  - `data` (JSON) - Payload específico dependiendo del tipo (ej. `{ weight: 45.5 }` o `{ vaccineName: "Aftosa", dose: "2ml" }`)
  - `registeredById` (UUID, FK -> `User.id`) - Auditoría.

## Validation Rules (Bloqueantes)
- `Animal.identifier`: Debe ser único globalmente.
- `Event.date`: No puede ser mayor a la fecha actual (fecha futura).
- `Event.date` (Nacimiento): Debe coincidir con `Animal.birthDate`.
- `Event.type = WEIGHT`: Si existe un pesaje anterior, el nuevo peso debe ser advertido o bloqueado si presenta una pérdida/ganancia irreal (ej. pérdida de 50kg en 1 día).
- `Event.type = REPRODUCTION`: Solo válido si `Animal.gender = FEMALE` y la edad (calculada desde `birthDate`) supera la madurez sexual configurada.
