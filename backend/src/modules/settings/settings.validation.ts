import { BadRequestException } from '@nestjs/common'

/** Coherence checks for the settings that drive the priority engine. */
export function validateSettingValue(key: string, value: unknown): void {
  const record = (value ?? {}) as Record<string, unknown>
  if (key === 'priority_weights') {
    const fields = [
      'riskToPeople',
      'communityImpact',
      'severity',
      'locationExposure',
      'reportedUrgency',
    ]
    let sum = 0
    for (const field of fields) {
      const weight = Number(record[field])
      if (!Number.isFinite(weight) || weight < 0 || weight > 1) {
        throw new BadRequestException(
          `La ponderación '${field}' debe ser un número entre 0 y 1`,
        )
      }
      sum += weight
    }
    if (Math.abs(sum - 1) > 0.001) {
      throw new BadRequestException(
        'Las ponderaciones del motor deben sumar 1 (100%)',
      )
    }
  }
  if (key === 'priority_thresholds') {
    const p1 = Number(record.P1)
    const p2 = Number(record.P2)
    const p3 = Number(record.P3)
    if (
      ![p1, p2, p3].every(
        (threshold) =>
          Number.isFinite(threshold) && threshold >= 0 && threshold <= 100,
      ) ||
      !(p1 > p2 && p2 > p3)
    ) {
      throw new BadRequestException(
        'Los umbrales deben estar entre 0 y 100 y cumplir P1 > P2 > P3',
      )
    }
  }
  if (key === 'anonymous_reports_allowed') {
    if (typeof record.allowed !== 'boolean') {
      throw new BadRequestException("'allowed' debe ser verdadero o falso")
    }
  }
  if (key === 'priority_urban_center') {
    for (const field of ['latitude', 'longitude', 'radiusKm']) {
      if (!Number.isFinite(Number(record[field]))) {
        throw new BadRequestException(`'${field}' debe ser numérico`)
      }
    }
  }
  if (key === 'priority_category_profiles') {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new BadRequestException('Los perfiles deben ser un objeto por categoría')
    }
    for (const [name, profile] of Object.entries(record)) {
      const fields = (profile ?? {}) as Record<string, unknown>
      for (const field of ['riskToPeople', 'communityImpact', 'severity']) {
        const score = Number(fields[field])
        if (!Number.isFinite(score) || score < 0 || score > 100) {
          throw new BadRequestException(
            `El perfil '${name}' debe tener '${field}' entre 0 y 100`,
          )
        }
      }
    }
  }
  if (key === 'priority_special_rules') {
    if (!Array.isArray(value) || value.length === 0) {
      throw new BadRequestException('Debe incluir al menos una regla especial')
    }
    for (const rule of value as Array<Record<string, unknown>>) {
      if (typeof rule.id !== 'string' || !rule.id.trim()) {
        throw new BadRequestException('Cada regla necesita un identificador')
      }
      if (typeof rule.label !== 'string' || !rule.label.trim()) {
        throw new BadRequestException(
          `La regla '${rule.id}' necesita una etiqueta`,
        )
      }
      if (!Array.isArray(rule.keywords) || rule.keywords.length === 0) {
        throw new BadRequestException(
          `La regla '${rule.id}' necesita al menos una palabra clave`,
        )
      }
      if (typeof rule.warning !== 'string' || !rule.warning.trim()) {
        throw new BadRequestException(
          `La regla '${rule.id}' necesita una advertencia`,
        )
      }
    }
  }
}
