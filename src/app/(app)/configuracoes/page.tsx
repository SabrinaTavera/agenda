import { getCategories } from '@/lib/actions/categories'
import { CategoryManager } from '@/components/category-manager'

export default async function ConfiguracoesPage() {
  const categories = await getCategories()
  const userCategories = categories.filter(c => !c.is_default)
  const defaultCategories = categories.filter(c => c.is_default)

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Configurações</h1>
        <p className="text-muted-foreground text-sm mt-1">Gerencie suas categorias</p>
      </div>

      <CategoryManager
        userCategories={userCategories}
        defaultCategories={defaultCategories}
      />
    </div>
  )
}
