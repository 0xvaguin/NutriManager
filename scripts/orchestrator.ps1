Write-Host "=== ORQUESTRADOR LOCAL (OLLAMA) ===" -ForegroundColor Cyan
$TasksFile = "docs\TASKS.md"
$LocalModel = "ollama/qwen3.5:9b-16k"
while ($true) {
    $content = Get-Content $TasksFile -Raw
    if ($content -match "(?ms)## REVISAO_QA\s+(- \[~\] T\d+\w*[^\r\n]*)") {
        $taskLine = $Matches[1].Trim()
        Write-Host "`n[QA | $LocalModel] $taskLine" -ForegroundColor Yellow
        opencode run -m $LocalModel "Papel QA (leia AGENTS.md). Valide: '$taskLine'. Rode 'npx tsc --noEmit' e 'npm run build' separados. Corrija erros se houver. Ao passar, MOVA a linha de ## REVISAO_QA para ## CONCLUIDO como [x] e rode git add . ; git commit -m `"feat: qa`"."
        Start-Sleep -Seconds 3
        continue
    }
    if ($content -match "(?ms)## PENDENTE\s+(- \[ \] T\d+\w*[^\r\n]*)") {
        $taskLine = $Matches[1].Trim()
        Write-Host "`n[BUILDER | $LocalModel] $taskLine" -ForegroundColor Green
        opencode run -m $LocalModel "Papel BUILDER (leia AGENTS.md). Implemente: '$taskLine'. Consulte docs/PLAN.md apenas na secao desta tarefa. Ao terminar, MOVA esta linha de ## PENDENTE para ## REVISAO_QA como [~] e resuma em 3 linhas no docs/HANDOFF.md."
        Start-Sleep -Seconds 3
        continue
    }
    if ($content -notmatch "- \[ \]" -and $content -notmatch "- \[~\]") { Write-Host "`n=== TODAS AS TAREFAS CONCLUIDAS! ===" -ForegroundColor Magenta; break }
    Start-Sleep -Seconds 5
}
