/**
 * Parámetros Productivos para Ganado Bovino Charolais
 * Fuente: PARAMETROS PRDUCTIVOS.xlsx
 *
 * Incluye:
 * 1. Rango de peso al nacimiento (machos y hembras)
 * 2. Peso ajustado al destete (PD205) - entre 160 y 250 días
 * 3. Crecimiento post-destete (P365, P540)
 * 4. Frame Score
 * 5. Circunferencia escrotal ajustada (CE365)
 * 6. Umbrales reproductivos
 * 7. Intervalos de revacunación
 */

export const PRODUCTIVE_PARAMS = {
  // ────────────────────────────────────────────────
  // 1. PESO AL NACIMIENTO (Raza Charolais, kg)
  // ────────────────────────────────────────────────
  birthWeight: {
    males:   { min: 42, max: 46 },   // kg
    females: { min: 38, max: 42 },   // kg
    absoluteMin: 20,                  // kg — mínimo biológico absoluto
    absoluteMax: 70,                  // kg — máximo biológico absoluto
  },

  // ────────────────────────────────────────────────
  // 2. PESO AJUSTADO AL DESTETE (PD205)
  // Tomarse entre los 160 y 250 días de edad
  // Fórmula: PD205 = ((PDr − PN) / EdadDestete) × 205 + PN + FactorAjusteMadre
  // ────────────────────────────────────────────────
  weaning: {
    minAgeDays: 160,
    maxAgeDays: 250,
    // Factores de ajuste por edad de la madre (años)
    motherAgeAdjustment: {
      2: 24, 3: 18, 4: 12, 5: 6, 6: 0, 7: 0, 8: 0, 9: 0, 10: 6, 11: 12, 12: 18,
    } as Record<number, number>,
    targetWeight205: { min: 150, max: 280 }, // kg rango esperado a 205 días
  },

  // ────────────────────────────────────────────────
  // 3. CRECIMIENTO POST-DESTETE
  // P365: tomarse entre 320 y 410 días de edad
  // P540: tomarse entre 495 y 585 días de edad
  // ────────────────────────────────────────────────
  postWeaning: {
    yearWeight: {
      minAgeDays: 320,
      maxAgeDays: 410,
      expected: { min: 220, max: 380 }, // kg
    },
    eighteenMonthWeight: {
      minAgeDays: 495,
      maxAgeDays: 585,
      expected: { min: 380, max: 560 }, // kg
    },
  },

  // ────────────────────────────────────────────────
  // 4. TALLA Y FRAME SCORE
  // Ajuste de altura: Altura ajustada = altura real + (365 - edad) * factor
  // Factor hembra: 0.0635, Factor macho: 0.0635
  // Frame Score: escala 1-9 (1=pequeño, 9=grande)
  // ────────────────────────────────────────────────
  frameScore: {
    heightAdjustmentFactor: { male: 0.0635, female: 0.0635 },
    minAgeForMeasurementDays: 330,
    scale: { min: 1, max: 9 },
    // Grupos: 1-3 chico, 4-6 mediano, 7-9 grande
    groups: {
      small: { min: 1, max: 3 },
      medium: { min: 4, max: 6 },
      large: { min: 7, max: 9 },
    },
  },

  // ────────────────────────────────────────────────
  // 5. CIRCUNFERENCIA ESCROTAL (CE365)
  // CE365 = CE real + [(365 − edad) × 0.0505]
  // Se toma al momento de pesar al año (±45 días)
  // ────────────────────────────────────────────────
  scrotalCircumference: {
    adjustmentFactor: 0.0505,
    minStandard: 32, // cm mínimo en machos adultos para aptitud reproductiva
  },

  // ────────────────────────────────────────────────
  // 6. UMBRALES REPRODUCTIVOS
  // ────────────────────────────────────────────────
  reproduction: {
    females: {
      minAgeMonths: 15,            // Edad mínima para inseminación/monta
      minWeightKg: 250,            // Peso mínimo para primer servicio
    },
    males: {
      minAgeMonths: 12,            // Edad mínima para servicio
      minScrotalCircumferenceCm: 32,
    },
    gestationDays: 285,            // Duración gestación bovina (días)
    minInterparto: 365,            // Intervalo mínimo entre partos (días)
  },

  // ────────────────────────────────────────────────
  // 7. VALIDACIONES BIOLÓGICAS DE PESO (alertas bloqueantes)
  // ────────────────────────────────────────────────
  weightValidation: {
    maxDailyLossPercent: 5,         // % máximo de pérdida diaria de peso
    maxDailyGainKg: 3.5,            // kg máximo de ganancia diaria
    minDailyGainKg: -0.5,           // kg mínimo aceptable (leve pérdida ok)
  },

  // ────────────────────────────────────────────────
  // 8. INTERVALOS DE REVACUNACIÓN (días mínimos entre dosis)
  // ────────────────────────────────────────────────
  vaccineIntervals: {
    'Fiebre Aftosa': 180,
    'Brucelosis': 365,
    'Carbunco': 365,
    'Ántrax': 365,
    'Botulismo': 365,
    'default': 90,                  // Intervalo por defecto para vacunas no especificadas
  } as Record<string, number>,
};

/**
 * Calcula el peso estimado al nacimiento usando la circunferencia del antepié
 * Fórmula: Y = −6288.6 + 1378.8X − 113.0X² + 4.1X³ − 0.056X⁴
 * donde X = circunferencia del antepié derecho (cm)
 */
export function estimateBirthWeightFromHoof(hoofCircumferenceCm: number): number {
  const x = hoofCircumferenceCm;
  return -6288.6 + (1378.8 * x) - (113.0 * x ** 2) + (4.1 * x ** 3) - (0.056 * x ** 4);
}

/**
 * Calcula el Peso al Destete Ajustado a 205 días
 * @param realWeaningWeight  Peso real al destete (kg)
 * @param birthWeight        Peso al nacimiento (kg)
 * @param weaningAgeDays     Edad al destete en días
 * @param motherAgeYears     Edad de la madre en años
 */
export function calculatePD205(
  realWeaningWeight: number,
  birthWeight: number,
  weaningAgeDays: number,
  motherAgeYears: number,
): number {
  const adjustmentFactor =
    PRODUCTIVE_PARAMS.weaning.motherAgeAdjustment[motherAgeYears] ??
    PRODUCTIVE_PARAMS.weaning.motherAgeAdjustment[6] ?? 0; // default 0 si no existe
  return ((realWeaningWeight - birthWeight) / weaningAgeDays) * 205 + birthWeight + adjustmentFactor;
}

/**
 * Calcula el Frame Score para machos
 * Frame Score = −11.548 + 0.192×Altura − 0.0289×Días + 0.00001947×Días² + 0.00001315×Altura×Días
 */
export function calculateFrameScoreMale(heightCm: number, ageDays: number): number {
  return -11.548 + (0.192 * heightCm) - (0.0289 * ageDays) +
    (0.00001947 * ageDays ** 2) + (0.00001315 * heightCm * ageDays);
}

/**
 * Calcula el Frame Score para hembras
 * Frame Score = −11.7086 + 0.1859×Altura − 0.0239×Días + 0.0000146×Días² + 0.00002988×Altura×Días
 */
export function calculateFrameScoreFemale(heightCm: number, ageDays: number): number {
  return -11.7086 + (0.1859 * heightCm) - (0.0239 * ageDays) +
    (0.0000146 * ageDays ** 2) + (0.00002988 * heightCm * ageDays);
}

/**
 * Calcula la Circunferencia Escrotal Ajustada a 365 días
 * CE365 = CE_real + [(365 − edad) × 0.0505]
 */
export function calculateScrotalCircumference365(realCE: number, ageDays: number): number {
  return realCE + ((365 - ageDays) * PRODUCTIVE_PARAMS.scrotalCircumference.adjustmentFactor);
}
