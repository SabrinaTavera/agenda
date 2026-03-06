'use client'

import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  LineChart, Line,
} from 'recharts'
import type { Database } from '@/lib/supabase/database.types'

type Task = Database['public']['Tables']['tasks']['Row'] & {
  categories?: { id: string; name: string; color: string; icon: string | null } | null
}

interface DashboardChartsProps {
  tasks: Task[]
}

export function DashboardCharts({ tasks }: DashboardChartsProps) {
  // --- Distribuicao por categoria ---
  const categoryMap = new Map<string, { name: string; color: string; total: number; concluidas: number }>()

  tasks.forEach(task => {
    const key = task.category_id ?? 'sem-categoria'
    const name = task.categories?.name ?? 'Sem categoria'
    const color = task.categories?.color ?? '#94a3b8'

    const entry = categoryMap.get(key) ?? { name, color, total: 0, concluidas: 0 }
    entry.total += 1
    if (task.status === 'concluida') entry.concluidas += 1
    categoryMap.set(key, entry)
  })

  const categoryData = Array.from(categoryMap.values())

  // --- Evolucao diaria de tarefas concluidas ---
  const dailyMap = new Map<string, { date: string; concluidas: number; total: number }>()

  tasks.forEach(task => {
    if (!task.task_date) return
    const entry = dailyMap.get(task.task_date) ?? { date: task.task_date, concluidas: 0, total: 0 }
    entry.total += 1
    if (task.status === 'concluida') entry.concluidas += 1
    dailyMap.set(task.task_date, entry)
  })

  const dailyData = Array.from(dailyMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(d => ({
      ...d,
      date: d.date.slice(5), // MM-DD
    }))

  // --- Distribuicao por status ---
  const statusData = [
    { name: 'Pendente', value: tasks.filter(t => t.status === 'pendente').length, color: '#94a3b8' },
    { name: 'Em andamento', value: tasks.filter(t => t.status === 'em_andamento').length, color: '#f59e0b' },
    { name: 'Concluída', value: tasks.filter(t => t.status === 'concluida').length, color: '#22c55e' },
  ].filter(d => d.value > 0)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Distribuicao por categoria */}
      <div className="border rounded-xl p-6 bg-card">
        <h3 className="font-semibold mb-1">Energia por categoria</h3>
        <p className="text-xs text-muted-foreground mb-4">Onde suas tarefas estão concentradas</p>
        {categoryData.length === 0 ? (
          <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">Sem dados</div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={categoryData}
                dataKey="total"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label={({ name, percent }: { name?: string; percent?: number }) => `${name ?? ''} ${((percent ?? 0) * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {categoryData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`${value} tarefas`]} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Distribuicao por status */}
      <div className="border rounded-xl p-6 bg-card">
        <h3 className="font-semibold mb-1">Status das tarefas</h3>
        <p className="text-xs text-muted-foreground mb-4">Proporção por estado no período</p>
        {statusData.length === 0 ? (
          <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">Sem dados</div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={statusData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label={({ percent }: { percent?: number }) => `${((percent ?? 0) * 100).toFixed(0)}%`}
              >
                {statusData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`${value} tarefas`]} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Evolucao diaria */}
      <div className="border rounded-xl p-6 bg-card lg:col-span-2">
        <h3 className="font-semibold mb-1">Evolução diária</h3>
        <p className="text-xs text-muted-foreground mb-4">Total de tarefas vs. concluídas por dia</p>
        {dailyData.length === 0 ? (
          <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">Sem dados para o período</div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dailyData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="total" name="Total" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="concluidas" name="Concluídas" fill="#22c55e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
