import { PrismaClient, type Priority, type Prisma } from '@prisma/client'

const prisma = new PrismaClient()

const REPORT_COUNT = 150
const SEED_KEY = 'seed_real_reports_v1'

/** Deterministic pseudo-random so the batch is reproducible. */
function createRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

function pick<T>(random: () => number, items: readonly T[]): T {
  return items[Math.floor(random() * items.length)]
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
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

type CategoryProfile = { riskToPeople: number; communityImpact: number; severity: number }

const DEFAULT_WEIGHTS = {
  riskToPeople: 0.35,
  communityImpact: 0.25,
  severity: 0.2,
  locationExposure: 0.1,
  reportedUrgency: 0.1,
}
const DEFAULT_THRESHOLDS = { P1: 75, P2: 50, P3: 25 }
const URBAN_CENTER = { latitude: -0.4625, longitude: -76.987, radiusKm: 3 }
const FALLBACK_PROFILE: CategoryProfile = { riskToPeople: 25, communityImpact: 30, severity: 25 }

const CATEGORY_PROFILES: Record<string, CategoryProfile> = {
  'Alumbrado público': { riskToPeople: 55, communityImpact: 60, severity: 45 },
  'Vías y calzadas': { riskToPeople: 50, communityImpact: 65, severity: 50 },
  'Aseo y residuos': { riskToPeople: 30, communityImpact: 45, severity: 30 },
  'Parques y áreas verdes': { riskToPeople: 35, communityImpact: 40, severity: 35 },
  'Agua potable': { riskToPeople: 55, communityImpact: 70, severity: 55 },
  Alcantarillado: { riskToPeople: 65, communityImpact: 65, severity: 60 },
  'Señalización vial': { riskToPeople: 55, communityImpact: 55, severity: 45 },
  Infraestructura: { riskToPeople: 70, communityImpact: 60, severity: 65 },
  'Espacios públicos': { riskToPeople: 30, communityImpact: 40, severity: 30 },
  Otros: { riskToPeople: 25, communityImpact: 30, severity: 25 },
}

const SPECIAL_RULES = [
  {
    label: 'Cables eléctricos caídos',
    keywords: ['cable', 'electri', 'poste caido', 'chispa'],
    warning:
      'Podría existir riesgo eléctrico. Aléjese del lugar y contacte a los servicios de emergencia (911).',
  },
  {
    label: 'Riesgo de colapso estructural',
    keywords: ['colapso', 'derrumbe', 'estructural', 'grieta', 'hundimiento'],
    warning:
      'Podría existir riesgo de colapso. Evite la zona y contacte a los servicios de emergencia (911) si hay personas en peligro.',
  },
  {
    label: 'Inundación que amenaza viviendas',
    keywords: ['inundacion', 'desbord', 'anegad'],
    warning:
      'Si hay riesgo para las personas o viviendas, contacte a los servicios de emergencia (911).',
  },
  {
    label: 'Alcantarilla abierta en zona transitada',
    keywords: ['alcantarilla abierta', 'tapa de alcantarilla', 'sumidero sin tapa'],
    warning:
      'Riesgo de caída. Manténgase alejado del hueco y, si alguien está en peligro, llame al 911.',
  },
] as const

function computePriority(input: {
  categoryName: string
  title: string
  description: string
  problemType?: string | null
  perceivedUrgency: number
  latitude: number
  longitude: number
}) {
  const profile = CATEGORY_PROFILES[input.categoryName] ?? FALLBACK_PROFILE
  const urgency = clamp(input.perceivedUrgency, 1, 5)
  const reportedUrgency = Math.round(((urgency - 1) / 4) * 100)
  const distanceKm = haversineKm(URBAN_CENTER, input)
  const locationExposure =
    distanceKm <= URBAN_CENTER.radiusKm ? 85 : distanceKm <= URBAN_CENTER.radiusKm * 2 ? 55 : 30
  const haystack = normalizeText(`${input.title} ${input.description} ${input.problemType ?? ''}`)
  const matchedRules = SPECIAL_RULES.filter((rule) =>
    rule.keywords.some((keyword) => haystack.includes(normalizeText(keyword))),
  )

  let riskToPeople = profile.riskToPeople
  let severity = profile.severity
  if (matchedRules.length > 0) {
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

  const score = clamp(
    Math.round(
      riskToPeople * DEFAULT_WEIGHTS.riskToPeople +
        factors.communityImpact * DEFAULT_WEIGHTS.communityImpact +
        severity * DEFAULT_WEIGHTS.severity +
        locationExposure * DEFAULT_WEIGHTS.locationExposure +
        reportedUrgency * DEFAULT_WEIGHTS.reportedUrgency,
    ),
    0,
    100,
  )

  let suggestedPriority: Priority =
    score >= DEFAULT_THRESHOLDS.P1
      ? 'P1'
      : score >= DEFAULT_THRESHOLDS.P2
        ? 'P2'
        : score >= DEFAULT_THRESHOLDS.P3
          ? 'P3'
          : 'P4'
  if (matchedRules.length > 0 && suggestedPriority !== 'P1') suggestedPriority = 'P1'

  return {
    score,
    suggestedPriority,
    factors,
    weights: DEFAULT_WEIGHTS,
    specialRuleTriggered: matchedRules[0]?.label ?? null,
    emergencyWarning: matchedRules[0]?.warning ?? null,
  }
}

const TRACKING_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function trackingCode(random: () => number): string {
  let code = 'SIGIM-'
  for (let index = 0; index < 8; index += 1) {
    code += TRACKING_ALPHABET[Math.floor(random() * TRACKING_ALPHABET.length)]
  }
  return code
}

type ReportTemplate = {
  categoryName: string
  title: string
  description: string
  problemType: string
  urgency: number
}

const REPORT_TEMPLATES: ReportTemplate[] = [
  { categoryName: 'Alumbrado público', title: 'Luminaria apagada frente a la cancha barrial', description: 'La luminaria del poste principal frente a la cancha está apagada desde hace una semana. El sector queda oscuro en la noche y los vecinos reportan inseguridad al transitar.', problemType: 'Luminaria apagada', urgency: 4 },
  { categoryName: 'Alumbrado público', title: 'Poste de luz con cable suelto', description: 'En la esquina del barrio se observa un cable suelto en el poste de alumbrado. Los moradores temen riesgo eléctrico, especialmente en horas de lluvia.', problemType: 'Cableado en mal estado', urgency: 5 },
  { categoryName: 'Alumbrado público', title: 'Sector sin iluminación nocturna', description: 'Tres postes consecutivos no encienden en la calle principal del barrio. La falta de luz afecta la movilidad de adultos mayores y estudiantes.', problemType: 'Sector sin iluminación', urgency: 4 },
  { categoryName: 'Vías y calzadas', title: 'Bache profundo en vía principal', description: 'Existe un bache de gran tamaño en la vía de ingreso al barrio que dificulta el paso de vehículos y motocicletas. Ya se han registrado daños en llantas.', problemType: 'Bache en calzada', urgency: 4 },
  { categoryName: 'Vías y calzadas', title: 'Hundimiento en la calzada', description: 'La calzada presenta un hundimiento progresivo cerca de la esquina. Con las lluvias el daño se agranda y representa peligro para quienes circulan.', problemType: 'Hundimiento de vía', urgency: 5 },
  { categoryName: 'Vías y calzadas', title: 'Vía con grietas y pérdida de asfalto', description: 'La calle lateral del barrio tiene grietas largas y pérdida de capa asfáltica. Se solicita mantenimiento para evitar accidentes.', problemType: 'Deterioro de asfalto', urgency: 3 },
  { categoryName: 'Aseo y residuos', title: 'Acumulación de basura en esquina', description: 'Se ha acumulado basura en la esquina por falta de recolección oportuna. Hay malos olores y presencia de animales.', problemType: 'Acumulación de basura', urgency: 3 },
  { categoryName: 'Aseo y residuos', title: 'Punto crítico de desechos', description: 'Vecinos arrojan desechos en un terreno baldío del barrio. El punto se ha convertido en foco de contaminación y requiere limpieza y control.', problemType: 'Punto crítico de basura', urgency: 4 },
  { categoryName: 'Aseo y residuos', title: 'Contenedor desbordado', description: 'El contenedor comunal está desbordado y los residuos caen a la calle. Se requiere recolección urgente y limpieza del área.', problemType: 'Contenedor desbordado', urgency: 3 },
  { categoryName: 'Agua potable', title: 'Fuga de agua en tubería principal', description: 'Se observa fuga constante de agua potable en la tubería frente a una vivienda. El agua corre por la calle y se desperdicia el recurso.', problemType: 'Fuga de agua', urgency: 4 },
  { categoryName: 'Agua potable', title: 'Baja presión de agua en el sector', description: 'Los hogares del sector reportan baja presión de agua desde hace varios días, especialmente en horas de la mañana.', problemType: 'Baja presión', urgency: 3 },
  { categoryName: 'Agua potable', title: 'Tubería rota genera charco', description: 'Una tubería rota genera un charco permanente en la vía peatonal. El agua estancada dificulta el paso y puede afectar la calzada.', problemType: 'Tubería rota', urgency: 4 },
  { categoryName: 'Alcantarillado', title: 'Alcantarilla tapada provoca rebose', description: 'La alcantarilla de la calle principal está tapada y al llover se rebosa el agua servida. Los vecinos piden limpieza inmediata.', problemType: 'Alcantarilla tapada', urgency: 5 },
  { categoryName: 'Alcantarillado', title: 'Tapa de alcantarilla dañada', description: 'La tapa de alcantarilla está quebrada y representa riesgo para peatones y vehículos que circulan por el sector.', problemType: 'Tapa de alcantarilla dañada', urgency: 4 },
  { categoryName: 'Alcantarillado', title: 'Sumidero sin tapa en zona transitada', description: 'El sumidero frente al parque barrial se encuentra sin tapa. Es un peligro para niños y personas que transitan por la noche.', problemType: 'Sumidero sin tapa', urgency: 5 },
  { categoryName: 'Señalización vial', title: 'Señal de pare caída', description: 'La señal de pare de la intersección está caída y no se ve. Los conductores no respetan la preferencia y existe riesgo de choque.', problemType: 'Señal caída', urgency: 4 },
  { categoryName: 'Señalización vial', title: 'Semáforo intermitente', description: 'El semáforo del cruce permanece en amarillo intermitente y genera confusión en conductores y peatones.', problemType: 'Semáforo dañado', urgency: 4 },
  { categoryName: 'Señalización vial', title: 'Paso peatonal borrado', description: 'Las líneas del paso peatonal están completamente desgastadas. Se solicita repintado para proteger a estudiantes y adultos mayores.', problemType: 'Demarcación deteriorada', urgency: 3 },
  { categoryName: 'Parques y áreas verdes', title: 'Árbol caído en área verde', description: 'Un árbol cayó dentro del área verde comunal tras la última lluvia. Obstruye el paso y requiere retiro seguro.', problemType: 'Árbol caído', urgency: 4 },
  { categoryName: 'Parques y áreas verdes', title: 'Juegos infantiles deteriorados', description: 'Los juegos infantiles del parque presentan óxido y piezas sueltas. Se solicita mantenimiento para evitar accidentes con niños.', problemType: 'Juegos deteriorados', urgency: 3 },
  { categoryName: 'Parques y áreas verdes', title: 'Maleza alta en parque barrial', description: 'El parque barrial tiene maleza alta y no se ha realizado limpieza reciente. El espacio se ve descuidado y limita su uso comunitario.', problemType: 'Maleza alta', urgency: 2 },
  { categoryName: 'Infraestructura', title: 'Grieta en muro de contención', description: 'Se observa una grieta visible en el muro de contención cercano a viviendas. Los moradores solicitan inspección técnica por posible riesgo.', problemType: 'Grieta estructural', urgency: 5 },
  { categoryName: 'Infraestructura', title: 'Canal de agua lluvia colapsado', description: 'El canal de agua lluvia colapsó y el agua se desborda hacia la vereda cuando llueve. Se requiere reparación urgente.', problemType: 'Canal dañado', urgency: 4 },
  { categoryName: 'Infraestructura', title: 'Puente peatonal con tablas sueltas', description: 'El puente peatonal del sector tiene tablas sueltas y barandas flojas. Representa peligro para quienes lo usan a diario.', problemType: 'Puente peatonal deteriorado', urgency: 4 },
  { categoryName: 'Espacios públicos', title: 'Acera levantada frente a escuela', description: 'La acera frente a la escuela está levantada por raíces y genera tropiezos. Se pide reparación para seguridad de los niños.', problemType: 'Acera deteriorada', urgency: 3 },
  { categoryName: 'Espacios públicos', title: 'Basura y escombros en terreno municipal', description: 'En un terreno municipal se han acumulado escombros y basura. El lugar afecta la imagen del barrio y puede ser foco de insectos.', problemType: 'Escombros en espacio público', urgency: 3 },
  { categoryName: 'Espacios públicos', title: 'Banca dañada en parque', description: 'Las bancas del parque central del barrio están rotas y con fierros expuestos. Se solicita reparación o reemplazo.', problemType: 'Mobiliario urbano dañado', urgency: 2 },
  { categoryName: 'Otros', title: 'Ruido excesivo por local comercial', description: 'Vecinos reportan ruido excesivo en horario nocturno por un local cercano. Se solicita gestión y control correspondiente.', problemType: 'Ruido comunitario', urgency: 2 },
  { categoryName: 'Otros', title: 'Animal abandonado en vía pública', description: 'Se reporta un animal abandonado en la vía pública que genera riesgo sanitario. Se solicita apoyo de la unidad correspondiente.', problemType: 'Animal en vía pública', urgency: 3 },
  { categoryName: 'Otros', title: 'Quema de basura en lote baldío', description: 'Se reporta quema de basura en un lote baldío del barrio. El humo afecta a viviendas cercanas y puede propagarse.', problemType: 'Quema de basura', urgency: 4 },
]

const STREETS = [
  'Av. Francisco de Orellana',
  'Calle Napo',
  'Calle Quito',
  'Av. Alejandro Labaka',
  'Calle Chimborazo',
  'Av. 9 de Octubre',
  'Calle Esmeraldas',
  'Calle Bolívar',
  'Av. Eloy Alfaro',
  'Calle Manabí',
  'Via al Coca',
  'Calle Orellana',
  'Calle Guayaquil',
  'Av. Amazonas',
  'Calle Rocafuerte',
]

async function resolvePresidentBarrio(user: {
  id: string
  fullName: string
  email: string
  phone: string | null
  barrioId: string | null
  presidentId: string | null
}) {
  if (user.presidentId) {
    const assignment = await prisma.presidentAssignment.findFirst({
      where: { presidentId: user.presidentId, isActive: true, president: { active: true } },
      include: { barrio: { select: { id: true, name: true, active: true } } },
    })
    if (assignment && assignment.barrio.active) {
      return { userId: user.id, fullName: user.fullName, email: user.email, phone: user.phone, barrioId: assignment.barrio.id, barrioName: assignment.barrio.name }
    }
  }
  if (user.barrioId) {
    const barrio = await prisma.barrio.findUnique({ where: { id: user.barrioId }, select: { id: true, name: true, active: true } })
    if (barrio && barrio.active) {
      return { userId: user.id, fullName: user.fullName, email: user.email, phone: user.phone, barrioId: barrio.id, barrioName: barrio.name }
    }
  }
  return null
}

async function main() {
  const existingMarker = await prisma.systemSetting.findUnique({ where: { key: SEED_KEY } })
  if (existingMarker) {
    const value = existingMarker.value as { count?: number }
    console.log(`ℹ Seed real de reportes ya aplicado (${value?.count ?? REPORT_COUNT} registros). No se crean duplicados.`)
    return
  }

  const presidentUsers = await prisma.user.findMany({
    where: { role: { name: 'PRESIDENTE_BARRIO' }, active: true },
    select: { id: true, fullName: true, email: true, phone: true, barrioId: true, presidentId: true },
    orderBy: { fullName: 'asc' },
  })

  const presidents: Array<{ userId: string; fullName: string; email: string; phone: string | null; barrioId: string; barrioName: string }> = []
  for (const user of presidentUsers) {
    const resolved = await resolvePresidentBarrio(user)
    if (resolved) presidents.push(resolved)
  }

  if (presidents.length === 0) {
    throw new Error(
      'No hay presidentes de barrio activos con barrio asignado. No se crean usuarios ni correos nuevos; asigne presidentes existentes antes de ejecutar este seed.',
    )
  }

  const categories = await prisma.category.findMany({
    where: { active: true },
    select: { id: true, name: true },
  })
  if (categories.length === 0) {
    throw new Error('No hay categorías activas. Ejecute primero el seed base.')
  }
  const categoryByName = new Map(categories.map((category) => [category.name, category]))

  const incidentTypes = await prisma.incidentType.findMany({
    where: { active: true },
    select: { id: true, name: true, categoryId: true },
  })
  const typesByCategory = new Map<string, { id: string; name: string }[]>()
  for (const type of incidentTypes) {
    const list = typesByCategory.get(type.categoryId) ?? []
    list.push({ id: type.id, name: type.name })
    typesByCategory.set(type.categoryId, list)
  }

  const random = createRandom(20261226)
  const now = Date.now()
  let created = 0

  for (let index = 0; index < REPORT_COUNT; index += 1) {
    const president = presidents[index % presidents.length]
    const template = REPORT_TEMPLATES[index % REPORT_TEMPLATES.length]
    const category = categoryByName.get(template.categoryName) ?? pick(random, categories)
    const categoryTypes = typesByCategory.get(category.id) ?? []
    const incidentType = categoryTypes.length > 0 ? pick(random, categoryTypes) : null

    const daysAgo = Math.floor(random() * 120)
    const minutesOffset = Math.floor(random() * 24 * 60)
    const createdAt = new Date(now - daysAgo * 24 * 60 * 60 * 1000 - minutesOffset * 60 * 1000)

    const lat = Number((-0.4625 + (random() - 0.5) * 0.06).toFixed(7))
    const lng = Number((-76.987 + (random() - 0.5) * 0.06).toFixed(7))
    const street = pick(random, STREETS)
    const address = `${street}, barrio ${president.barrioName}, Francisco de Orellana`

    const title = template.title
    const description = `${template.description} Referencia: sector ${president.barrioName}, ${street}.`

    const priority = computePriority({
      categoryName: category.name,
      title,
      description,
      problemType: template.problemType,
      perceivedUrgency: template.urgency,
      latitude: lat,
      longitude: lng,
    })

    let tracking = trackingCode(random)
    // guarantee uniqueness within this run/db
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const exists = await prisma.incidentReport.findUnique({ where: { trackingCode: tracking }, select: { id: true } })
      if (!exists) break
      tracking = trackingCode(random)
    }

    const result = await prisma.$transaction(async (tx) => {
      const report = await tx.incidentReport.create({
        data: {
          trackingCode: tracking,
          title,
          description,
          problemType: template.problemType,
          categoryId: category.id,
          ...(incidentType ? { incidentTypeId: incidentType.id } : {}),
          latitude: lat,
          longitude: lng,
          address,
          perceivedUrgency: template.urgency,
          isAnonymous: false,
          reporterName: president.fullName,
          reporterEmail: president.email.toLowerCase(),
          reporterPhone: president.phone,
          barrioId: president.barrioId,
          reportedById: president.userId,
          preliminaryScore: priority.score,
          preliminaryPriority: priority.suggestedPriority,
          status: 'RECIBIDO',
          createdAt,
          updatedAt: createdAt,
        },
      })

      const year = createdAt.getFullYear()
      const prefix = `INC-${year}-`
      const existingCodes = await tx.incident.findMany({
        where: { code: { startsWith: prefix } },
        select: { code: true },
      })
      const maxNumber = existingCodes.reduce((max, row) => {
        const n = Number(row.code.slice(prefix.length))
        return Number.isFinite(n) && n > max ? n : max
      }, 0)
      const incidentCode = `${prefix}${String(maxNumber + 1).padStart(4, '0')}`

      const incident = await tx.incident.create({
        data: {
          code: incidentCode,
          title,
          description,
          categoryId: category.id,
          source: 'CIUDADANO',
          status: 'REGISTRADA',
          latitude: lat,
          longitude: lng,
          address,
          priorityScore: priority.score,
          suggestedPriority: priority.suggestedPriority,
          priorityValidationStatus: 'PENDIENTE',
          ...(incidentType ? { incidentTypeId: incidentType.id } : {}),
          createdAt,
          updatedAt: createdAt,
        },
      })

      await tx.incidentReport.update({
        where: { id: report.id },
        data: { incidentId: incident.id },
      })

      await tx.incidentPriorityAssessment.create({
        data: {
          incidentId: incident.id,
          score: priority.score,
          suggestedPriority: priority.suggestedPriority,
          factors: priority.factors as unknown as Prisma.InputJsonValue,
          weightsSnapshot: priority.weights as unknown as Prisma.InputJsonValue,
          specialRuleTriggered: priority.specialRuleTriggered,
        },
      })

      await tx.incidentHistory.create({
        data: {
          incidentId: incident.id,
          action: 'CREAR_DESDE_REPORTE',
          changes: {
            trackingCode: tracking,
            barrio: president.barrioName,
            reportedBy: president.fullName,
            seed: SEED_KEY,
          },
          createdAt,
        },
      })

      return { tracking, incidentCode }
    })

    created += 1
    if (created % 25 === 0) {
      console.log(`... ${created}/${REPORT_COUNT} reportes creados`)
    }
    void result
  }

  await prisma.systemSetting.upsert({
    where: { key: SEED_KEY },
    update: { value: { count: created, createdAt: new Date().toISOString() }, description: 'Marcador de carga masiva de reportes reales/inventados para entorno real.' },
    create: { key: SEED_KEY, value: { count: created, createdAt: new Date().toISOString() }, description: 'Marcador de carga masiva de reportes reales/inventados para entorno real.' },
  })

  console.log(`✔ ${created} reportes + ${created} incidencias creados usando ${presidents.length} presidentes existentes (sin crear correos ni usuarios).`)
}

main()
  .catch((error) => {
    console.error('❌ Error al sembrar reportes reales:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
