# AGENTS.md - Protocolo de Execução Autônoma

1. **Ambiente Windows PowerShell 5.1:**
   - NUNCA use `&&` para encadear comandos no terminal (use `;` ou comandos separados).
   - NUNCA use ferramentas de Web Search / busca na internet.
   - As dependências do `package.json` JÁ ESTÃO INSTALADAS. Não altere versões no `package.json` a menos que instale via `npm install <pacote>`.
2. **Fonte Única:** Leia `docs/PLAN.md` e `docs/HANDOFF.md` antes de codar.
3. **Escopo Estrito:** Execute APENAS a tarefa solicitada. Não pergunte nada ao usuário.
4. **Regra de Fila (`docs/TASKS.md`):**
   - **BUILDER:** Ao concluir uma tarefa, REMOVA a linha de `## PENDENTE` e COLE-A abaixo de `## REVISAO_QA` trocando `[ ]` por `[~]`.
   - **QA:** Rode `npx tsc --noEmit` e depois `npm run build`. Se passar, REMOVA a linha de `## REVISAO_QA`, COLE-A abaixo de `## CONCLUIDO` trocando `[~]` por `[x]` e rode `git add .` e `git commit -m "feat: concluir tarefa"`. Se falhar, corrija o código até compilar.
