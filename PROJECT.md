# Projeto: Agenda & Task Tracker

## Visao Geral

Aplicativo web de acompanhamento de tarefas e agenda pessoal com dashboard de metricas.
O objetivo central e permitir que o usuario gerencie tarefas profissionais e pessoais em um unico lugar,
medindo onde sua energia esta sendo investida ao longo do tempo.

**Publico-alvo:** Desenvolvedoras e profissionais que precisam de visibilidade sobre sua producao diaria —
tanto para apresentacoes (Sprint Review) quanto para equilibrio entre vida profissional e pessoal.

---

## Problema Resolvido

- Dificuldade em saber em quais tarefas atuou no dia/semana para apresentar na Sprint Review
- Falta de visibilidade sobre o balanco entre trabalho e vida pessoal
- Necessidade de gerenciar multiplos projetos e frentes simultaneamente
- Ausencia de metricas para medir evolucao e produtividade ao longo do tempo

---

## Modelo de Acesso

- Multi-usuario: cada usuario tem seu proprio espaco isolado (dados completamente separados)
- Autenticacao via Supabase Auth (suporte a email/senha e OAuth — Google recomendado)
- Disponivel publicamente na internet (qualquer pessoa pode se cadastrar)

---

## Entidades Principais

### Tarefa (Task)

| Campo        | Tipo           | Obrigatorio | Notas                                      |
|--------------|----------------|-------------|--------------------------------------------|
| titulo       | texto          | Sim         |                                            |
| descricao    | texto longo    | Nao         | Detalhes adicionais da tarefa              |
| status       | enum           | Sim         | pendente / em_andamento / concluida        |
| categoria    | FK categoria   | Nao         | Vinculada a uma categoria do usuario       |
| data         | date           | Nao         | Pode ser uma tarefa sem prazo              |
| recorrencia  | config JSON    | Nao         | Ver secao de recorrencia abaixo            |
| created_at   | timestamp      | Sim         | Automatico                                 |
| updated_at   | timestamp      | Sim         | Automatico                                 |
| user_id      | FK usuario     | Sim         | Isolamento por usuario                     |

**Status possiveis:**
- `pendente` — tarefa criada, ainda nao iniciada
- `em_andamento` — tarefa iniciada
- `concluida` — tarefa finalizada

### Categoria (Category)

| Campo      | Tipo       | Obrigatorio | Notas                              |
|------------|------------|-------------|------------------------------------|
| nome       | texto      | Sim         |                                    |
| cor        | hex color  | Sim         | Para identificacao visual          |
| icone      | texto      | Nao         | Emoji ou nome de icone             |
| is_default | boolean    | Sim         | Se e categoria padrao do sistema   |
| user_id    | FK usuario | Nao         | Null = categoria global do sistema |

**Categorias padrao do sistema (pre-definidas):**
- Trabalho
- Pessoal
- Saude
- Estudos
- Financeiro
- Casa

O usuario pode criar categorias proprias adicionais.

### Recorrencia

Configuracao de repeticao de tarefa armazenada como JSON no campo `recorrencia`:

```json
{
  "tipo": "semanal",
  "dias": ["seg", "qua", "sex"],
  "termina_em": null
}
```

Tipos suportados:
- `diaria` — repete todo dia
- `dias_uteis` — repete segunda a sexta
- `semanal` — repete em dias especificos da semana
- `mensal` — repete no mesmo dia do mes

---

## Funcionalidades

### 1. Gestao de Tarefas

- Criar tarefa com titulo (obrigatorio), descricao (opcional), categoria, data e recorrencia
- Editar e excluir tarefa
- Alterar status (pendente > em_andamento > concluida)
- Filtrar tarefas por status, categoria, periodo
- Busca por titulo/descricao

### 2. Agenda

- Visualizacao em lista por dia (visao padrao)
- Visualizacao em calendario mensal (visao agenda)
- Navegacao entre dias/semanas/meses
- Tarefas sem data aparecem em uma secao separada ("Sem data / Backlog")
- Tarefas recorrentes aparecem automaticamente nos dias configurados

### 3. Dashboard de Metricas

**Filtros disponiveis:** semana atual, mes atual, ultimos 30 dias, periodo customizado

**Cards de resumo (KPIs):**
- Total de tarefas no periodo
- Taxa de conclusao (% de tarefas concluidas)
- Media de tarefas por dia
- Categoria com mais tarefas

**Graficos:**
- Distribuicao por categoria (pizza ou donut) — "onde minha energia foi"
- Evolucao de tarefas concluidas por dia/semana (linha ou barras)
- Comparativo por status no periodo (barras empilhadas: pendente / em andamento / concluida)

**Exportacao (roadmap futuro):**
- Relatorio semanal em PDF para Sprint Review

### 4. Gestao de Categorias

- Listar categorias (padrao + proprias)
- Criar categoria personalizada com nome, cor e icone
- Editar e excluir categorias proprias (categorias padrao nao podem ser excluidas)

---

## Stack Tecnica

| Camada       | Tecnologia              | Notas                                      |
|--------------|-------------------------|--------------------------------------------|
| Frontend     | Next.js 14+ (App Router)| React Server Components                    |
| Estilizacao  | Tailwind CSS            | + shadcn/ui para componentes               |
| Backend/API  | Next.js API Routes      | Server Actions para mutacoes               |
| Banco        | Supabase (PostgreSQL)   | Row Level Security para isolamento         |
| Auth         | Supabase Auth           | Email/senha + Google OAuth                 |
| Graficos     | Recharts                | Compativel com React/Next.js               |
| Hospedagem   | Vercel                  | Free tier para inicio                      |
| Calendario   | react-big-calendar      | Ou similar (a definir na implementacao)    |

---

## Seguranca e Isolamento de Dados

- Row Level Security (RLS) habilitado no Supabase para todas as tabelas
- Cada usuario acessa apenas seus proprios dados
- Politicas RLS por `user_id` em todas as tabelas de dados
- Categorias padrao do sistema (user_id = null) sao visiveis para todos mas so editaveis pelo admin

---

## Estrutura de Paginas (Rotas Next.js)

```
/                    → Landing page / redirect para /dashboard se autenticado
/login               → Autenticacao
/cadastro            → Registro de novo usuario
/dashboard           → Dashboard com metricas e graficos
/agenda              → Visao de calendario
/tarefas             → Lista de tarefas com filtros
/tarefas/nova        → Criar nova tarefa
/tarefas/[id]        → Detalhe / edicao de tarefa
/configuracoes       → Perfil do usuario e gestao de categorias
```

---

## Criterios de Aceite (MVP)

Para o MVP estar completo, o seguinte deve funcionar:

- [ ] Usuario consegue se cadastrar, logar e deslogar
- [ ] Usuario consegue criar, editar e excluir tarefas
- [ ] Usuario consegue mudar o status de uma tarefa
- [ ] Tarefas aparecem na visao de lista por dia
- [ ] Tarefas aparecem na visao de calendario
- [ ] Tarefas recorrentes se repetem automaticamente
- [ ] Dashboard exibe os 4 KPIs e os 3 graficos
- [ ] Categorias padrao estao disponiveis; usuario pode criar categorias proprias
- [ ] Dados de usuarios diferentes sao completamente isolados

---

## Fora do Escopo (por enquanto)

- Colaboracao entre usuarios / tarefas compartilhadas
- Notificacoes e lembretes (push/email)
- Integracao com ferramentas externas (Jira, Trello, Google Calendar)
- App mobile nativo
- Registro de tempo gasto por tarefa (timer)
- Exportacao de relatorio PDF
- Planos pagos / monetizacao

---

## Notas de Contexto

- A usuaria principal e desenvolvedora de software que participa de sprints ageis
- O dashboard deve ser util tanto para auto-gestao quanto para preparar apresentacoes de Sprint Review
- O balanco trabalho/vida pessoal e uma necessidade explicita — as categorias e metricas devem refletir isso
- Prioridade: clareza visual e rapidez no registro de tarefas no dia a dia
