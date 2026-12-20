import type { Prisma } from '@prisma/client'

/** Sequential municipal incident code, e.g. INC-2026-0007. */
export async function generateIncidentCode(
  tx: Prisma.TransactionClient,
): Promise<string> {
  const year = new Date().getFullYear()
  const prefix = `INC-${year}-`
  let next =
    (await tx.incident.count({ where: { code: { startsWith: prefix } } })) + 1
  let code = `${prefix}${String(next).padStart(4, '0')}`
  while (await tx.incident.findUnique({ where: { code } })) {
    next += 1
    code = `${prefix}${String(next).padStart(4, '0')}`
  }
  return code
}

const TRACKING_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Random citizen tracking code, e.g. SIGIM-K7F2M9QX. */
export function randomTrackingCode(): string {
  let code = 'SIGIM-'
  for (let index = 0; index < 8; index += 1) {
    code +=
      TRACKING_ALPHABET[Math.floor(Math.random() * TRACKING_ALPHABET.length)]
  }
  return code
}
