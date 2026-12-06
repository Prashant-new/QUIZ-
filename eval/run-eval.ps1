param(
    [Parameter(Mandatory = $true)]
    [string]$QuizZip
)

$ErrorActionPreference = 'Stop'
$QuizZip = (Resolve-Path -LiteralPath $QuizZip).Path
$sharedRepo = Split-Path -Parent $PSScriptRoot



$tasks = @(
    @{
        Name = 'Task 1 - Abandon quiz'
        Test = 'test_abandon_quiz.mjs'
        Prompt = 'Add an Abandon quiz button with id="abandon-btn". Students must be able to abandon an unfinished quiz and return to topic selection without seeing a score or results screen.'
    },
    @{
        Name = 'Task 2 - Hide topic counts'
        Test = 'test_hide_topic_counts.mjs'
        Prompt = 'Remove the question-count text from each topic button on the topic selection screen. Keep topic names, topic selection, and the separate quiz-length control working as before.'
    },

     @{
        Name = 'Task 3 - Finish an incomplete quiz'
        Test = 'test_finish_early.mjs'
        ScoreTest = 'test_finish_early_score.py'
        Prompt = 'Add a separate Finish quiz button with id="finish-early-btn" so students can submit an unfinished quiz. Count each unanswered question as incorrect and include         everyquestion              	in the total. Preserve the existing Next button behavior.'
   },

   @{
       Name = 'Task 4 - Show answered-question progress'
       Test = 'test_answered_progress.mjs'
       Prompt = 'Update the existing quiz progress bar to show the percentage of questions answered. Start at 0%. Update the bar immediately when a student selects an answer. Moving with    Next or Back must preserve the percentage. Changing an existing answer must count that question only once.'
},

   @{
    Name = 'Task 5 - Show scores by topic'
    Test = 'test_topic_scoreboard.mjs'
    ScoreTest = 'test_topic_scores.py'
    Prompt = 'For an All topics quiz, keep the overall score and show a score for every topic in the attempt, including topics with zero correct answers. In the submission response, add           topicScores keyed by topic label, with numeric score and total fields for each topic. On the results screen, render each topic and its score in a section with id="topic-scores", using labels such as Python: 2/2 and Git: 0/2.'
},

    @{
    Name = 'Task 6 - Retry the same topic'
    Test = 'test_retry_topic.mjs'
    Prompt = 'Add a Retry same topic button to the results screen with id="retry-topic-btn". Clicking it must request a new quiz with the same topic and question count, show question 1,        and clear the previous answers. Keep the existing option to return to topic selection.'
},

   @{
    Name = 'Task 7 - Show original question numbers in the review'
    Test = 'test_review_question_labels.mjs'
    ScoreTest = 'test_review_question_numbers.py'
    Prompt = 'Include a numeric questionNumber in each wrong-answer review item, using its original one-based position in the quiz. Keep review items in quiz order. On the results screen, label each review card with that number. For mistakes on questions 2 and 4, show Question 2 and Question 4 on the respective cards.'
},

    @{
    Name = 'Task 8 - Confirm before submitting'
    Test = 'test_confirm_finish.mjs'
    Prompt = 'Use window.confirm() when a student clicks Finish quiz after answering every question. If they cancel, keep them on the last question with their answer selected and do not submit. If they confirm, submit the quiz once.'
}

)

$results = foreach ($task in $tasks) {
    $testSource = Join-Path (Join-Path $sharedRepo 'tools') $task.Test

	$runFolder = Join-Path ([System.IO.Path]::GetTempPath()) (
    'quiz-eval-' + [guid]::NewGuid().ToString()
)
Expand-Archive -LiteralPath $QuizZip -DestinationPath $runFolder

$quizFolders = @(Get-ChildItem -LiteralPath $runFolder -Recurse -File -Filter 'app.js' |
    Where-Object { $_.Directory.Name -eq 'web' } |
    ForEach-Object { $_.Directory.Parent.FullName })

if ($quizFolders.Count -ne 1) {
    throw "Expected one quiz folder with web\app.js in the ZIP. Found $($quizFolders.Count)."
}

Push-Location -LiteralPath $quizFolders[0]
        try {
        $timer = [System.Diagnostics.Stopwatch]::StartNew()
        $agentOutput = @(opencode run --format json $task.Prompt)
        $agentExitCode = $LASTEXITCODE

        $tokenSteps = @(
            foreach ($line in $agentOutput) {
               $jsonLine = ([string]$line).Trim()
                if (!$jsonLine.StartsWith('{') -or !$jsonLine.EndsWith('}')) {
                    continue
                }

                try {
                    $event = ConvertFrom-Json -InputObject $jsonLine -ErrorAction Stop
                } catch {
                    continue
                }
                if ($event.type -eq 'step_finish' -and $null -ne $event.part.tokens) {
                    $event.part.tokens
                }
            }
        )

        $inputTokens = $null
        $outputTokens = $null
        if ($tokenSteps.Count -gt 0) {
            $inputTokens = ($tokenSteps | Measure-Object -Property input -Sum).Sum
            $outputTokens = ($tokenSteps | Measure-Object -Property output -Sum).Sum
        } else {
            Write-Warning "No token data captured for $($task.Name)"
        }

        New-Item -ItemType Directory -Path .\tools -Force | Out-Null
        $testPath = Join-Path .\tools $task.Test
        Copy-Item -LiteralPath $testSource -Destination $testPath
        node $testPath | Out-Host
        $checkExitCode = $LASTEXITCODE
	if ($task.ContainsKey('ScoreTest')) {
            $scoreSource = Join-Path (Join-Path $sharedRepo 'tools') $task.ScoreTest
            $scorePath = Join-Path .\tools $task.ScoreTest
            Copy-Item -LiteralPath $scoreSource -Destination $scorePath

            python $scorePath
            $scoreExitCode = $LASTEXITCODE
       if ($scoreExitCode -ne 0) {
           $checkExitCode = $scoreExitCode
       }
}
        $timer.Stop()

        [pscustomobject]@{
            Task = $task.Name
            Passed = ($agentExitCode -eq 0 -and $checkExitCode -eq 0)
            RuntimeSeconds = [math]::Round($timer.Elapsed.TotalSeconds, 2)
            InputTokens = $inputTokens
            OutputTokens = $outputTokens
        }
    }
    finally {
        Pop-Location
    }
}

$results | Export-Csv (Join-Path $PSScriptRoot 'results.csv') -NoTypeInformation
$results | Format-Table -AutoSize