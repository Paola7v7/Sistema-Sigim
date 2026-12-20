import { useCallback, useState } from 'react'
import { Pencil, Plus, Power, Tags } from 'lucide-react'
import { toast } from 'sonner'
import type { Category } from '../../types'
import {
  fetchCategories,
  setCategoryActive,
} from '../../services/catalogs.service'
import { useApiQuery } from '../../hooks/use-api-query'
import { getApiErrorMessage } from '../../services/api-client'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table'
import { ErrorState } from '../../components/shared/state-panels'
import { PageHeader } from '../../components/shared/page-header'
import { CategoryFormDialog } from './category-form-dialog'

export function CategoriesPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)

  const categories = useApiQuery(
    useCallback((signal: AbortSignal) => fetchCategories(signal), []),
    [],
  )

  const toggleActive = async (category: Category) => {
    try {
      await setCategoryActive(category.id, !category.active)
      toast.success(
        category.active ? 'Categoría desactivada' : 'Categoría activada',
      )
      categories.refetch()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Categorías"
        description="Catálogo de tipos de incidencia usados por el portal ciudadano y el panel."
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus /> Nueva categoría
          </Button>
        }
      />

      <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm">
        {categories.error ? (
          <div className="p-4">
            <ErrorState message={categories.error} onRetry={categories.refetch} />
          </div>
        ) : categories.loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : (categories.data ?? []).length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <Tags className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-slate-500">No hay categorías registradas.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Categoría</TableHead>
                <TableHead className="hidden md:table-cell">Descripción</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(categories.data ?? []).map((category) => (
                <TableRow key={category.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      <span className="text-[13px] font-medium text-slate-800">
                        {category.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden max-w-md truncate text-xs text-slate-500 md:table-cell">
                    {category.description ?? '—'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={
                        category.active
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                          : 'bg-slate-200 text-slate-600 border-slate-300'
                      }
                    >
                      {category.active ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          setEditing(category)
                          setDialogOpen(true)
                        }}
                        aria-label={`Editar ${category.name}`}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={
                          category.active
                            ? 'h-7 w-7 text-red-600 hover:bg-red-50'
                            : 'h-7 w-7 text-emerald-600 hover:bg-emerald-50'
                        }
                        onClick={() => toggleActive(category)}
                        aria-label={category.active ? 'Desactivar' : 'Activar'}
                      >
                        <Power />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <CategoryFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        category={editing}
        onSaved={() => categories.refetch()}
      />
    </div>
  )
}
