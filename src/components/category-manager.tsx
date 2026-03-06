'use client'

import { useState, useTransition } from 'react'
import { Trash2, Plus, Pencil } from 'lucide-react'
import { createCategory, updateCategory, deleteCategory } from '@/lib/actions/categories'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import type { Database } from '@/lib/supabase/database.types'

type Category = Database['public']['Tables']['categories']['Row']

const PRESET_COLORS = [
  '#6366f1', '#ec4899', '#22c55e', '#f59e0b',
  '#14b8a6', '#f97316', '#3b82f6', '#8b5cf6',
  '#ef4444', '#06b6d4',
]

interface CategoryManagerProps {
  userCategories: Category[]
  defaultCategories: Category[]
}

interface CategoryFormProps {
  category?: Category
  onSuccess: () => void
}

function CategoryForm({ category, onSuccess }: CategoryFormProps) {
  const [isPending, startTransition] = useTransition()
  const [color, setColor] = useState(category?.color ?? '#6366f1')

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    formData.set('color', color)

    startTransition(async () => {
      if (category) {
        await updateCategory(category.id, formData)
      } else {
        await createCategory(formData)
      }
      onSuccess()
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Nome</Label>
        <Input id="name" name="name" defaultValue={category?.name} placeholder="Ex: Freelance" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="icon">Ícone (emoji)</Label>
        <Input id="icon" name="icon" defaultValue={category?.icon ?? ''} placeholder="Ex: 🚀" maxLength={4} />
      </div>

      <div className="space-y-2">
        <Label>Cor</Label>
        <div className="flex gap-2 flex-wrap">
          {PRESET_COLORS.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className={`w-8 h-8 rounded-full border-2 transition-transform ${
                color === c ? 'border-foreground scale-110' : 'border-transparent'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        <div className="flex items-center gap-2 mt-2">
          <input
            type="color"
            value={color}
            onChange={e => setColor(e.target.value)}
            className="w-8 h-8 rounded cursor-pointer border"
          />
          <span className="text-xs text-muted-foreground">Ou escolha uma cor personalizada</span>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onSuccess}>Cancelar</Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Salvando...' : category ? 'Salvar' : 'Criar categoria'}
        </Button>
      </div>
    </form>
  )
}

export function CategoryManager({ userCategories, defaultCategories }: CategoryManagerProps) {
  const [isPending, startTransition] = useTransition()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)

  function handleDelete(id: string) {
    if (!confirm('Excluir esta categoria? As tarefas associadas ficarão sem categoria.')) return
    startTransition(() => deleteCategory(id))
  }

  return (
    <div className="space-y-8">
      {/* Categorias do usuario */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Minhas categorias</CardTitle>
          <Button size="sm" variant="outline" className="gap-2" onClick={() => { setEditing(null); setOpen(true) }}>
            <Plus size={14} />
            Nova
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {userCategories.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Nenhuma categoria personalizada ainda.
            </p>
          ) : (
            userCategories.map(cat => (
              <div key={cat.id} className="flex items-center gap-3 p-3 rounded-lg border group">
                <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                <span className="text-sm flex-1">
                  {cat.icon && <span className="mr-1">{cat.icon}</span>}
                  {cat.name}
                </span>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => { setEditing(cat); setOpen(true) }}
                  >
                    <Pencil size={13} />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={() => handleDelete(cat.id)}
                    disabled={isPending}
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Categorias padrao */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Categorias padrão do sistema</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {defaultCategories.map(cat => (
            <div key={cat.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/40">
              <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
              <span className="text-sm">
                {cat.icon && <span className="mr-1">{cat.icon}</span>}
                {cat.name}
              </span>
              <span className="text-xs text-muted-foreground ml-auto">Padrão</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Dialog form */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar categoria' : 'Nova categoria'}</DialogTitle>
          </DialogHeader>
          <CategoryForm
            category={editing ?? undefined}
            onSuccess={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
