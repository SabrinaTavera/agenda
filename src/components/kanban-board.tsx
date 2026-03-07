'use client'

import { useState, useTransition } from 'react'
import { Pencil, Trash2, RefreshCw, Plus } from 'lucide-react'
import { updateTaskStatus, deleteTask } from '@/lib/actions/tasks'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { TaskForm } from '@/components/task-form'
import type { TaskWithCategory } from '@/lib/actions/tasks'
import type { Database, TaskStatus } from '@/lib/supabase/database.types'

type Category = Database['public']['Tables']['categories']['Row']

const COLUMNS: { status: TaskStatus; label: string; headerColor: string; bg: string; border: string }[] = [
  {
    status: 'pendente',
    label: 'A Fazer',
    headerColor: 'text-slate-700 dark:text-slate-300',
    bg: 'bg-slate-50 dark:bg-slate-900/50',
    border: 'border-slate-200 dark:border-slate-700',
  },
  {
    status: 'em_andamento',
    label: 'Em Andamento',
    headerColor: 'text-blue-700 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-950/30',
    border: 'border-blue-200 dark:border-blue-800',
  },
  {
    status: 'concluida',
    label: 'Feito',
    headerColor: 'text-green-700 dark:text-green-400',
    bg: 'bg-green-50 dark:bg-green-950/30',
    border: 'border-green-200 dark:border-green-800',
  },
]

interface KanbanBoardProps {
  tasks: TaskWithCategory[]
  categories: Category[]
}

interface KanbanCardProps {
  task: TaskWithCategory
  categories: Category[]
  onDelete: (id: string) => void
}

function KanbanCard({ task, categories, onDelete }: KanbanCardProps) {
  const [editOpen, setEditOpen] = useState(false)

  function handleDragStart(e: React.DragEvent) {
    e.dataTransfer.setData('taskId', task.id)
    e.dataTransfer.effectAllowed = 'move'
  }

  return (
    <>
      <div
        draggable
        onDragStart={handleDragStart}
        className="group bg-card border rounded-lg p-3 shadow-sm cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow select-none"
      >
        <div className="flex items-start justify-between gap-2">
          <p className={`text-sm font-medium leading-snug flex-1 ${task.status === 'concluida' ? 'line-through text-muted-foreground' : ''}`}>
            {task.title}
            {task.recurrence && <RefreshCw size={11} className="inline ml-1 text-muted-foreground" />}
          </p>
          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setEditOpen(true)}>
              <Pencil size={11} />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6 text-destructive hover:text-destructive"
              onClick={() => onDelete(task.id)}
            >
              <Trash2 size={11} />
            </Button>
          </div>
        </div>

        {task.description && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</p>
        )}

        {task.categories && (
          <span
            className="inline-block text-xs px-2 py-0.5 rounded-full font-medium mt-2"
            style={{
              backgroundColor: task.categories.color + '20',
              color: task.categories.color,
            }}
          >
            {task.categories.icon} {task.categories.name}
          </span>
        )}

        {task.task_date && (
          <p className="text-xs text-muted-foreground mt-1">
            {new Date(task.task_date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
          </p>
        )}
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar tarefa</DialogTitle>
          </DialogHeader>
          <TaskForm task={task} categories={categories} onSuccess={() => setEditOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  )
}

export function KanbanBoard({ tasks: initialTasks, categories }: KanbanBoardProps) {
  const [tasks, setTasks] = useState<TaskWithCategory[]>(initialTasks)
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null)
  const [, startTransition] = useTransition()

  function handleDragOver(e: React.DragEvent, status: TaskStatus) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOver(status)
  }

  function handleDrop(e: React.DragEvent, status: TaskStatus) {
    e.preventDefault()
    setDragOver(null)
    const taskId = e.dataTransfer.getData('taskId')
    const task = tasks.find(t => t.id === taskId)
    if (!task || task.status === status) return

    // optimistic update
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status } : t))

    startTransition(() => updateTaskStatus(taskId, status))
  }

  function handleDelete(id: string) {
    if (!confirm('Excluir esta tarefa?')) return
    setTasks(prev => prev.filter(t => t.id !== id))
    startTransition(() => deleteTask(id))
  }

  return (
    <div className="grid grid-cols-3 gap-4 h-full min-h-[calc(100vh-180px)]">
      {COLUMNS.map(col => {
        const colTasks = tasks.filter(t => t.status === col.status)
        const isOver = dragOver === col.status

        return (
          <div
            key={col.status}
            className={`flex flex-col rounded-xl border-2 transition-colors ${col.bg} ${
              isOver ? 'border-primary/50 ring-2 ring-primary/20' : col.border
            }`}
            onDragOver={e => handleDragOver(e, col.status)}
            onDragLeave={() => setDragOver(null)}
            onDrop={e => handleDrop(e, col.status)}
          >
            {/* Cabeçalho da coluna */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-inherit">
              <div className="flex items-center gap-2">
                <span className={`font-semibold text-sm ${col.headerColor}`}>{col.label}</span>
                <span className="text-xs bg-background border rounded-full px-2 py-0.5 font-medium text-muted-foreground">
                  {colTasks.length}
                </span>
              </div>
            </div>

            {/* Cards */}
            <div className="flex-1 p-3 space-y-2 overflow-y-auto">
              {colTasks.length === 0 && (
                <div className={`h-20 rounded-lg border-2 border-dashed flex items-center justify-center transition-colors ${
                  isOver ? 'border-primary/40 bg-primary/5' : 'border-transparent'
                }`}>
                  {isOver && <p className="text-xs text-primary font-medium">Soltar aqui</p>}
                </div>
              )}
              {colTasks.map(task => (
                <KanbanCard
                  key={task.id}
                  task={task}
                  categories={categories}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
