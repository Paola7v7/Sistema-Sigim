import { Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import type { NotificationType } from '@prisma/client'
import { PrismaService } from '../../database/prisma.service.js'
import type { NotificationQueryDto } from './dto/notification-query.dto.js'

interface NotificationPayload {
  type: NotificationType
  title: string
  message: string
  incidentId?: string
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Creates one in-app notification per active user of the given roles. */
  async notifyRoles(
    roleNames: string[],
    payload: NotificationPayload,
    excludeUserIds: string[] = [],
  ) {
    const users = await this.prisma.user.findMany({
      where: { role: { name: { in: roleNames } }, active: true },
      select: { id: true },
    })
    if (users.length === 0) return
    await this.createMany(
      users.map((user) => user.id).filter((id) => !excludeUserIds.includes(id)),
      payload,
    )
  }

  /** Creates one in-app notification per user, skipping duplicates. */
  async notifyUsers(userIds: string[], payload: NotificationPayload) {
    await this.createMany(userIds, payload)
  }

  private async createMany(userIds: string[], payload: NotificationPayload) {
    const unique = [...new Set(userIds)].filter(Boolean)
    if (unique.length === 0) return
    await this.prisma.notification.createMany({
      data: unique.map((userId) => ({
        userId,
        incidentId: payload.incidentId,
        type: payload.type,
        title: payload.title,
        message: payload.message,
      })),
    })
  }

  async listForUser(userId: string, query: NotificationQueryDto) {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 10
    const where: Prisma.NotificationWhereInput = {
      userId,
      ...(query.onlyUnread === 'true' ? { readAt: null } : {}),
    }

    const [total, unreadCount, items] = await Promise.all([
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          type: true,
          title: true,
          message: true,
          incidentId: true,
          readAt: true,
          createdAt: true,
        },
      }),
    ])

    return { data: items, meta: { total, unreadCount, page, pageSize } }
  }

  async markRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, userId },
    })
    if (!notification) {
      throw new NotFoundException('Notificación no encontrada')
    }
    if (notification.readAt) return notification
    return this.prisma.notification.update({
      where: { id },
      data: { readAt: new Date() },
    })
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    })
    return { updated: result.count }
  }
}
