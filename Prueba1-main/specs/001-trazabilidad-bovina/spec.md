# Feature Specification: Trazabilidad Bovina

**Feature Branch**: `[001-trazabilidad-bovina]`

**Created**: 2026-06-11

**Status**: Draft

**Input**: User description: "Desarrollar una aplicación web para trazabilidad animal en ganado bovino. El sistema debe permitir registrar animales, propietarios, fincas, eventos sanitarios, vacunas, tratamientos, pesajes, reproducción, movimientos entre fincas y reportes. Cada animal debe tener un identificador único y un historial completo consultable."

## Clarifications

### Session 2026-06-11
- Q: Permisos y Roles de Usuario → A: Roles estrictos (Técnicos: Eventos de Salud, Productores: Básicos, Estudiantes: Lectura)
- Q: Datos Obligatorios del Animal → A: Exigir ID, raza, fecha nac., sexo, peso al nacer y propósito (Carne/Leche/Doble).
- Q: Reportes Específicos → A: Reportes estándar y oficiales (Ej: Certificados de Vacunación, Inventario Activo, Curvas de crecimiento) exportables a PDF/Excel.
- Q: Reglas de Validación de Eventos → A: Validaciones bloqueantes estrictas (prohíbe guardar ante inconsistencias cronológicas o biológicas lógicas).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registro de Entidades Base e Identidad Bovina (Priority: P1)

Los productores y administradores pueden registrar propietarios, fincas y animales individuales con un identificador único, para establecer el catálogo fundacional sobre el cual realizar la trazabilidad.

**Why this priority**: Es el pilar fundamental del sistema. Sin el registro de fincas y la identificación unívoca del ganado, es imposible registrar cualquier evento posterior.

**Independent Test**: Puede probarse de forma independiente registrando un propietario, una finca y luego creando un animal asignado a dicha finca con un ID único.

**Acceptance Scenarios**:

1. **Given** un sistema vacío, **When** un usuario registra una finca y un propietario, **Then** las entidades quedan guardadas y disponibles para vincular animales.
2. **Given** una finca existente, **When** el usuario registra un nuevo animal con un identificador único, **Then** el animal se guarda exitosamente asociado a dicha finca.
3. **Given** un animal ya registrado, **When** el usuario intenta registrar otro animal con el mismo identificador único, **Then** el sistema muestra un error de duplicado.

---

### User Story 2 - Historial Médico y Físico (Vacunas, Tratamientos y Pesajes) (Priority: P2)

Los técnicos veterinarios y productores pueden registrar eventos sanitarios y pesajes para cada animal, de modo que puedan monitorear su salud y desarrollo físico.

**Why this priority**: El monitoreo de salud y peso es la funcionalidad más crítica y recurrente en la gestión del ganado.

**Independent Test**: Puede probarse buscando un animal existente y agregando un evento de vacunación y un registro de peso, verificando luego que se listen en su historial.

**Acceptance Scenarios**:

1. **Given** un animal registrado, **When** el técnico ingresa la fecha, tipo de vacuna y dosis, **Then** el evento sanitario se añade al historial médico del animal.
2. **Given** un animal con múltiples pesajes, **When** el usuario consulta su ficha, **Then** el sistema muestra la evolución de su peso en orden cronológico.

---

### User Story 3 - Ciclo Reproductivo y Movimientos (Priority: P3)

Los usuarios pueden registrar eventos de reproducción (inseminación, partos) y movimientos de animales entre distintas fincas para rastrear su ciclo de vida y ubicación actual.

**Why this priority**: Conocer el origen, la descendencia y el paradero actual es vital para la trazabilidad completa, aunque suele requerir la base funcional de las historias anteriores.

**Independent Test**: Puede probarse trasladando un animal de la "Finca A" a la "Finca B" y verificando que el inventario de ambas fincas se actualice.

**Acceptance Scenarios**:

1. **Given** un animal en la Finca A, **When** el usuario registra un movimiento hacia la Finca B, **Then** el animal aparece listado en la Finca B y el evento queda en su historial.
2. **Given** una hembra bovina, **When** el usuario registra un evento de parto, **Then** el sistema permite opcionalmente registrar a la cría asociando a la madre.

---

### User Story 4 - Consulta de Trazabilidad Completa y Reportes (Priority: P4)

Los usuarios pueden generar reportes a nivel de finca o buscar un animal específico por su identificador para ver una línea de tiempo completa de su vida.

**Why this priority**: Consolida la información recolectada en herramientas analíticas y de auditoría de trazabilidad.

**Independent Test**: Puede probarse buscando el ID de un animal y verificando que la línea de tiempo incluya todos sus pesajes, vacunas y traslados históricos.

**Acceptance Scenarios**:

1. **Given** el ID de un animal, **When** el usuario consulta la trazabilidad, **Then** se muestra un historial cronológico completo de todos sus eventos.
2. **Given** un usuario con permisos, **When** solicita el reporte de inventario de una finca, **Then** el sistema retorna la lista completa de animales activos en esa finca.

---

### Edge Cases

- ¿Qué sucede si se registra el movimiento de un animal a una finca que no está en el sistema? (Se asume que la finca destino debe crearse previamente o seleccionarse de las existentes).
- ¿Cómo se maneja la venta de un animal o su fallecimiento? (Se asume que habrá un evento de "Baja/Muerte" o "Venta" que desactiva al animal del inventario activo).
- **Validaciones Biológicas y Cronológicas**: El sistema bloqueará estrictamente cualquier registro que presente inconsistencias lógicas (ej. fecha futura, peso inferior al anterior, parto prematuro). No se permitirá guardar el evento hasta corregirlo.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir registrar, modificar y listar fincas y propietarios.
- **FR-002**: El sistema DEBE permitir el registro de animales bovinos, requiriendo de forma obligatoria un identificador único (ej. número de arete o chip).
- **FR-003**: El sistema DEBE vincular siempre a cada animal activo con una finca actual.
- **FR-004**: El sistema DEBE permitir registrar eventos sanitarios (vacunas y tratamientos médicos) especificando fecha, tipo e información relevante.
- **FR-005**: El sistema DEBE permitir registrar el peso del animal en una fecha determinada.
- **FR-006**: El sistema DEBE permitir el registro de eventos del ciclo reproductivo.
- **FR-007**: El sistema DEBE permitir registrar el movimiento de un animal de una finca de origen a una finca de destino.
- **FR-008**: El sistema DEBE generar reportes estándar y oficiales (Certificados de Vacunación, Inventario Activo, Curvas de crecimiento) que sean exportables a PDF y Excel.
- **FR-009**: El sistema DEBE proporcionar una vista de "Historial de Trazabilidad" que consolide todos los eventos de la vida de un animal específico, ordenados cronológicamente.

### Key Entities

- **Propietario**: Representa al dueño del ganado o de la finca.
- **Finca**: Representa la ubicación física y establecimiento donde residen los animales.
- **Animal**: Representa al bovino. Atributos clave obligatorios: ID único, raza, fecha de nacimiento, sexo, peso al nacer, propósito (Carne/Leche/Doble), estado (activo/inactivo), finca actual. Opcionales: madre.
- **Evento**: Representa cualquier suceso en la vida del animal (Peso, Vacuna, Tratamiento, Movimiento, Reproducción). Todo evento tiene una fecha y el animal asociado.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Los usuarios pueden consultar el historial completo de cualquier animal ingresando su ID único en menos de 3 segundos de respuesta.
- **SC-002**: El 100% de los registros de animales deben poseer un identificador único que evite colisiones o duplicados a nivel de la base de datos.
- **SC-003**: El proceso de registrar un evento rápido en campo (ej. un nuevo pesaje o vacuna) puede ser completado por el usuario en menos de 3 pasos (o 1 minuto).
- **SC-004**: El sistema es capaz de generar reportes de inventario consolidados de fincas con hasta 5,000 animales sin superar los 5 segundos de espera.

## Assumptions

- **Tipos de Identificador**: Se asume que el identificador único es un código alfanumérico global (como un número de arete oficial), proporcionado por el usuario en vez de autogenerado.
- **Roles y Permisos**: Se implementará un Control de Acceso Basado en Roles (RBAC) estricto: Técnicos gestionan eventos de salud (vacunas, tratamientos), Productores gestionan eventos básicos (pesajes, traslados, etc.) y Estudiantes tienen acceso exclusivo de solo lectura.
- **Conectividad**: Se asume que el sistema operará principalmente en un entorno web asumiendo conexión a internet.
- **Fallecimiento/Ventas**: Se asume que la muerte o venta de un animal se maneja como un evento más en el historial que actualiza el estado del animal a inactivo en su finca actual.
