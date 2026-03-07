import { getTasks } from '@/lib/actions/tasks'
import { getCategories } from '@/lib/actions/categories'
import { KanbanBoard } from '@/components/kanban-board'
import { NewTaskButton } from '@/components/new-task-button'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export default async function TarefasPage() {
  const today = format(new Date(), 'yyyy-MM-dd')

  const [tasks, categories] = await Promise.all([
    getTasks(),
    getCategories(),
  ])

  return (
    <div className="p-6 flex flex-col gap-6 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tarefas</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
          </p>
        </div>
        <NewTaskButton categories={categories} defaultDate={today} />
      </div>

      <KanbanBoard tasks={tasks} categories={categories} />
    </div>
  )
}
