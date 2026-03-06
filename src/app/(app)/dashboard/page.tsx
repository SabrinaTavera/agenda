import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { createClient } from '@/lib/supabase/server'
import { DashboardCharts } from '@/components/dashboard-charts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle2, ListTodo, TrendingUp, Star } from 'lucide-react'
import { DashboardPeriodFilter } from '@/components/dashboard-period-filter'
import type { Database } from '@/lib/supabase/database.types'

type Period = 'semana' | 'mes' | '30dias'
type Task = Database['public']['Tables']['tasks']['Row'] & {
  categories?: { id: string; name: string; color: string; icon: string | null } | null
}

interface DashboardPageProps {
  searchParams: Promise<{ periodo?: Period }>
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const { periodo = 'semana' } = await searchParams
  const today = new Date()

  let startDate: string
  let endDate: string
  let periodLabel: string

  switch (periodo) {
    case 'mes':
      startDate = format(startOfMonth(today), 'yyyy-MM-dd')
      endDate = format(endOfMonth(today), 'yyyy-MM-dd')
      periodLabel = format(today, 'MMMM yyyy', { locale: ptBR })
      break
    case '30dias':
      startDate = format(subDays(today, 30), 'yyyy-MM-dd')
      endDate = format(today, 'yyyy-MM-dd')
      periodLabel = 'Últimos 30 dias'
      break
    default:
      startDate = format(startOfWeek(today, { locale: ptBR }), 'yyyy-MM-dd')
      endDate = format(endOfWeek(today, { locale: ptBR }), 'yyyy-MM-dd')
      periodLabel = 'Esta semana'
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: tasks } = await supabase
    .from('tasks')
    .select('*, categories(id, name, color, icon)')
    .eq('user_id', user!.id)
    .gte('task_date', startDate)
    .lte('task_date', endDate)

  const allTasks = (tasks ?? []) as Task[]
  const concluidas = allTasks.filter(t => t.status === 'concluida')
  const taxaConclusao = allTasks.length > 0
    ? Math.round((concluidas.length / allTasks.length) * 100)
    : 0

  // Media de tarefas por dia
  const diasComTarefas = new Set(allTasks.map(t => t.task_date).filter(Boolean)).size
  const mediaPorDia = diasComTarefas > 0
    ? (allTasks.length / diasComTarefas).toFixed(1)
    : '0'

  // Categoria com mais tarefas
  const catCount = new Map<string, { name: string; count: number }>()
  allTasks.forEach(t => {
    if (!t.categories) return
    const entry = catCount.get(t.category_id!) ?? { name: t.categories.name, count: 0 }
    entry.count += 1
    catCount.set(t.category_id!, entry)
  })
  const topCategory = Array.from(catCount.values()).sort((a, b) => b.count - a.count)[0]

  const kpis = [
    {
      label: 'Total de tarefas',
      value: allTasks.length,
      sub: periodLabel,
      icon: ListTodo,
      color: 'text-primary',
    },
    {
      label: 'Taxa de conclusão',
      value: `${taxaConclusao}%`,
      sub: `${concluidas.length} de ${allTasks.length} concluídas`,
      icon: CheckCircle2,
      color: 'text-green-500',
    },
    {
      label: 'Média por dia',
      value: mediaPorDia,
      sub: 'tarefas por dia ativo',
      icon: TrendingUp,
      color: 'text-amber-500',
    },
    {
      label: 'Foco principal',
      value: topCategory?.name ?? '—',
      sub: topCategory ? `${topCategory.count} tarefas` : 'Nenhuma categoria',
      icon: Star,
      color: 'text-violet-500',
    },
  ]

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Veja onde sua energia está sendo aplicada
          </p>
        </div>
        <DashboardPeriodFilter current={periodo} />
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {kpis.map(({ label, value, sub, icon: Icon, color }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <Icon size={18} className={color} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{value}</div>
              <p className="text-xs text-muted-foreground mt-1">{sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Graficos */}
      <DashboardCharts tasks={allTasks as any} />
    </div>
  )
}
