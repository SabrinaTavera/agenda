export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type TaskStatus = 'pendente' | 'em_andamento' | 'concluida'

export type RecurrenceType = 'diaria' | 'dias_uteis' | 'semanal' | 'mensal'

export interface Recurrence {
  tipo: RecurrenceType
  dias?: string[]
  termina_em?: string | null
}

export interface Database {
  public: {
    Tables: {
      categories: {
        Row: {
          id: string
          user_id: string | null
          name: string
          color: string
          icon: string | null
          is_default: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          name: string
          color?: string
          icon?: string | null
          is_default?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          name?: string
          color?: string
          icon?: string | null
          is_default?: boolean
          created_at?: string
        }
      }
      tasks: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          status: TaskStatus
          category_id: string | null
          task_date: string | null
          recurrence: Recurrence | null
          parent_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          status?: TaskStatus
          category_id?: string | null
          task_date?: string | null
          recurrence?: Recurrence | null
          parent_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          status?: TaskStatus
          category_id?: string | null
          task_date?: string | null
          recurrence?: Recurrence | null
          parent_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
