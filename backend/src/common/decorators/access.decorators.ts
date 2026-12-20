import { SetMetadata } from '@nestjs/common'
import { IS_PUBLIC_KEY, PERMISSIONS_KEY } from '../types/auth-user.js'

/** Marks a route as publicly accessible (no JWT required). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true)

/** Requires every listed permission code for the route. */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions)
