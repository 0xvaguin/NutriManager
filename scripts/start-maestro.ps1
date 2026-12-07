Write-Host "Gerando arquitetura mestre com Antigravity (uso único de cota)..." -ForegroundColor Cyan

$PromptMaestro = @"
Leia AGENTS.md e docs/TASKS.md. 
Preencha o arquivo docs/PLAN.md com a arquitetura completa do SaaS nutricional para a nutricionista Sabrina Sander (@nutri.sabrinasander):
- Stack: Next.js App Router, TypeScript, Tailwind CSS, Supabase, API TACO e Groq API.
- Schema completo do banco de dados, rotas da aplicação, estrutura de pastas e regras de cálculo nutricional (Harris-Benedict / Mifflin-St Jeor e macros).
- Refine as tarefas em docs/TASKS.md mantendo exatamente o formato '- [ ] T0X | BUILDER | descrição' para que agentes autônomos executem sem perguntar nada.
Não escreva código de aplicação ainda, apenas finalize docs/PLAN.md e docs/TASKS.md.
"@

agy --dangerously-skip-permissions -p $PromptMaestro
Write-Host "Plano gerado! Agora rode .\scripts\orchestrator.ps1 para execução 100% gratuita." -ForegroundColor Green