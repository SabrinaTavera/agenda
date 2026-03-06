'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/lib/supabase/database.types'

type Category = Database['public']['Tables']['categories']['Row']

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from('categories')
    .select('*')
    .or(`user_id.is.null,user_id.eq.${user.id}`)
    .order('is_default', { ascending: false })
    .order('name')

  return data ?? []
}

export async function createCategory(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autorizado')

  const name = formData.get('name') as string
  const color = formData.get('color') as string
  const icon = formData.get('icon') as string | null

  await supabase.from('categories').insert({
    user_id: user.id,
    name,
    color: color || '#6366f1',
    icon: icon || null,
    is_default: false,
  })

  revalidatePath('/configuracoes')
  revalidatePath('/tarefas')
}

export async function updateCategory(id: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autorizado')

  await supabase
    .from('categories')
    .update({
      name: formData.get('name') as string,
      color: formData.get('color') as string,
      icon: formData.get('icon') as string | null,
    })
    .eq('id', id)
    .eq('user_id', user.id)

  revalidatePath('/configuracoes')
  revalidatePath('/tarefas')
}

export async function deleteCategory(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autorizado')

  await supabase
    .from('categories')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  revalidatePath('/configuracoes')
  revalidatePath('/tarefas')
}
