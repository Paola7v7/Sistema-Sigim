export interface PriorityWeights {
  riskToPeople: number
  communityImpact: number
  severity: number
  locationExposure: number
  reportedUrgency: number
}

export interface CategoryProfile {
  riskToPeople: number
  communityImpact: number
  severity: number
}

export interface SpecialRule {
  id: string
  label: string
  keywords: string[]
  warning: string
}

export interface PriorityThresholds {
  P1: number
  P2: number
  P3: number
}

export interface PriorityConfig {
  weights: PriorityWeights
  thresholds: PriorityThresholds
  categoryProfiles: Record<string, CategoryProfile>
  specialRules: SpecialRule[]
  urbanCenter: { latitude: number; longitude: number; radiusKm: number }
}

const FALLBACK_PROFILE: CategoryProfile = {
  riskToPeople: 25,
  communityImpact: 30,
  severity: 25,
}

export const DEFAULT_PRIORITY_CONFIG: PriorityConfig = {
  weights: {
    riskToPeople: 0.35,
    communityImpact: 0.25,
    severity: 0.2,
    locationExposure: 0.1,
    reportedUrgency: 0.1,
  },
  thresholds: { P1: 75, P2: 50, P3: 25 },
  categoryProfiles: {
    'Alumbrado público': { riskToPeople: 55, communityImpact: 60, severity: 45 },
    'Vías y calzadas': { riskToPeople: 50, communityImpact: 65, severity: 50 },
    'Aseo y residuos': { riskToPeople: 30, communityImpact: 45, severity: 30 },
    'Parques y áreas verdes': { riskToPeople: 35, communityImpact: 40, severity: 35 },
    'Agua potable': { riskToPeople: 55, communityImpact: 70, severity: 55 },
    Alcantarillado: { riskToPeople: 65, communityImpact: 65, severity: 60 },
    'Señalización vial': { riskToPeople: 55, communityImpact: 55, severity: 45 },
    Infraestructura: { riskToPeople: 70, communityImpact: 60, severity: 65 },
    'Espacios públicos': { riskToPeople: 30, communityImpact: 40, severity: 30 },
    Otros: FALLBACK_PROFILE,
  },
  specialRules: [
    {
      id: 'cables-caidos',
      label: 'Cables eléctricos caídos',
      keywords: ['cable', 'eléctric', 'electric', 'poste caído', 'chispa'],
      warning:
        'Podría existir riesgo eléctrico. Aléjese del lugar y contacte a los servicios de emergencia (911).',
    },
    {
      id: 'colapso-estructural',
      label: 'Riesgo de colapso estructural',
      keywords: ['colapso', 'derrumbe', 'estructural', 'grieta', 'hundimiento'],
      warning:
        'Podría existir riesgo de colapso. Evite la zona y contacte a los servicios de emergencia (911) si hay personas en peligro.',
    },
    {
      id: 'inundacion',
      label: 'Inundación que amenaza viviendas',
      keywords: ['inundación', 'inundacion', 'desbord', 'anegad'],
      warning:
        'Si hay riesgo para las personas o viviendas, contacte a los servicios de emergencia (911).',
    },
    {
      id: 'alcantarilla-abierta',
      label: 'Alcantarilla abierta en zona transitada',
      keywords: ['alcantarilla abierta', 'tapa de alcantarilla', 'sumidero sin tapa'],
      warning:
        'Riesgo de caída. Manténgase alejado del hueco y, si alguien está en peligro, llame al 911.',
    },
  ],
  urbanCenter: { latitude: -0.4625, longitude: -76.987, radiusKm: 3 },
}

export { FALLBACK_PROFILE }
