import unittest

from app.agents.workflow import (
    after_verification,
    retry_agent,
    select_agent
)


class WorkflowTests(unittest.TestCase):

    def test_successful_verification(self):

        state = {
            "verification_status": "passed"
        }

        self.assertEqual(
            after_verification(state),
            "finalize"
        )


    def test_retry_available(self):

        state = {

            "verification_status": "failed",

            "retry_count": 0,

            "max_retries": 1

        }

        self.assertEqual(
            after_verification(state),
            "retry"
        )


    def test_retry_exhausted(self):

        state = {

            "verification_status": "failed",

            "retry_count": 1,

            "max_retries": 1

        }

        self.assertEqual(
            after_verification(state),
            "fallback"
        )


    def test_insufficient_evidence(self):

        state = {

            "verification_status":
                "insufficient_evidence"

        }

        self.assertEqual(
            after_verification(state),
            "fallback"
        )


    def test_retry_increment(self):

        state = {

            "retry_count": 0,

            "execution_trace": []

        }

        result = retry_agent(state)

        self.assertEqual(
            result["retry_count"],
            1
        )


    def test_route_selection(self):

        state = {
            "route": "provision"
        }

        self.assertEqual(
            select_agent(state),
            "provision"
        )


if __name__ == "__main__":

    unittest.main() 