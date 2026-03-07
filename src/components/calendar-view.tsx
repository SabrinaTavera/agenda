'use client'

import { useState, useEffect, useTransition } from 'react'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, getDay, addMonths, subMonths } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { TaskForm } from '@/components/task-form'
import { TaskCard } from '@/components/task-card'
import { createClient } from '@/lib/supabase/client'
import { occursOnDate } from '@/lib/recurrence'
import type { Database } from '@/lib/supabase/database.types'

type Task = Database['public']['Tables']['tasks']['Row'] & {
  categories?: { id: string; name: string; color: string; icon: string | null } | null
}
type Category = Database['public']['Tables']['categories']['Row']

const WEEK_DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

interface CalendarViewProps {
  categories: Category[]
}

export function CalendarView({ categories }: CalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [tasks, setTasks] = useState<Task[]>([])
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [dayModalDate, setDayModalDate] = useState<string | null>(null)
  const [newTaskDate, setNewTaskDate] = useState<string | null>(null)
  const [newTaskOpen, setNewTaskOpen] = useState(false)

  async function loadTasks(date: Date) {
    const supabase = createClient()
    const start = format(startOfMonth(date), 'yyyy-MM-dd')
    const end = format(endOfMonth(date), 'yyyy-MM-dd')

    // Busca tarefas do mes + tarefas recorrentes que começaram antes
    const [{ data: monthTasks }, { data: recurringTasks }] = await Promise.all([
      supabase
        .from('tasks')
        .select('*, categories(id, name, color, icon)')
        .gte('task_date', start)
        .lte('task_date', end)
        .order('created_at'),
      supabase
        .from('tasks')
        .select('*, categories(id, name, color, icon)')
        .not('recurrence', 'is', null)
        .lt('task_date', start)
        .order('created_at'),
    ])

    setTasks([...((monthTasks as Task[]) ?? []), ...((recurringTasks as Task[]) ?? [])])
  }

  useEffect(() => {
    loadTasks(currentMonth)
  }, [currentMonth])

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  })

  const startPadding = getDay(startOfMonth(currentMonth))

  function getTasksForDay(date: Date): Task[] {
    const dateStr = format(date, 'yyyy-MM-dd')
    return tasks.filter(t => {
      if (t.task_date === dateStr) return true
      if (t.recurrence && t.task_date) return occursOnDate(t.task_date, t.recurrence, date)
      return false
    })
  }

  function handleDayClick(date: Date) {
    setSelectedDate(format(date, 'yyyy-MM-dd'))
  }

  function handleNewTask(dateStr: string) {
    setNewTaskDate(dateStr)
    setNewTaskOpen(true)
  }

  const selectedTasks = selectedDate
    ? tasks.filter(t => {
        if (t.task_date === selectedDate) return true
        const d = new Date(selectedDate + 'T12:00:00')
        if (t.recurrence && t.task_date) return occursOnDate(t.task_date, t.recurrence, d)
        return false
      })
    : []

  return (
    <div className="space-y-6">
      {/* Header do calendario */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold capitalize">
          {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
        </h2>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={() => setCurrentMonth(m => subMonths(m, 1))}>
            <ChevronLeft size={16} />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCurrentMonth(new Date())}>
            Hoje
          </Button>
          <Button variant="outline" size="icon" onClick={() => setCurrentMonth(m => addMonths(m, 1))}>
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      {/* Grid do calendario */}
      <div className="border rounded-xl overflow-hidden">
        {/* Cabecalho dias da semana */}
        <div className="grid grid-cols-7 bg-muted/50">
          {WEEK_DAYS.map(day => (
            <div key={day} className="text-center text-xs font-medium text-muted-foreground py-3">
              {day}
            </div>
          ))}
        </div>

        {/* Celulas dos dias */}
        <div className="grid grid-cols-7 border-t">
          {/* Padding inicial */}
          {Array.from({ length: startPadding }).map((_, i) => (
            <div key={`pad-${i}`} className="min-h-[90px] border-b border-r bg-muted/20" />
          ))}

          {days.map(day => {
            const dayTasks = getTasksForDay(day)
            const dateStr = format(day, 'yyyy-MM-dd')
            const isSelected = selectedDate === dateStr
            const todayFlag = isToday(day)

            return (
              <div
                key={dateStr}
                className={`min-h-[90px] border-b border-r p-1.5 cursor-pointer transition-colors ${
                  isSelected ? 'bg-primary/5 ring-1 ring-inset ring-primary' : 'hover:bg-muted/30'
                }`}
                onClick={() => handleDayClick(day)}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full ${
                      todayFlag ? 'bg-primary text-primary-foreground' : 'text-foreground'
                    }`}
                  >
                    {format(day, 'd')}
                  </span>
                </div>

                <div className="space-y-0.5">
                  {dayTasks.slice(0, 3).map(task => (
                    <div
                      key={task.id}
                      className="text-xs px-1.5 py-0.5 rounded truncate"
                      style={{
                        backgroundColor: (task.categories?.color ?? '#6366f1') + '25',
                        color: task.categories?.color ?? '#6366f1',
                        textDecoration: task.status === 'concluida' ? 'line-through' : undefined,
                      }}
                    >
                      {task.title}
                    </div>
                  ))}
                  {dayTasks.length > 3 && (
                    <button
                      className="text-xs text-primary hover:underline px-1 font-medium w-full text-left"
                      onClick={e => { e.stopPropagation(); setDayModalDate(dateStr) }}
                    >
                      +{dayTasks.length - 3} mais
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Painel lateral do dia selecionado */}
      {selectedDate && (
        <div className="border rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">
              {format(new Date(selectedDate + 'T12:00:00'), "EEEE, d 'de' MMMM", { locale: ptBR })}
            </h3>
            <Button size="sm" variant="outline" className="gap-2" onClick={() => handleNewTask(selectedDate)}>
              <Plus size={14} />
              Adicionar
            </Button>
          </div>

          {selectedTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Nenhuma tarefa neste dia.
            </p>
          ) : (
            <div className="space-y-2">
              {selectedTasks.map(task => (
                <TaskCard key={task.id} task={task} categories={categories} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal de detalhe do dia ("+N mais") */}
      <Dialog open={!!dayModalDate} onOpenChange={open => !open && setDayModalDate(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {dayModalDate && format(new Date(dayModalDate + 'T12:00:00'), "EEEE, d 'de' MMMM", { locale: ptBR })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
            {dayModalDate && tasks
              .filter(t => {
                if (t.task_date === dayModalDate) return true
                const d = new Date(dayModalDate + 'T12:00:00')
                if (t.recurrence && t.task_date) return occursOnDate(t.task_date, t.recurrence, d)
                return false
              })
              .map(task => (
                <TaskCard key={task.id} task={task} categories={categories} />
              ))
            }
          </div>
          <div className="flex justify-end pt-2 border-t">
            <Button size="sm" variant="outline" className="gap-2" onClick={() => { setDayModalDate(null); handleNewTask(dayModalDate!) }}>
              <Plus size={14} />
              Adicionar tarefa
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog nova tarefa */}
      <Dialog open={newTaskOpen} onOpenChange={setNewTaskOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Nova tarefa</DialogTitle>
          </DialogHeader>
          <TaskForm
            categories={categories}
            defaultDate={newTaskDate ?? undefined}
            onSuccess={() => {
              setNewTaskOpen(false)
              loadTasks(currentMonth)
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
