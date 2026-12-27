import { describe, expect, it } from 'vitest'
import { priorityMeta, statusMeta } from './labels'
import type { IncidentStatus, Priority } from '../types'

describe('labels metadata', () => {
  it('covers every priority with label, color and badge', () => {
    for (const priority of ['P1', 'P2', 'P3', 'P4'] as Priority[]) {
      const meta = priorityMeta[priority]
      expect(meta.label).toBeTruthy()
      expect(meta.color).toMatch(/^#[0-9a-f]{6}$/i)
      expect(meta.badgeClass).toBeTruthy()
    }
  })

  it('covers every status with label and badge', () => {
    for (const status of [
      'EN_VERIFICACION',
      'EN_ATENCION',
      'SOLUCIONADA',
      'REQUIERE_NUEVA_VERIFICACION',
      'CERRADA',
      'RECHAZADA',
    ] as IncidentStatus[]) {
      expect(statusMeta[status].label).toBeTruthy()
      expect(statusMeta[status].badgeClass).toBeTruthy()
    }
  })
})
