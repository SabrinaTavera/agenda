import { getCategories } from '@/lib/actions/categories'
import { CalendarView } from '@/components/calendar-view'

export default async function AgendaPage() {
  const categories = await getCategories()

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Agenda</h1>
          <p className="text-muted-foreground text-sm mt-1">Visualização em calendário</p>
        </div>
      </div>
      <CalendarView categories={categories} />
    </div>
  )
}
