'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Database, TaskStatus, Recurrence } from '@/lib/supabase/database.types'
import { occursOnDate } from '@/lib/recurrence'

export type TaskWithCategory = Database['public']['Tables']['tasks']['Row'] & {
  categories?: { id: string; name: string; color: string; icon: string | null } | null
}

export async function getTasks(filters?: {
  date?: string
  status?: TaskStatus
  category_id?: string
  no_date?: boolean
}): Promise<TaskWithCategory[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  // Quando filtra por data, busca tarefas da data exata + tarefas recorrentes
  if (filters?.date) {
    const targetDate = new Date(filters.date + 'T12:00:00')

    const [{ data: exactTasks }, { data: recurringTasks }] = await Promise.all([
      supabase
        .from('tasks')
        .select('*, categories(id, name, color, icon)')
        .eq('user_id', user.id)
        .eq('task_date', filters.date)
        .order('created_at', { ascending: false }),
      supabase
        .from('tasks')
        .select('*, categories(id, name, color, icon)')
        .eq('user_id', user.id)
        .not('recurrence', 'is', null)
        .lte('task_date', filters.date)
        .order('created_at', { ascending: false }),
    ])

    const exact = (exactTasks ?? []) as TaskWithCategory[]
    const exactIds = new Set(exact.map(t => t.id))

    const recurring = ((recurringTasks ?? []) as TaskWithCategory[]).filter(task => {
      if (exactIds.has(task.id)) return false
      if (!task.recurrence || !task.task_date) return false
      return occursOnDate(task.task_date, task.recurrence, targetDate)
    })

    return [...exact, ...recurring]
  }

  let query = supabase
    .from('tasks')
    .select('*, categories(id, name, color, icon)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (filters?.no_date) query = query.is('task_date', null)
  if (filters?.status) query = query.eq('status', filters.status)
  if (filters?.category_id) query = query.eq('category_id', filters.category_id)

  const { data } = await query
  return (data ?? []) as TaskWithCategory[]
}

export async function getTasksForDashboard(startDate: string, endDate: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from('tasks')
    .select('*, categories(id, name, color, icon)')
    .eq('user_id', user.id)
    .gte('task_date', startDate)
    .lte('task_date', endDate)
    .order('task_date')

  return data ?? []
}

export async function getTasksForCalendar(year: number, month: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const startDate = `${year}-${String(month).padStart(2, '0')}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const endDate = `${year}-${String(month).padStart(2, '0')}-${lastDay}`

  const { data } = await supabase
    .from('tasks')
    .select('*, categories(id, name, color, icon)')
    .eq('user_id', user.id)
    .gte('task_date', startDate)
    .lte('task_date', endDate)
    .order('task_date')

  return data ?? []
}

export async function createTask(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autorizado')

  const recurrenceRaw = formData.get('recurrence') as string | null
  const recurrence: Recurrence | null = recurrenceRaw ? JSON.parse(recurrenceRaw) : null

  await supabase.from('tasks').insert({
    user_id: user.id,
    title: formData.get('title') as string,
    description: (formData.get('description') as string) || null,
    status: (formData.get('status') as TaskStatus) || 'pendente',
    category_id: (formData.get('category_id') as string) || null,
    task_date: (formData.get('task_date') as string) || null,
    recurrence,
  })

  revalidatePath('/tarefas')
  revalidatePath('/agenda')
  revalidatePath('/dashboard')
}

export async function updateTask(id: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autorizado')

  const recurrenceRaw = formData.get('recurrence') as string | null
  const recurrence: Recurrence | null = recurrenceRaw ? JSON.parse(recurrenceRaw) : null

  await supabase
    .from('tasks')
    .update({
      title: formData.get('title') as string,
      description: (formData.get('description') as string) || null,
      status: formData.get('status') as TaskStatus,
      category_id: (formData.get('category_id') as string) || null,
      task_date: (formData.get('task_date') as string) || null,
      recurrence,
    })
    .eq('id', id)
    .eq('user_id', user.id)

  revalidatePath('/tarefas')
  revalidatePath('/agenda')
  revalidatePath('/dashboard')
}

export async function updateTaskStatus(id: string, status: TaskStatus) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autorizado')

  await supabase
    .from('tasks')
    .update({ status })
    .eq('id', id)
    .eq('user_id', user.id)

  revalidatePath('/tarefas')
  revalidatePath('/agenda')
  revalidatePath('/dashboard')
}

export async function deleteTask(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autorizado')

  await supabase
    .from('tasks')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  revalidatePath('/tarefas')
  revalidatePath('/agenda')
  revalidatePath('/dashboard')
}
