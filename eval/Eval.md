## Task 1 - Abandon a quiz in progress

**Prompt for OpenCode**
Add an Abandon quiz action that students can use before they answer every question.
Return them to the topic selection screen without grading the attempt.

**Expected outcome**
The Student can leave an unfinished quiz and return to topic selection without seeing a results screen.

**Automatic check**
Start a quiz with at least two questions, submit the first answer, then click Abandon quiz. Verify that the topic selection screen appears 
and no results screen is shown.

## Task 6 - Retry the same topic

**Prompt for OpenCode**
 Add a Retry same topic button to the results screen with id="retry-topic-btn". Clicking it should start a new quiz with the same topic and question count, show question 1, and clear the previous answers. Keep the existing option to return to topic selection

## Task 7 — Show original question numbers in the review

**Prompt for Opencode**
On the results screen, label each wrong-answer review card with its original question number in the quiz. If a student gets questions 2 and 4 wrong, label those cards Question 2 and Question 4.
Automatic check: Grade a four-question quiz with mistakes on questions 2 and 4. Verify that the two review cards show Question 2 and Question 4, in that order