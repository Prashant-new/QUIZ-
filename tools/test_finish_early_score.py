import sys
import unittest
from pathlib import Path
from unittest.mock import Mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server


class FinishEarlyScoreTest(unittest.TestCase):
    def test_one_answer_and_four_blanks(self):
        for answer, expected_score in [(0, 0), (1, 1)]:
            with self.subTest(answer=answer):
                quiz_id = "early-finish-test"
                server.sessions[quiz_id] = [
                    {
                        "topic": "Test",
                        "question": f"Question {number}",
                        "choices": ["Wrong", "Correct"],
                        "correct_index": 1,
                        "explanation": "The second choice is correct.",
                    }
                    for number in range(1, 6)
                ]

                handler = Mock()
                handler.read_json.return_value = {
                    "quizId": quiz_id,
                    "answers": [answer, None, None, None, None],
                }

                server.QuizHandler.handle_submit(handler)

                handler.send_json.assert_called_once()
                result = handler.send_json.call_args.args[0]
                self.assertEqual(result.get("score"), expected_score, result)
                self.assertEqual(result.get("total"), 5, result)


if __name__ == "__main__":
    unittest.main()