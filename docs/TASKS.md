# Fila de Tarefas - Projeto Nutri (@nutri.sabrinasander)

## PENDENTE

## EM_ANDAMENTO

## REVISAO_QA

## CONCLUIDO
- [x] T07 | BUILDER | Implementar exportação PDF A4 profissional em src/lib/pdf/export-plan-pdf.ts (jspdf + autotable com cabeçalho @nutri.sabrinasander e toggle de ocultar calorias), rota limpa de impressão /planos/[id]/imprimir, compartilhamento formatado para WhatsApp (wa.me) e página /configuracoes com API /api/perfil
- [x] T06 | BUILDER | Implementar integração Groq API em src/lib/ai/groq.ts com validação Zod e recálculo determinístico TACO nas rotas /api/ia/sugerir-plano e /api/ia/substituir-alimento, conectando no montador /planos/[id] o modal de geração automática de cardápio e o botão de 3 substituições equivalentes por alimento
- [x] T05B | BUILDER | Criar páginas /planos, /planos/novo e montador /planos/[id] com modal de busca TACO proporcional ao vivo e painel sticky de macros
- [x] T05A | BUILDER | Criar rotas API /api/planos (GET, POST) e /api/planos/[id] (GET, PATCH, DELETE) com persistência de refeições e refeicao_itens no Supabase
- [x] T04 | BUILDER | Implementar Dashboard (/dashboard), CRUD completo de pacientes (/pacientes, /pacientes/novo, /pacientes/[id], /pacientes/[id]/editar), registro e histórico de avaliações antropométricas com metas calóricas em tempo real e APIs /api/pacientes, /api/pacientes/[id] e /api/pacientes/[id]/avaliacoes
- [x] T03 | BUILDER | Implementar motor de cálculo nutricional em src/lib/nutrition/calculations.ts (IMC, Mifflin-St Jeor, Harris-Benedict, GET, metas por objetivo, macros g/kg e %, fibra, água, conversão TACO), camada TACO em src/lib/taco/client.ts com dataset curado src/data/taco-fallback.json, APIs /api/taco, /api/taco/[id], /api/calculos/nutricional e página /calculadora
- [x] T01 | BUILDER | Estruturar projeto Next.js (App Router, TS strict, Tailwind v4, Lucide, Zod, Supabase SSR, Groq SDK, jsPDF) na raiz do repositório removendo pastas temporárias, criar .env.example, src/types/database.ts, src/types/nutrition.ts, clientes Supabase (client, server, middleware), design tokens em globals.css e telas base de login e layout shell (@nutri.sabrinasander)
