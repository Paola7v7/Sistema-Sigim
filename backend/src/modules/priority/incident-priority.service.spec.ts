import { describe, expect, it } from 'vitest'
import { IncidentPriorityService } from './incident-priority.service.js'
import { DEFAULT_PRIORITY_CONFIG } from './priority.config.js'
import type { PrismaService } from '../../database/prisma.service.js'

const service = new IncidentPriorityService({} as PrismaService)
const config = DEFAULT_PRIORITY_CONFIG

const baseInput = {
  categoryName: 'Otros',
  title: 'Incidencia general',
  description: 'Descripción general de un problema menor en la ciudad.',
  latitude: -0.4625,
  longitude: -76.987,
  perceivedUrgency: 1,
}

describe('IncidentPriorityService.calculate', () => {
  it('clasifica como P4 un problema menor y alejado del casco urbano', () => {
    const outcome = service.calculate(
      {
        ...baseInput,
        categoryName: 'Otros',
        latitude: -0.68,
        longitude: -76.987,
      },
      config,
    )
    expect(outcome.suggestedPriority).toBe('P4')
    expect(outcome.score).toBeLessThan(25)
  })

  it('sube la prioridad con urgencia alta en una categoría de riesgo', () => {
    const outcome = service.calculate(
      {
        ...baseInput,
        categoryName: 'Infraestructura',
        perceivedUrgency: 5,
      },
      config,
    )
    expect(['P1', 'P2']).toContain(outcome.suggestedPriority)
    expect(outcome.score).toBeGreaterThanOrEqual(50)
  })

  it('el puntaje siempre queda entre 0 y 100 y usa las 5 ponderaciones', () => {
    const outcome = service.calculate(
      { ...baseInput, perceivedUrgency: 5 },
      config,
    )
    expect(outcome.score).toBeGreaterThanOrEqual(0)
    expect(outcome.score).toBeLessThanOrEqual(100)
    expect(Object.keys(outcome.weights)).toHaveLength(5)
    expect(
      Object.values(outcome.weights).reduce((sum, weight) => sum + weight, 0),
    ).toBeCloseTo(1)
  })

  it('una regla especial fuerza P1 y devuelve advertencia de emergencia', () => {
    const outcome = service.calculate(
      {
        ...baseInput,
        categoryName: 'Aseo y residuos',
        title: 'Cable eléctrico caído en la vereda',
        description: 'Hay un cable suelto con chispas junto a una escuela.',
      },
      config,
    )
    expect(outcome.specialRuleTriggered).toBe('Cables eléctricos caídos')
    expect(outcome.suggestedPriority).toBe('P1')
    expect(outcome.emergencyWarning).toContain('911')
  })

  it('normaliza acentos y mayúsculas al detectar reglas especiales', () => {
    const outcome = service.calculate(
      {
        ...baseInput,
        title: 'INUNDACION en viviendas del sector',
        description: 'El agua está entrando a las casas.',
      },
      config,
    )
    expect(outcome.specialRuleTriggered).toBe(
      'Inundación que amenaza viviendas',
    )
  })

  it('una categoría desconocida usa el perfil por defecto sin fallar', () => {
    const outcome = service.calculate(
      { ...baseInput, categoryName: 'Categoría inventada' },
      config,
    )
    expect(outcome.factors.categoryProfile).toBe('Categoría inventada')
    expect(outcome.score).toBeGreaterThanOrEqual(0)
  })
})
