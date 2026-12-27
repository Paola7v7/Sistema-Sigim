export interface AuthUser {
  id: string
  email: string
  fullName: string
  roleName: string
  departmentId: string | null
  barrioId: string | null
  presidentId: string | null
  permissions: string[]
}

export const IS_PUBLIC_KEY = 'isPublic'
export const PERMISSIONS_KEY = 'permissions'
