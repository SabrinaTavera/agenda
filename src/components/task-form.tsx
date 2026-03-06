'use client'

import { useState, useTransition } from 'react'
import { createTask, updateTask } from '@/lib/actions/tasks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Database } from '@/lib/supabase/database.types'

type Task = Database['public']['Tables']['tasks']['Row']
type Category = Database['public']['Tables']['categories']['Row']

interface TaskFormProps {
  task?: Task
  categories: Category[]
  defaultDate?: string
  onSuccess?: () => void
}

const RECURRENCE_OPTIONS = [
  { value: 'none', label: 'Não repete' },
  { value: 'diaria', label: 'Todo dia' },
  { value: 'dias_uteis', label: 'Dias úteis (seg-sex)' },
  { value: 'semanal', label: 'Semanal' },
  { value: 'mensal', label: 'Mensal' },
]

const WEEK_DAYS = [
  { value: 'seg', label: 'Seg' },
  { value: 'ter', label: 'Ter' },
  { value: 'qua', label: 'Qua' },
  { value: 'qui', label: 'Qui' },
  { value: 'sex', label: 'Sex' },
  { value: 'sab', label: 'Sáb' },
  { value: 'dom', label: 'Dom' },
]

export function TaskForm({ task, categories, defaultDate, onSuccess }: TaskFormProps) {
  const [isPending, startTransition] = useTransition()
  const [recurrenceType, setRecurrenceType] = useState<string>(
    task?.recurrence?.tipo ?? 'none'
  )
  const [selectedDays, setSelectedDays] = useState<string[]>(
    task?.recurrence?.dias ?? []
  )

  function toggleDay(day: string) {
    setSelectedDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    )
  }

  function buildRecurrenceJson(): string | null {
    if (recurrenceType === 'none') return null
    return JSON.stringify({
      tipo: recurrenceType,
      dias: recurrenceType === 'semanal' ? selectedDays : undefined,
      termina_em: null,
    })
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    const recurrence = buildRecurrenceJson()
    if (recurrence) formData.set('recurrence', recurrence)
    else formData.delete('recurrence')

    if (formData.get('category_id') === 'none') formData.delete('category_id')

    startTransition(async () => {
      if (task) {
        await updateTask(task.id, formData)
      } else {
        await createTask(formData)
      }
      onSuccess?.()
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Título *</Label>
        <Input
          id="title"
          name="title"
          defaultValue={task?.title}
          placeholder="O que precisa ser feito?"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descrição</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={task?.description ?? ''}
          placeholder="Detalhes opcionais..."
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="task_date">Data</Label>
          <Input
            id="task_date"
            name="task_date"
            type="date"
            defaultValue={task?.task_date ?? defaultDate ?? ''}
          />
        </div>

        <div className="space-y-2">
          <Label>Status</Label>
          <Select name="status" defaultValue={task?.status ?? 'pendente'}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pendente">Pendente</SelectItem>
              <SelectItem value="em_andamento">Em andamento</SelectItem>
              <SelectItem value="concluida">Concluída</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Categoria</Label>
        <Select name="category_id" defaultValue={task?.category_id ?? 'none'}>
          <SelectTrigger>
            <SelectValue placeholder="Sem categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sem categoria</SelectItem>
            {categories.map(cat => (
              <SelectItem key={cat.id} value={cat.id}>
                <span className="flex items-center gap-2">
                  {cat.icon && <span>{cat.icon}</span>}
                  {cat.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Recorrência</Label>
        <Select value={recurrenceType} onValueChange={setRecurrenceType}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RECURRENCE_OPTIONS.map(opt => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {recurrenceType === 'semanal' && (
        <div className="space-y-2">
          <Label>Dias da semana</Label>
          <div className="flex gap-2 flex-wrap">
            {WEEK_DAYS.map(day => (
              <button
                key={day.value}
                type="button"
                onClick={() => toggleDay(day.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                  selectedDays.includes(day.value)
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border text-muted-foreground hover:bg-accent'
                }`}
              >
                {day.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onSuccess}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Salvando...' : task ? 'Salvar alterações' : 'Criar tarefa'}
        </Button>
      </div>
    </form>
  )
}
