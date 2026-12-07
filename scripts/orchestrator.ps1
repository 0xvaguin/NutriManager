$TasksFile = "docs\TASKS.md"
$Model = "opencode/deepseek-v4.1-flash-free"

Write-Host "=== ORQUESTRADOR PROJETO NUTRI INICIADO ($Model) ===" -ForegroundColor Cyan

while ($true) {
    $content = Get-Content $TasksFile -Raw

    # 1. Prioridade: REVISAO_QA
    if ($content -match "(?ms)## REVISAO_QA\s+(- \[~\] T\d+[^\r\n]*)") {
        $taskLine = $Matches[1].Trim()
        Write-Host "[QA] Validando build: $taskLine" -ForegroundColor Yellow

        opencode run -m $Model "Papel QA (leia AGENTS.md). Valide: '$taskLine'. Rode 'npx tsc --noEmit' e 'npm run build' separados (sem &&). Se der erro, corrija os arquivos. Quando passar 100%, mova a linha para ## CONCLUIDO como [x] e faça commit git."
        
        Start-Sleep -Seconds 5
        continue
    }

    # 2. Próxima tarefa PENDENTE
    if ($content -match "(?ms)## PENDENTE\s+(- \[ \] T\d+[^\r\n]*)") {
        $taskLine = $Matches[1].Trim()
        Write-Host "[BUILDER] Executando: $taskLine" -ForegroundColor Green

        opencode run -m $Model "Papel BUILDER (leia AGENTS.md e docs/PLAN.md). Implemente completamente: '$taskLine'. Não use && nem Web Search. Ao terminar, MOVA esta linha da seção ## PENDENTE para baixo de ## REVISAO_QA trocando [ ] por [~], e registre o resumo em docs/HANDOFF.md."

        Start-Sleep -Seconds 5
        continue
    }

    if ($content -notmatch "- \[ \]" -and $content -notmatch "- \[~\]") {
        Write-Host "=== TODAS AS TAREFAS CONCLUIDAS! ===" -ForegroundColor Magenta
        break
    }

    Start-Sleep -Seconds 10
}
