'use client'

import { useState, useTransition } from 'react'
import { Pencil, Trash2, RefreshCw } from 'lucide-react'
import { updateTaskStatus, deleteTask } from '@/lib/actions/tasks'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TaskForm } from '@/components/task-form'
import type { Database, TaskStatus } from '@/lib/supabase/database.types'
import type { TaskWithCategory } from '@/lib/actions/tasks'

type Task = TaskWithCategory
type Category = Database['public']['Tables']['categories']['Row']

const STATUS_LABELS: Record<TaskStatus, string> = {
  pendente: 'Pendente',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
}

const STATUS_VARIANTS: Record<TaskStatus, 'default' | 'secondary' | 'outline'> = {
  pendente: 'outline',
  em_andamento: 'secondary',
  concluida: 'default',
}

interface TaskCardProps {
  task: Task
  categories: Category[]
}

export function TaskCard({ task, categories }: TaskCardProps) {
  const [isPending, startTransition] = useTransition()
  const [editOpen, setEditOpen] = useState(false)

  function handleStatusChange(status: string) {
    startTransition(() => updateTaskStatus(task.id, status as TaskStatus))
  }

  function handleDelete() {
    if (!confirm('Excluir esta tarefa?')) return
    startTransition(() => deleteTask(task.id))
  }

  return (
    <>
      <div className={`group flex items-start gap-3 p-4 rounded-lg border bg-card transition-opacity ${isPending ? 'opacity-50' : ''}`}>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`font-medium text-sm ${task.status === 'concluida' ? 'line-through text-muted-foreground' : ''}`}>
              {task.title}
            </span>
            {task.recurrence && (
              <RefreshCw size={12} className="text-muted-foreground shrink-0" />
            )}
          </div>

          {task.description && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</p>
          )}

          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {task.categories && (
              <span
                className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{
                  backgroundColor: task.categories.color + '20',
                  color: task.categories.color,
                }}
              >
                {task.categories.icon} {task.categories.name}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Select value={task.status} onValueChange={handleStatusChange} disabled={isPending}>
            <SelectTrigger className="h-7 text-xs w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pendente">Pendente</SelectItem>
              <SelectItem value="em_andamento">Em andamento</SelectItem>
              <SelectItem value="concluida">Concluída</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => setEditOpen(true)}
            >
              <Pencil size={13} />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={handleDelete}
            >
              <Trash2 size={13} />
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar tarefa</DialogTitle>
          </DialogHeader>
          <TaskForm
            task={task}
            categories={categories}
            onSuccess={() => setEditOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
