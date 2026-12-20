import { Injectable } from '@nestjs/common'
import type { Priority } from '@prisma/client'
import { PrismaService } from '../../database/prisma.service.js'
import {
  DEFAULT_PRIORITY_CONFIG,
  FALLBACK_PROFILE,
  type PriorityConfig,
} from './priority.config.js'
import type { Prisma } from '@prisma/client'

export interface PriorityInput {
  categoryName: string
  title: string
  description: string
  problemType?: string | null
  perceivedUrgency?: number | null
  latitude: number
  longitude: number
}

export interface PriorityOutcome {
  score: number
  suggestedPriority: Priority
  factors: {
    riskToPeople: number
    communityImpact: number
    severity: number
    locationExposure: number
    reportedUrgency: number
    matchedRules: string[]
    categoryProfile: string
  }
  weights: PriorityConfig['weights']
  specialRuleTriggered: string | null
  emergencyWarning: string | null
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function haversineKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): number {
  const earthRadiusKm = 6371
  const toRad = (degrees: number) => (degrees * Math.PI) / 180
  const dLat = toRad(to.latitude - from.latitude)
  const dLon = toRad(to.longitude - from.longitude)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.latitude)) *
      Math.cos(toRad(to.latitude)) *
      Math.sin(dLon / 2) ** 2
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(a))
}

/**
 * Motor determinístico de priorización (IncidentPriorityService).
 * Preliminar y conservador: nunca decide de forma definitiva; un supervisor
 * valida o modifica el resultado. Cada evaluación es auditable.
 */
@Injectable()
export class IncidentPriorityService {
  constructor(private readonly prisma: PrismaService) {}

  async assess(input: PriorityInput): Promise<PriorityOutcome> {
    return this.calculate(input, await this.loadConfig())
  }

  /**
   * Stores the assessment and the suggested priority on the incident.
   * The validated priority is never touched here.
   */
  async persist(
    tx: Prisma.TransactionClient,
    incidentId: string,
    outcome: PriorityOutcome,
  ): Promise<void> {
    await tx.incidentPriorityAssessment.create({
      data: {
        incidentId,
        score: outcome.score,
        suggestedPriority: outcome.suggestedPriority,
        factors: outcome.factors as unknown as Prisma.InputJsonValue,
        weightsSnapshot: outcome.weights as unknown as Prisma.InputJsonValue,
        specialRuleTriggered: outcome.specialRuleTriggered,
      },
    })
    await tx.incident.update({
      where: { id: incidentId },
      data: {
        priorityScore: outcome.score,
        suggestedPriority: outcome.suggestedPriority,
      },
    })
  }

  async loadConfig(): Promise<PriorityConfig> {
    const rows = await this.prisma.systemSetting.findMany({
      where: {
        key: {
          in: [
            'priority_weights',
            'priority_thresholds',
            'priority_category_profiles',
            'priority_special_rules',
            'priority_urban_center',
          ],
        },
      },
    })
    const settings = new Map(rows.map((row) => [row.key, row.value]))
    const defaults = DEFAULT_PRIORITY_CONFIG
    return {
      weights: {
        ...defaults.weights,
        ...((settings.get('priority_weights') as object) ?? {}),
      },
      thresholds: {
        ...defaults.thresholds,
        ...((settings.get('priority_thresholds') as object) ?? {}),
      },
      categoryProfiles: {
        ...defaults.categoryProfiles,
        ...((settings.get('priority_category_profiles') as object) ?? {}),
      },
      specialRules:
        (settings.get(
          'priority_special_rules',
        ) as unknown as PriorityConfig['specialRules']) ?? defaults.specialRules,
      urbanCenter: {
        ...defaults.urbanCenter,
        ...((settings.get('priority_urban_center') as object) ?? {}),
      },
    }
  }

  /** Pure calculation: same input + config always yields the same result. */
  calculate(input: PriorityInput, config: PriorityConfig): PriorityOutcome {
    const profile =
      config.categoryProfiles[input.categoryName] ?? FALLBACK_PROFILE

    const urgency = clamp(input.perceivedUrgency ?? 3, 1, 5)
    const reportedUrgency = Math.round(((urgency - 1) / 4) * 100)

    const distanceKm = haversineKm(config.urbanCenter, input)
    const locationExposure =
      distanceKm <= config.urbanCenter.radiusKm
        ? 85
        : distanceKm <= config.urbanCenter.radiusKm * 2
          ? 55
          : 30

    const haystack = normalizeText(
      `${input.title} ${input.description} ${input.problemType ?? ''}`,
    )
    const matchedRules = config.specialRules.filter((rule) =>
      rule.keywords.some((keyword) => haystack.includes(normalizeText(keyword))),
    )

    let riskToPeople = profile.riskToPeople
    let severity = profile.severity
    if (matchedRules.length > 0) {
      // Conservador: una regla especial eleva el riesgo percibido.
      riskToPeople = Math.max(riskToPeople, 90)
      severity = Math.max(severity, 80)
    }

    const factors = {
      riskToPeople,
      communityImpact: profile.communityImpact,
      severity,
      locationExposure,
      reportedUrgency,
      matchedRules: matchedRules.map((rule) => rule.label),
      categoryProfile: input.categoryName,
    }

    const { weights, thresholds } = config
    const score = clamp(
      Math.round(
        riskToPeople * weights.riskToPeople +
          factors.communityImpact * weights.communityImpact +
          severity * weights.severity +
          locationExposure * weights.locationExposure +
          reportedUrgency * weights.reportedUrgency,
      ),
      0,
      100,
    )

    let suggestedPriority: Priority =
      score >= thresholds.P1
        ? 'P1'
        : score >= thresholds.P2
          ? 'P2'
          : score >= thresholds.P3
            ? 'P3'
            : 'P4'

    if (matchedRules.length > 0 && suggestedPriority !== 'P1') {
      suggestedPriority = 'P1'
    }

    return {
      score,
      suggestedPriority,
      factors,
      weights,
      specialRuleTriggered: matchedRules[0]?.label ?? null,
      emergencyWarning: matchedRules[0]?.warning ?? null,
    }
  }
}
