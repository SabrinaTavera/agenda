'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

type Period = 'semana' | 'mes' | '30dias'

interface DashboardPeriodFilterProps {
  current: Period
}

export function DashboardPeriodFilter({ current }: DashboardPeriodFilterProps) {
  const router = useRouter()

  function handleChange(value: string) {
    router.push(`/dashboard?periodo=${value}`)
  }

  return (
    <Tabs value={current} onValueChange={handleChange}>
      <TabsList>
        <TabsTrigger value="semana">Semana</TabsTrigger>
        <TabsTrigger value="mes">Mês</TabsTrigger>
        <TabsTrigger value="30dias">30 dias</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}
