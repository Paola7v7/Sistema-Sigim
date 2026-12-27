import { Injectable } from '@nestjs/common'
import { Prisma, type IncidentStatus } from '@prisma/client'
import ExcelJS from 'exceljs'
import PDFDocument from 'pdfkit'
import { PrismaService } from '../../database/prisma.service.js'
import type {
  ReportsExportQueryDto,
  ReportsQueryDto,
} from './dto/reports-query.dto.js'

type PriorityKey = 'P1' | 'P2' | 'P3' | 'P4'

export interface ReportsSummary {
  total: number
  resolved: number
  pending: number
  inProgress: number
  rejected: number
  averageAttentionHours: number | null
  medianAttentionHours: number | null
  byStatus: Record<IncidentStatus, number>
  byPriority: Record<PriorityKey, number>
  byCategory: Array<{ id: string; name: string; color: string; count: number }>
  byDepartment: Array<{ id: string | null; name: string; count: number }>
  byMonth: Array<{
    month: string
    label: string
    count: number
    previousCount: number
  }>
  comparison: { previousTotal: number; deltaPercent: number } | null
  filters: ReportsQueryDto
  generatedAt: string
}

const monthShort = new Intl.DateTimeFormat('es-EC', { month: 'short' })

const statusLabels: Record<IncidentStatus, string> = {
  EN_VERIFICACION: 'En verificación',
  EN_ATENCION: 'En atención',
  SOLUCIONADA: 'Solucionada',
  REQUIERE_NUEVA_VERIFICACION: 'Requiere nueva verificación',
  CERRADA: 'Cerrada',
  RECHAZADA: 'Rechazada',
}

function endOfDay(value: string): Date {
  return value.includes('T')
    ? new Date(value)
    : new Date(`${value}T23:59:59.999Z`)
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function monthLabel(date: Date): string {
  const raw = monthShort.format(date).replace('.', '')
  return `${raw.charAt(0).toUpperCase()}${raw.slice(1)} ${date.getFullYear()}`
}

function round1(value: number | null): number | null {
  return value === null || Number.isNaN(value)
    ? null
    : Math.round(value * 10) / 10
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere(query: ReportsQueryDto): Prisma.IncidentWhereInput {
    return {
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: endOfDay(query.to) } : {}),
            },
          }
        : {}),
    }
  }

  /** SQL conditions mirroring buildWhere, for aggregate raw queries. */
  private buildSqlConditions(query: ReportsQueryDto): Prisma.Sql[] {
    const conditions: Prisma.Sql[] = [Prisma.sql`1=1`]
    if (query.from) {
      conditions.push(Prisma.sql`i."createdAt" >= ${new Date(query.from)}`)
    }
    if (query.to) {
      conditions.push(Prisma.sql`i."createdAt" <= ${endOfDay(query.to)}`)
    }
    if (query.categoryId) {
      conditions.push(Prisma.sql`i."categoryId" = ${query.categoryId}`)
    }
    if (query.departmentId) {
      conditions.push(Prisma.sql`i."departmentId" = ${query.departmentId}`)
    }
    if (query.status) {
      conditions.push(Prisma.sql`i."status"::text = ${query.status}`)
    }
    return conditions
  }

  async getSummary(query: ReportsQueryDto): Promise<ReportsSummary> {
    const where = this.buildWhere(query)
    const conditions = this.buildSqlConditions(query)

    const now = new Date()
    const windowEnd = query.to ? endOfDay(query.to) : now
    const windowStart = query.from
      ? new Date(query.from)
      : new Date(now.getFullYear(), now.getMonth() - 11, 1)
    const windowStartMonth = new Date(
      windowStart.getFullYear(),
      windowStart.getMonth(),
      1,
    )
    const chartFrom = new Date(
      windowStartMonth.getFullYear() - 1,
      windowStartMonth.getMonth(),
      1,
    )

    const [
      total,
      statusGroups,
      priorityRows,
      categoryGroups,
      departmentGroups,
      monthRows,
      attentionRows,
    ] = await Promise.all([
      this.prisma.incident.count({ where }),
      this.prisma.incident.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
      }),
      this.prisma.$queryRaw<Array<{ priority: string | null; count: bigint }>>(
        Prisma.sql`SELECT COALESCE(i."validatedPriority", i."suggestedPriority")::text AS priority, COUNT(*) AS count
                   FROM "incidents" i WHERE ${Prisma.join(conditions, ' AND ')} GROUP BY 1`,
      ),
      this.prisma.incident.groupBy({
        by: ['categoryId'],
        where,
        _count: { _all: true },
      }),
      this.prisma.incident.groupBy({
        by: ['departmentId'],
        where,
        _count: { _all: true },
      }),
      this.prisma.$queryRaw<Array<{ month: string; count: bigint }>>(
        Prisma.sql`SELECT to_char(date_trunc('month', i."createdAt"), 'YYYY-MM') AS month, COUNT(*) AS count
                   FROM "incidents" i
                   WHERE ${Prisma.join(
                     [
                       ...conditions,
                       Prisma.sql`i."createdAt" >= ${chartFrom}`,
                       Prisma.sql`i."createdAt" <= ${windowEnd}`,
                     ],
                     ' AND ',
                   )}
                   GROUP BY 1`,
      ),
      this.prisma.$queryRaw<
        Array<{ average_hours: number | null; median_hours: number | null }>
      >(
        Prisma.sql`SELECT
                     AVG(EXTRACT(EPOCH FROM (i."resolvedAt" - i."createdAt")) / 3600) AS average_hours,
                     percentile_cont(0.5) WITHIN GROUP (
                       ORDER BY EXTRACT(EPOCH FROM (i."resolvedAt" - i."createdAt")) / 3600
                     ) AS median_hours
                   FROM "incidents" i
                   WHERE ${Prisma.join(
                     [...conditions, Prisma.sql`i."resolvedAt" IS NOT NULL`],
                     ' AND ',
                   )}`,
      ),
    ])

    const byStatus: Record<IncidentStatus, number> = {
      EN_VERIFICACION: 0,
      EN_ATENCION: 0,
      SOLUCIONADA: 0,
      REQUIERE_NUEVA_VERIFICACION: 0,
      CERRADA: 0,
      RECHAZADA: 0,
    }
    for (const group of statusGroups) {
      byStatus[group.status] = group._count._all
    }

    const byPriority: Record<PriorityKey, number> = {
      P1: 0,
      P2: 0,
      P3: 0,
      P4: 0,
    }
    for (const row of priorityRows) {
      if (row.priority && row.priority in byPriority) {
        byPriority[row.priority as PriorityKey] = Number(row.count)
      }
    }

    const categoryRecords = await this.prisma.category.findMany({
      where: { id: { in: categoryGroups.map((group) => group.categoryId) } },
    })
    const categoryMap = new Map(
      categoryRecords.map((category) => [category.id, category]),
    )
    const byCategory = categoryGroups
      .map((group) => ({
        id: group.categoryId,
        name: categoryMap.get(group.categoryId)?.name ?? 'Sin categoría',
        color: categoryMap.get(group.categoryId)?.color ?? '#94a3b8',
        count: group._count._all,
      }))
      .sort((a, b) => b.count - a.count)

    const departmentIds = departmentGroups
      .map((group) => group.departmentId)
      .filter((id): id is string => Boolean(id))
    const departmentRecords = await this.prisma.department.findMany({
      where: { id: { in: departmentIds } },
    })
    const departmentMap = new Map(
      departmentRecords.map((department) => [department.id, department.name]),
    )
    const byDepartment = departmentGroups
      .map((group) => ({
        id: group.departmentId,
        name: group.departmentId
          ? (departmentMap.get(group.departmentId) ?? 'Dependencia')
          : 'Sin asignar',
        count: group._count._all,
      }))
      .sort((a, b) => b.count - a.count)

    const monthMap = new Map(
      monthRows.map((row) => [row.month, Number(row.count)]),
    )
    const byMonth: ReportsSummary['byMonth'] = []
    const cursor = new Date(windowStartMonth)
    while (cursor <= windowEnd) {
      const key = monthKey(cursor)
      const previous = new Date(cursor.getFullYear() - 1, cursor.getMonth(), 1)
      byMonth.push({
        month: key,
        label: monthLabel(cursor),
        count: monthMap.get(key) ?? 0,
        previousCount: monthMap.get(monthKey(previous)) ?? 0,
      })
      cursor.setMonth(cursor.getMonth() + 1)
    }

    const averageHours = attentionRows[0]?.average_hours
    const medianHours = attentionRows[0]?.median_hours

    let comparison: ReportsSummary['comparison'] = null
    if (query.from && query.to) {
      const fromMs = new Date(query.from).getTime()
      const toMs = endOfDay(query.to).getTime()
      const span = toMs - fromMs
      const previousFrom = new Date(fromMs - span - 1)
      const previousTo = new Date(fromMs - 1)
      const previousTotal = await this.prisma.incident.count({
        where: {
          ...where,
          createdAt: { gte: previousFrom, lte: previousTo },
        },
      })
      comparison = {
        previousTotal,
        deltaPercent:
          previousTotal === 0
            ? total > 0
              ? 100
              : 0
            : Math.round(((total - previousTotal) / previousTotal) * 1000) / 10,
      }
    }

    return {
      total,
      resolved: byStatus.CERRADA,
      pending: byStatus.EN_VERIFICACION,
      inProgress: byStatus.EN_ATENCION + byStatus.SOLUCIONADA + byStatus.REQUIERE_NUEVA_VERIFICACION,
      rejected: byStatus.RECHAZADA,
      averageAttentionHours: round1(
        averageHours === null || averageHours === undefined
          ? null
          : Number(averageHours),
      ),
      medianAttentionHours: round1(
        medianHours === null || medianHours === undefined
          ? null
          : Number(medianHours),
      ),
      byStatus,
      byPriority,
      byCategory,
      byDepartment,
      byMonth,
      comparison,
      filters: query,
      generatedAt: new Date().toISOString(),
    }
  }

  async export(query: ReportsExportQueryDto) {
    const summary = await this.getSummary(query)
    const format = query.format ?? 'pdf'
    const stamp = new Date().toISOString().slice(0, 10)
    if (format === 'xlsx') {
      return {
        buffer: await this.buildExcel(summary),
        mimeType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        filename: `SIGIM-reporte-general-${stamp}.xlsx`,
      }
    }
    return {
      buffer: await this.buildPdf(summary),
      mimeType: 'application/pdf',
      filename: `SIGIM-reporte-general-${stamp}.pdf`,
    }
  }

  private describeFilters(summary: ReportsSummary): string {
    const parts: string[] = []
    const { filters } = summary
    if (filters.from || filters.to) {
      parts.push(`Periodo: ${filters.from ?? 'inicio'} a ${filters.to ?? 'hoy'}`)
    }
    if (filters.status) parts.push(`Estado: ${statusLabels[filters.status]}`)
    return parts.length > 0 ? parts.join('  ·  ') : 'Sin filtros adicionales'
  }

  private async buildPdf(summary: ReportsSummary): Promise<Buffer> {
    const doc = new PDFDocument({ size: 'A4', margin: 48 })
    const chunks: Buffer[] = []
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    const done = new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)))
    })

    const brand = '#0b2545'
    const muted = '#64748b'
    const line = '#e2e8f0'

    doc.fillColor(brand).fontSize(17).font('Helvetica-Bold')
    doc.text('GAD Municipal Francisco de Orellana', { align: 'left' })
    doc.fontSize(11).font('Helvetica').fillColor(muted)
    doc.text('SIGIM · Sistema Integral de Gestión de Incidencias Municipales')
    doc.text(`Reporte general de incidencias · Generado: ${new Date(summary.generatedAt).toLocaleString('es-EC')}`)
    doc.text(this.describeFilters(summary))
    doc.moveDown(0.8)
    doc
      .moveTo(48, doc.y)
      .lineTo(547, doc.y)
      .strokeColor(line)
      .lineWidth(1)
      .stroke()
    doc.moveDown(0.8)

    doc.fillColor(brand).fontSize(12).font('Helvetica-Bold')
    doc.text('Indicadores principales')
    doc.moveDown(0.3)
    const kpis: Array<[string, string]> = [
      ['Total de incidencias', String(summary.total)],
      ['Atendidas (resueltas)', String(summary.resolved)],
      ['Pendientes', String(summary.pending)],
      ['En proceso', String(summary.inProgress)],
      ['Rechazadas', String(summary.rejected)],
      [
        'Tiempo promedio de atención',
        summary.averageAttentionHours === null
          ? 'Sin datos'
          : `${summary.averageAttentionHours} h`,
      ],
      [
        'Tiempo mediano de atención',
        summary.medianAttentionHours === null
          ? 'Sin datos'
          : `${summary.medianAttentionHours} h`,
      ],
    ]
    if (summary.comparison) {
      kpis.push([
        'Comparación con el periodo anterior',
        `${summary.comparison.previousTotal} incidencias (${summary.comparison.deltaPercent >= 0 ? '+' : ''}${summary.comparison.deltaPercent}%)`,
      ])
    }
    this.drawRows(doc, kpis, brand, muted)
    doc.moveDown(0.8)

    this.drawSection(
      doc,
      'Por estado',
      Object.entries(summary.byStatus).map(([key, value]) => [
        statusLabels[key as IncidentStatus],
        String(value),
      ]),
      brand,
      muted,
    )
    this.drawSection(
      doc,
      'Por prioridad (validada o sugerida)',
      (['P1', 'P2', 'P3', 'P4'] as const).map((priority) => [
        priority,
        String(summary.byPriority[priority]),
      ]),
      brand,
      muted,
    )
    this.drawSection(
      doc,
      'Por categoría',
      summary.byCategory.slice(0, 12).map((row) => [row.name, String(row.count)]),
      brand,
      muted,
    )
    this.drawSection(
      doc,
      'Por dependencia',
      summary.byDepartment.slice(0, 12).map((row) => [row.name, String(row.count)]),
      brand,
      muted,
    )
    this.drawSection(
      doc,
      'Evolución mensual (comparación con el año anterior)',
      summary.byMonth.slice(-12).map((row) => [
        row.label,
        `${row.count} (año anterior: ${row.previousCount})`,
      ]),
      brand,
      muted,
    )

    doc.moveDown(0.5)
    doc
      .fontSize(8)
      .font('Helvetica')
      .fillColor(muted)
      .text(
        'Documento generado automáticamente por SIGIM. Los datos corresponden a las incidencias registradas en la base institucional al momento de la generación.',
        { align: 'left' },
      )
    doc.end()
    return done
  }

  private drawRows(
    doc: PDFKit.PDFDocument,
    rows: Array<[string, string]>,
    brand: string,
    muted: string,
  ) {
    for (const [label, value] of rows) {
      const y = doc.y
      doc.fontSize(9.5).font('Helvetica').fillColor(muted).text(label, 48, y)
      doc
        .font('Helvetica-Bold')
        .fillColor(brand)
        .text(value, 340, y, { width: 200, align: 'right' })
      doc.moveDown(0.25)
    }
  }

  private drawSection(
    doc: PDFKit.PDFDocument,
    title: string,
    rows: Array<[string, string]>,
    brand: string,
    muted: string,
  ) {
    if (doc.y > 700) doc.addPage()
    doc.fontSize(11).font('Helvetica-Bold').fillColor(brand).text(title)
    doc.moveDown(0.2)
    if (rows.length === 0) {
      doc.fontSize(9).font('Helvetica').fillColor(muted).text('Sin datos')
    }
    for (const [label, value] of rows) {
      const y = doc.y
      doc.fontSize(9).font('Helvetica').fillColor('#334155').text(label, 48, y, {
        width: 380,
      })
      doc
        .font('Helvetica-Bold')
        .fillColor(brand)
        .text(value, 430, y, { width: 110, align: 'right' })
      doc.moveDown(0.15)
    }
    doc.moveDown(0.5)
  }

  private async buildExcel(summary: ReportsSummary): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook()
    workbook.creator = 'SIGIM'
    workbook.created = new Date()

    const header = (sheet: ExcelJS.Worksheet, title: string) => {
      sheet.addRow([title]).font = { bold: true, size: 14, color: { argb: 'FF0B2545' } }
      sheet.addRow([])
    }

    const resumen = workbook.addWorksheet('Resumen')
    header(resumen, 'SIGIM · Reporte general de incidencias')
    resumen.addRow(['GAD Municipal Francisco de Orellana'])
    resumen.addRow([`Generado: ${new Date(summary.generatedAt).toLocaleString('es-EC')}`])
    resumen.addRow([this.describeFilters(summary)])
    resumen.addRow([])
    resumen.addRow(['Indicador', 'Valor']).font = { bold: true }
    const kpiRows: Array<[string, string | number]> = [
      ['Total', summary.total],
      ['Atendidas', summary.resolved],
      ['Pendientes', summary.pending],
      ['En proceso', summary.inProgress],
      ['Rechazadas', summary.rejected],
      ['Promedio de atención (h)', summary.averageAttentionHours ?? 'Sin datos'],
      ['Mediana de atención (h)', summary.medianAttentionHours ?? 'Sin datos'],
    ]
    for (const row of kpiRows) resumen.addRow(row)
    resumen.columns = [{ width: 36 }, { width: 24 }]

    const addTable = (
      name: string,
      title: string,
      head: string[],
      rows: Array<Array<string | number>>,
    ) => {
      const sheet = workbook.addWorksheet(name)
      header(sheet, title)
      sheet.addRow(head).font = { bold: true }
      for (const row of rows) sheet.addRow(row)
      sheet.columns = head.map((_, index) => ({
        width: index === 0 ? 32 : 18,
      }))
    }

    addTable(
      'Por estado',
      'Incidencias por estado',
      ['Estado', 'Cantidad'],
      Object.entries(summary.byStatus).map(([key, value]) => [
        statusLabels[key as IncidentStatus],
        value,
      ]),
    )
    addTable(
      'Por prioridad',
      'Incidencias por prioridad',
      ['Prioridad', 'Cantidad'],
      (['P1', 'P2', 'P3', 'P4'] as const).map((priority) => [
        priority,
        summary.byPriority[priority],
      ]),
    )
    addTable(
      'Por categoría',
      'Incidencias por categoría',
      ['Categoría', 'Cantidad'],
      summary.byCategory.map((row) => [row.name, row.count]),
    )
    addTable(
      'Por dependencia',
      'Incidencias por dependencia',
      ['Dependencia', 'Cantidad'],
      summary.byDepartment.map((row) => [row.name, row.count]),
    )
    addTable(
      'Evolución mensual',
      'Evolución mensual',
      ['Mes', 'Incidencias', 'Año anterior'],
      summary.byMonth.map((row) => [row.label, row.count, row.previousCount]),
    )

    const buffer = await workbook.xlsx.writeBuffer()
    return Buffer.from(buffer as ArrayBuffer)
  }
}
