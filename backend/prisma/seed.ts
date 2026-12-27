/**
 * SIGIM initial data seed.
 *
 * Usage:
 *   npm run seed         → catalog data, roles, permissions, admin user, settings
 *   npm run seed:demo    → additionally creates clearly-marked demo incidents for development
 *
 * Idempotent: every write is an upsert.
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()
const withDemo = process.argv.includes('--demo')
const demoCount = Number(
  process.argv.find((arg) => arg.startsWith('--count='))?.split('=')[1] ?? 36,
)

const permissions = [
  ['dashboard:read', 'Ver el dashboard'],
  ['incidents:read', 'Consultar incidencias'],
  ['incidents:create', 'Registrar incidencias'],
  ['incidents:update', 'Editar incidencias'],
  ['incidents:validate-priority', 'Validar o modificar la prioridad'],
  ['incidents:assign', 'Asignar dependencias y responsables'],
  ['incidents:update-status', 'Cambiar el estado de una incidencia'],
  ['incidents:review-verification', 'Revisar, aprobar o rechazar verificaciones'],
  ['incidents:close', 'Cerrar o reabrir incidencias'],
  ['incidents:submit-verification', 'Enviar verificación de incidencia asignada'],
  ['reports:read', 'Consultar reportes y estadísticas'],
  ['reports:export', 'Exportar reportes'],
  ['categories:manage', 'Administrar categorías'],
  ['departments:manage', 'Administrar dependencias'],
  ['barrios:manage', 'Administrar barrios y su presidente'],
  ['presidential-reports:create', 'Crear reportes como presidente de barrio'],
  ['presidential-reports:read', 'Consultar los reportes de su barrio'],
  ['users:manage', 'Administrar usuarios y roles'],
  ['settings:manage', 'Administrar configuración del sistema'],
] as const

const rolePermissions: Record<string, string[]> = {
  ADMIN: permissions.map(([code]) => code),
  ENCARGADO: permissions.map(([code]) => code),
  TECNICO: [
    'dashboard:read',
    'incidents:read',
    'incidents:submit-verification',
    'incidents:update-status',
  ],
  PRESIDENTE_BARRIO: [
    'presidential-reports:create',
    'presidential-reports:read',
  ],
}

const roles = [
  ['ADMIN', 'Administrador: acceso completo'],
  ['ENCARGADO', 'Encargado municipal: acceso completo para revisión y gestión de incidencias'],
  ['TECNICO', 'Técnico: verificación de incidencias en territorio'],
  ['PRESIDENTE_BARRIO', 'Presidente de barrio: reporta y consulta su barrio'],
] as const

const categories = [
  ['Señalización vertical', '#ef4444', 'signpost'],
  ['Señalización horizontal', '#f59e0b', 'road'],
  ['Semaforización', '#dc2626', 'traffic-cone'],
  ['Ciclovías', '#0ea5e9', 'bicycle'],
  ['Infraestructura vial y peatonal', '#8b5cf6', 'building-2'],
] as const

const incidentTypes: Array<[string, string[]]> = [
  [
    'Señalización vertical',
    [
      'Señales de tránsito dañadas',
      'Señales deterioradas o despintadas',
      'Señales caídas o inclinadas',
      'Ausencia de señales de tránsito',
      'Señales obstruidas o poco visibles',
      'Señales regulatorias, preventivas e informativas',
    ],
  ],
  [
    'Señalización horizontal',
    [
      'Líneas viales despintadas o deterioradas',
      'Pasos peatonales deteriorados',
      'Líneas de pare borradas',
      'Flechas direccionales deterioradas',
      'Símbolos y leyendas despintados',
      'Demarcación de carriles inexistente o deteriorada',
    ],
  ],
  [
    'Semaforización',
    [
      'Semáforos apagados',
      'Luces de semáforos dañadas',
      'Semáforos con funcionamiento incorrecto',
      'Semáforos peatonales dañados',
      'Estructuras o soportes de semáforos deteriorados',
    ],
  ],
  [
    'Ciclovías',
    [
      'Ciclovías deterioradas',
      'Señalización de ciclovías dañada',
      'Demarcación de ciclovías despintada',
      'Obstáculos en ciclovías',
      'Separadores o elementos de protección dañados',
    ],
  ],
  [
    'Infraestructura vial y peatonal',
    [
      'Baches en las vías',
      'Aceras deterioradas',
      'Bordillos dañados',
      'Obstáculos en la vía',
      'Cruces peatonales con deterioro físico',
      'Elementos de protección vial dañados',
    ],
  ],
] as const

const barrios = [
  '6 de Diciembre',
  '12 de Noviembre',
  '24 de Mayo',
  '27 de Octubre',
  '28 de Marzo',
  '30 de Abril',
  'Cambahuasi',
  'Central',
  'Conhogar',
  'El Moretal',
  'Flor de Oriente',
  'Flor del Pantano',
  'Julio Loor',
  'La Florida',
  'Las Américas',
  'Los Ceibos',
  'Los Rosales',
  'Los Sauces',
  'Luis Guerra',
  'Nuevo Coca',
  'Nukanchi Wasi',
  'Paraíso Amazónico',
  'Perla Amazónica',
  'Río Coca',
  'Santa Rosa',
  'Turismo Ecológico',
  'Unión Imbabureña',
  'Unión y Progreso',
  '20 de Mayo',
  'Guadalupe Larriva',
] as const

const departments = [
  'Dirección de Tránsito, Transporte Terrestre y Seguridad Vial (TTSV)',
] as const

const settings: Array<{ key: string; value: object; description: string }> = [
  {
    key: 'priority_weights',
    value: {
      riskToPeople: 0.35,
      communityImpact: 0.25,
      severity: 0.2,
      locationExposure: 0.1,
      reportedUrgency: 0.1,
    },
    description:
      'Ponderaciones del motor de prioridades (deben sumar 1). Configurable por el administrador.',
  },
  {
    key: 'priority_thresholds',
    value: { P1: 75, P2: 50, P3: 25 },
    description:
      'Umbrales mínimos de puntaje: P1 75-100, P2 50-74, P3 25-49, P4 0-24.',
  },
  {
    key: 'anonymous_reports_allowed',
    value: { allowed: true },
    description: 'Permite reportes ciudadanos anónimos.',
  },
  {
    key: 'priority_category_profiles',
    value: {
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
    },
    description:
      'Perfiles base por categoría para el motor de prioridades (riesgo, impacto, gravedad).',
  },
  {
    key: 'priority_special_rules',
    value: [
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
    description:
      'Reglas especiales de escalamiento del motor de prioridades (palabras clave y advertencia).',
  },
  {
    key: 'priority_urban_center',
    value: { latitude: -0.4625, longitude: -76.987, radiusKm: 3 },
    description:
      'Centro urbano de referencia para el factor de ubicación/exposición del motor de prioridades.',
  },
  {
    key: 'institution',
    value: {
      name: 'GAD Municipal Francisco de Orellana',
      shortName: 'GADMFO',
      city: 'Francisco de Orellana',
      province: 'Orellana',
      currency: 'USD',
    },
    description: 'Identidad institucional configurable.',
  },
]

async function seedCatalogs() {
  for (const [name, description] of roles) {
    await prisma.role.upsert({
      where: { name },
      update: { description },
      create: { name, description },
    })
  }

  for (const [code, description] of permissions) {
    await prisma.permission.upsert({
      where: { code },
      update: { description },
      create: { code, description },
    })
  }

  for (const [roleName, codes] of Object.entries(rolePermissions)) {
    const role = await prisma.role.findUniqueOrThrow({ where: { name: roleName } })
    for (const code of codes) {
      const permission = await prisma.permission.findUniqueOrThrow({
        where: { code },
      })
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      })
    }
  }

  for (const [name, color, icon] of categories) {
    await prisma.category.upsert({
      where: { name },
      update: { color, icon },
      create: { name, color, icon },
    })
  }

  // Crear tipos de incidencia para cada categoría oficial
  const allCategories = await prisma.category.findMany()
  for (const [categoryName, types] of incidentTypes) {
    const category = allCategories.find((c) => c.name === categoryName)
    if (!category) continue
    for (const typeName of types) {
      await prisma.incidentType.upsert({
        where: {
          incident_type_category_name_key: {
            categoryId: category.id,
            name: typeName,
          },
        },
        update: {},
        create: {
          name: typeName,
          categoryId: category.id,
        },
      })
    }
  }

  // Crear los 30 barrios oficiales
  for (const name of barrios) {
    await prisma.barrio.upsert({
      where: { name },
      update: {},
      create: { name },
    })
  }

  for (const name of departments) {
    await prisma.department.upsert({
      where: { name },
      update: {},
      create: { name },
    })
  }

  for (const setting of settings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value, description: setting.description },
      create: setting,
    })
  }

  // Migrate legacy roles to the 4-role model (keep user records intact)
  const legacyMap: Record<string, string> = {
    SUPERVISOR: 'ENCARGADO',
    OPERADOR: 'TECNICO',
    CONSULTA: 'TECNICO',
  }
  for (const [oldName, newName] of Object.entries(legacyMap)) {
    const oldRole = await prisma.role.findUnique({ where: { name: oldName } })
    const newRole = await prisma.role.findUnique({ where: { name: newName } })
    if (oldRole && newRole) {
      await prisma.user.updateMany({ where: { roleId: oldRole.id }, data: { roleId: newRole.id } })
      await prisma.rolePermission.deleteMany({ where: { roleId: oldRole.id } })
      await prisma.role.delete({ where: { id: oldRole.id } }).catch(() => {})
    }
  }
}

async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@orellana.gob.ec'
  const password = process.env.SEED_ADMIN_PASSWORD
  if (!password) {
    throw new Error(
      'SEED_ADMIN_PASSWORD is required to create the administrator user.',
    )
  }
  const adminRole = await prisma.role.findUniqueOrThrow({
    where: { name: 'ADMIN' },
  })
  const passwordHash = await bcrypt.hash(password, 12)
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash,
      fullName: 'Administrador del sistema',
      roleId: adminRole.id,
    },
  })
  console.log(`✔ Usuario administrador asegurado: ${email}`)
}

/** Deterministic pseudo-random generator so demo data is reproducible. */
function createRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

const demoProblems: Record<string, string[]> = {
  'Alumbrado público': ['Luminaria apagada en sector residencial', 'Poste de luz sin energía', 'Cable eléctrico caído en la vereda'],
  'Vías y calzadas': ['Bache profundo en la calle principal', 'Calzada deteriorada tras lluvias', 'Hundimiento en la carpeta asfáltica'],
  'Aseo y residuos': ['Basura acumulada en la esquina', 'Contenedor sin recolección', 'Escombros abandonados en la vía'],
  'Parques y áreas verdes': ['Árbol con riesgo de caída', 'Área verde descuidada', 'Juegos infantiles dañados'],
  'Agua potable': ['Fuga de agua en la vía pública', 'Baja presión en el sector', 'Tubería rota sin reparar'],
  Alcantarillado: ['Alcantarilla abierta en zona transitada', 'Rebose de aguas servidas', 'Sumidero obstruido'],
  'Señalización vial': ['Semáforo fuera de servicio', 'Señal de tránsito deteriorada', 'Paso peatonal sin señalizar'],
  Infraestructura: ['Riesgo de colapso en estructura de puente', 'Muro de contención agrietado', 'Edificio municipal con daños'],
  'Espacios públicos': ['Banco dañado en plaza', 'Iluminación de plaza pública', 'Cerramiento destruido'],
  Otros: ['Incidencia general reportada por el ciudadano', 'Problema de ruido comunitario', 'Otro requerimiento municipal'],
}

const demoStreets = [
  'Av. Amazonas y Calle 9 de Octubre',
  'Barrio Central, Calle Rocafuerte',
  'Av. Francisco de Orellana',
  'Sector Coca, Calle Esmeraldas',
  'Barrio El Paraíso',
  'Av. Quito, Parque Central',
  'Sector San Sebastián del Coca',
  'Mercado Municipal, periferia',
  'Av. Napo, Sector La Joya',
  'Calle Bolívar, centro histórico',
]

async function seedDemo(count: number) {
  const existingDemo = await prisma.incident.count({
    where: { code: { endsWith: '-DEMO' } },
  })
  if (existingDemo >= count) {
    console.log(`ℹ Ya existen ${existingDemo} incidencias demo; no se generan más.`)
    return
  }
  const random = createRandom(20261211 + existingDemo)
  const allCategories = await prisma.category.findMany()
  const allDepartments = await prisma.department.findMany()
  const admin = await prisma.user.findFirstOrThrow()
  const priorities = ['P1', 'P2', 'P3', 'P4'] as const
  const statuses = ['EN_VERIFICACION', 'EN_ATENCION', 'SOLUCIONADA', 'CERRADA', 'RECHAZADA', 'REQUIERE_NUEVA_VERIFICACION'] as const

  const now = Date.now()
  for (let index = existingDemo; index < count; index += 1) {
    const category = allCategories[Math.floor(random() * allCategories.length)]
    const titles = demoProblems[category.name] ?? demoProblems.Otros
    const title = titles[Math.floor(random() * titles.length)]
    const priority = priorities[Math.floor(random() * priorities.length)]
    const status = statuses[Math.floor(random() * statuses.length)]
    const daysAgo = Math.floor(random() * 175)
    const createdAt = new Date(now - daysAgo * 24 * 60 * 60 * 1000)
    const hasDepartment = status !== 'EN_VERIFICACION' && random() > 0.2
    const department = hasDepartment
      ? allDepartments[Math.floor(random() * allDepartments.length)]
      : null
    const scoreBase = { P1: 82, P2: 62, P3: 35, P4: 12 }[priority]
    const score = Math.min(100, scoreBase + Math.floor(random() * 12))
    const validated = random() > 0.35
    const assignedAt =
      hasDepartment && status !== 'EN_VERIFICACION'
        ? new Date(createdAt.getTime() + 24 * 60 * 60 * 1000)
        : null
    const resolvedAt =
      status === 'CERRADA' || status === 'SOLUCIONADA'
        ? new Date(createdAt.getTime() + 5 * 24 * 60 * 60 * 1000)
        : null

    await prisma.incident.create({
      data: {
        code: `INC-${createdAt.getFullYear()}-${String(index + 1).padStart(4, '0')}-DEMO`,
        title,
        description: `${title}. Reporte de desarrollo generado por el seed demo para poblar el dashboard. Categoría: ${category.name}.`,
        categoryId: category.id,
        status: status as any,
        source: random() > 0.5 ? 'CIUDADANO' : 'FUNCIONARIO',
        priorityScore: score,
        suggestedPriority: priority,
        validatedPriority: validated ? priority : null,
        priorityValidationStatus: validated ? 'APROBADA' : 'PENDIENTE',
        validatedById: validated ? admin.id : null,
        validatedAt: validated ? new Date(createdAt.getTime() + 3600_000) : null,
        departmentId: department?.id ?? null,
        registeredById: admin.id,
        latitude: -0.4625 + (random() - 0.5) * 0.05,
        longitude: -76.987 + (random() - 0.5) * 0.05,
        address: demoStreets[Math.floor(random() * demoStreets.length)],
        assignedAt,
        resolvedAt,
        createdAt,
        updatedAt: resolvedAt ?? assignedAt ?? createdAt,
      },
    })
  }
  console.log(`✔ ${count - existingDemo} incidencias demo creadas (marcadas con -DEMO).`)
}

async function main() {
  await seedCatalogs()
  await seedAdmin()
  if (withDemo) await seedDemo(demoCount)
  console.log('✔ Seed completado.')
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
