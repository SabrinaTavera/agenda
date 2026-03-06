import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Plus } from 'lucide-react'
import { getTasks } from '@/lib/actions/tasks'
import { getCategories } from '@/lib/actions/categories'
import { TaskCard } from '@/components/task-card'
import { NewTaskButton } from '@/components/new-task-button'

export default async function TarefasPage() {
  const today = format(new Date(), 'yyyy-MM-dd')

  const [todayTasks, backlogTasks, categories] = await Promise.all([
    getTasks({ date: today }),
    getTasks({ no_date: true }),
    getCategories(),
  ])

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Tarefas</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
          </p>
        </div>
        <NewTaskButton categories={categories} defaultDate={today} />
      </div>

      <section className="mb-8">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Hoje &mdash; {todayTasks.length} {todayTasks.length === 1 ? 'tarefa' : 'tarefas'}
        </h2>
        {todayTasks.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground border border-dashed rounded-lg">
            <p className="text-sm">Nenhuma tarefa para hoje.</p>
            <p className="text-xs mt-1">Use o botão acima para adicionar.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {todayTasks.map(task => (
              <TaskCard key={task.id} task={task} categories={categories} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Backlog &mdash; sem data &mdash; {backlogTasks.length} {backlogTasks.length === 1 ? 'tarefa' : 'tarefas'}
        </h2>
        {backlogTasks.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground border border-dashed rounded-lg">
            <p className="text-sm">Nenhuma tarefa no backlog.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {backlogTasks.map(task => (
              <TaskCard key={task.id} task={task} categories={categories} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
