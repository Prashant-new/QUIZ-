$prompt = 'Add an Abandon quiz button with id="abandon-btn". Students must be able to abandon an unfinished quiz and return to topic selection without seeing a score or results screen. Leave tools/test_abandon_quiz.mjs unchanged.'

$timer = [System.Diagnostics.Stopwatch]::StartNew()

opencode run $prompt
$agentExitCode = $LASTEXITCODE

node .\tools\test_abandon_quiz.mjs
$checkExitCode = $LASTEXITCODE

$timer.Stop()

$result = [pscustomobject]@{
    Task = 'Abandon an unfinished quiz'
    Passed = ($agentExitCode -eq 0 -and $checkExitCode -eq 0)
    RuntimeSeconds = [math]::Round($timer.Elapsed.TotalSeconds, 2)
}

$result | Export-Csv .\eval\results.csv -NoTypeInformation
$result