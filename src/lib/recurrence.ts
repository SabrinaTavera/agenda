import { parseISO, getDay, isBefore, isAfter, isSameDay } from 'date-fns'
import type { Recurrence } from '@/lib/supabase/database.types'

const DAY_MAP: Record<string, number> = {
  dom: 0, seg: 1, ter: 2, qua: 3, qui: 4, sex: 5, sab: 6,
}

export function occursOnDate(taskDate: string, recurrence: Recurrence, target: Date): boolean {
  const start = parseISO(taskDate)
  const targetDay = new Date(target.getFullYear(), target.getMonth(), target.getDate())
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate())

  if (isBefore(targetDay, startDay)) return false

  if (recurrence.termina_em) {
    const end = parseISO(recurrence.termina_em)
    if (isAfter(targetDay, end)) return false
  }

  const dow = getDay(targetDay)

  switch (recurrence.tipo) {
    case 'diaria':
      return true
    case 'dias_uteis':
      return dow >= 1 && dow <= 5
    case 'semanal':
      return (recurrence.dias ?? []).some(d => DAY_MAP[d] === dow)
    case 'mensal':
      return startDay.getDate() === targetDay.getDate()
    default:
      return false
  }
}
