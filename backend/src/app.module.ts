import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_GUARD } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { PrismaModule } from './database/prisma.module.js'
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js'
import { PermissionsGuard } from './common/guards/permissions.guard.js'
import { AuthModule } from './modules/auth/auth.module.js'
import { HealthModule } from './modules/health/health.module.js'
import { DashboardModule } from './modules/dashboard/dashboard.module.js'
import { CategoriesModule } from './modules/categories/categories.module.js'
import { BarriosModule } from './modules/barrios/barrios.module.js'
import { DepartmentsModule } from './modules/departments/departments.module.js'
import { UsersModule } from './modules/users/users.module.js'
import { RolesModule } from './modules/roles/roles.module.js'
import { IncidentsModule } from './modules/incidents/incidents.module.js'
import { CitizenReportsModule } from './modules/citizen-reports/citizen-reports.module.js'
import { GeocodingModule } from './modules/geocoding/geocoding.module.js'
import { ReportsModule } from './modules/reports/reports.module.js'
import { SettingsModule } from './modules/settings/settings.module.js'
import { IncidentTypesModule } from './modules/incident-types/incident-types.module.js'
import { PresidentsModule } from './modules/presidents/presidents.module.js'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    HealthModule,
    DashboardModule,
    CategoriesModule,
    BarriosModule,
    DepartmentsModule,
    UsersModule,
    RolesModule,
    IncidentsModule,
    CitizenReportsModule,
    IncidentTypesModule,
    PresidentsModule,
    GeocodingModule,
    ReportsModule,
    SettingsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
