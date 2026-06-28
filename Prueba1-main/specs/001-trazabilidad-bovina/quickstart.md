# Quickstart & Validation Guide

Este documento define las pruebas end-to-end que demostrarán que la "Trazabilidad Bovina" ha sido implementada correctamente y cumple con los requerimientos constitucionales.

## Prerrequisitos
- Node.js 18+ instalado.
- Base de datos PostgreSQL local en ejecución.
- Repositorio clonado y dependencias instaladas (`npm install`).

## Preparación (Setup)
1. Iniciar la base de datos con las tablas necesarias usando Prisma:
   ```bash
   npx prisma migrate dev --name init
   ```
2. Poblar la base de datos con los roles iniciales (Seed):
   ```bash
   npm run seed
   ```
3. Levantar el servidor de desarrollo:
   ```bash
   npm run dev
   ```

## Escenarios de Validación

### Escenario 1: Seguridad y RBAC
1. Inicia sesión como `Estudiante` en http://localhost:3000/login.
2. Navega al inventario de animales y verifica que puedes verlos.
3. Intenta crear un nuevo evento médico de "Vacuna" y verifica que el sistema bloquee la acción, mostrando que no tienes permisos.

### Escenario 2: Validaciones Biológicas (Bloqueantes)
1. Inicia sesión como `Técnico`.
2. Selecciona un animal activo.
3. Intenta agregar un registro de peso (`WEIGHT`) con fecha del "día de mañana".
4. Verifica que el sistema te prohíba guardar (Regla Bloqueante: Fechas futuras no permitidas).

### Escenario 3: Trazabilidad Completa
1. Inicia sesión como `Propietario`.
2. Ve a la vista de "Historial de Trazabilidad" y busca el arete "B001".
3. Verifica que la línea de tiempo se cargue en menos de 3 segundos e incluya todos sus nacimientos, pesos y traslados ordenados cronológicamente.
4. Exporta el certificado haciendo clic en "Exportar PDF" y revisa el archivo generado.
