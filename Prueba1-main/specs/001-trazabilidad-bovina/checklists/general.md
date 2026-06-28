# Checklist: General Requirements Quality

**Purpose**: Test the clarity, completeness, and measurability of the Trazabilidad Bovina requirements.
**Created**: 2026-06-11
**Feature**: [spec.md](../spec.md)

## Requirement Completeness
- [ ] CHK001 - Are the specific fields and formats for the official reports (Certificados, Inventario, Curvas) explicitly enumerated? [Completeness, Spec §FR-008]
- [ ] CHK002 - Is the list of "inconsistencias biológicas lógicas" fully documented for all event types (e.g., maximum weight gain per day)? [Completeness, Spec §Edge Cases]

## Requirement Clarity
- [ ] CHK003 - Is "peso al nacer" defined clearly in terms of acceptable units and precision (e.g., kg with 1 decimal)? [Clarity, Spec §Key Entities]
- [ ] CHK004 - Is the "acceso exclusivo de solo lectura" clearly scoped in terms of whether Estudiantes can view sensitive farm metrics? [Clarity, Spec §Assumptions]

## Requirement Consistency
- [ ] CHK005 - Do the strict RBAC permissions align perfectly with the Acceptance Scenarios in User Story 2, where only a Técnico inputs vaccines? [Consistency, Spec §User Story 2]
- [ ] CHK006 - Is the blocking behavior for anomalies consistent with the requirement for "registro ágil de eventos en campo" (SC-003) for Productores without connectivity? [Conflict, Spec §Constitution & Edge Cases]

## Scenario Coverage & Edge Cases
- [ ] CHK007 - Are fallback or resolution requirements defined if the system incorrectly blocks a valid but rare biological event? [Edge Case, Gap]
- [ ] CHK008 - Does the spec define the requirements for what happens if a "Finca Destino" rejects an animal transfer? [Coverage, Gap]
- [ ] CHK009 - Are there specific requirements for correcting a mistakenly entered "Baja/Muerte" event? [Recovery Scenario, Gap]

## Acceptance Criteria Quality
- [ ] CHK010 - Can the response time requirement of "< 3 segundos" and "hasta 5,000 animales en < 5 segundos" be objectively tested with automated load generation? [Measurability, Spec §SC-001/SC-004]
