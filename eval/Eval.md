## Task 1 - Abandon a quiz in progress

**Prompt for OpenCode**
Add an Abandon quiz action that students can use before they answer every question.
Return them to the topic selection screen without grading the attempt.

**Expected outcome**
The student can leave an unfinished quiz and return to topic selection without seeing a results screen.

**Automated check**
Start a quiz with at least two questions, answer the first question, then click Abandon quiz. Verify that the topic selection screen appears and no results screen is shown.

## Task 2 - Hide topic question counts

**Prompt for OpenCode**
Remove the question-count text from each topic button on the topic selection screen. Keep topic names, topic selection, and the separate quiz-length control working as before.

**Expected outcome**
Topic buttons show topic names only (no question counts), and students can still select a topic and choose a quiz length normally.

**Automated check**
Open the topic selection screen and verify no topic button shows a question count. Select a topic, confirm the quiz-length control still works, and start a quiz successfully.

## Task 3 - Finish an incomplete quiz

**Prompt for OpenCode**
Let students finish an incomplete quiz. Count every unanswered question as incorrect.

**Expected outcome**
If a student answers one question correctly and leaves the other three blank in a four-question quiz, the score is 1 out of 4.

**Automated check**
Start a four-question quiz, answer the first question correctly, click Finish quiz, and verify that the results show 1 out of 4.

## Task 4 - Show answered-question progress

**Prompt for OpenCode**
Update the existing quiz progress bar to show the percentage of questions answered. Start at 0%. Update the bar immediately when a student selects an answer. Moving with Next or Back must preserve the percentage. Changing an existing answer must count that question only once.

**Expected outcome**
The progress bar reflects answered-question percentage (not just current question position), updates on selection, and stays correct when navigating or changing an answer.

**Automated check**
Start a quiz with at least four questions. Confirm progress is 0% initially, increases when an answer is selected, remains the same after Next/Back navigation, and does not increase again when changing an already answered question.

## Task 5 - Show scores by topic

**Prompt for OpenCode**
For an All topics quiz, keep the overall score and show a score for every topic in the attempt, including topics with zero correct answers. In the submission response, add topicScores keyed by topic label, with numeric score and total fields for each topic. On the results screen, render each topic and its score in a section with id="topic-scores", using labels such as Python: 2/2 and Git: 0/2.

**Expected outcome**
After an All topics quiz, results show the overall score plus a per-topic breakdown covering every topic in the attempt, including zero-score topics.

**Automated check**
Complete an All topics quiz with known answers spanning multiple topics. Verify the submission response includes `topicScores` for every attempted topic with numeric `score` and `total`, and the results screen shows a `#topic-scores` section with labels like `Python: 2/2` and `Git: 0/2`.

## Task 6 - Retry the same topic

**Prompt for OpenCode**
Add a Retry same topic button to the results screen with id="retry-topic-btn". Clicking it must request a new quiz with the same topic and question count, show question 1, and clear the previous answers. Keep the existing option to return to topic selection.

**Expected outcome**
From the results screen, students can start a fresh quiz for the same topic and question count, beginning at question 1 with no prior selections.

**Automated check**
Finish a quiz, click `#retry-topic-btn`, and verify a new quiz starts for the same topic and count on question 1 with no answers preselected. Confirm the return-to-topic-selection option still works.

## Task 7 - Show original question numbers in review

**Prompt for OpenCode**
Include a numeric questionNumber in each wrong-answer review item, using its original one-based position in the quiz. Keep review items in quiz order. On the results screen, label each review card with that number. For mistakes on questions 2 and 4, show Question 2 and Question 4 on the respective cards.

**Expected outcome**
Wrong-answer review items include their original quiz question numbers and are displayed in quiz order with labels like `Question 2` and `Question 4`.

**Automated check**
Complete a quiz with wrong answers on questions 2 and 4. Verify each review item in the submission response has the correct numeric `questionNumber`, and the results screen shows review cards labeled `Question 2` and `Question 4` in order.

## Task 8 - Confirm before submitting

**Prompt for OpenCode**
Use window.confirm() when a student clicks Finish quiz after answering every question. If they cancel, keep them on the last question with their answer selected and do not submit. If they confirm, submit the quiz once.

**Expected outcome**
Students get a confirmation prompt before final submission; cancel preserves their place/answer, and confirm submits exactly once.

**Automated check**
On a completed quiz, click Finish quiz and cancel the `window.confirm()` prompt; verify still on last question with answer selected and no results shown. Then click Finish quiz again, confirm, and verify the quiz is submitted once and results are shown.
