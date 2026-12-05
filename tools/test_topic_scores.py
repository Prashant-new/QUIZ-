import sys
import unittest
from pathlib import Path
from unittest.mock import Mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server


class TopicScoresTest(unittest.TestCase):
    def test_all_topics_quiz_reports_each_topic(self):
        quiz_id = "topic-scores-test"
        topics = ["Python", "Git", "Python", "Git"]
        server.sessions[quiz_id] = [
            {
                "topic": topic,
                "question": f"Question {number}",
                "choices": ["Wrong", "Correct"],
                "correct_index": 1,
                "explanation": "The second choice is correct.",
            }
            for number, topic in enumerate(topics, start=1)
        ]

        handler = Mock()
        handler.read_json.return_value = {
            "quizId": quiz_id,
            "answers": [1, 0, 1, 0],
        }
        server.QuizHandler.handle_submit(handler)

        handler.send_json.assert_called_once()
        result = handler.send_json.call_args.args[0]
        self.assertEqual((result["score"], result["total"]), (2, 4))
        self.assertIn("topicScores", result, "Per-topic scores are missing")
        self.assertEqual(
            result["topicScores"],
            {
                "Python": {"score": 2, "total": 2},
                "Git": {"score": 0, "total": 2},
            },
        )


if __name__ == "__main__":
    unittest.main()