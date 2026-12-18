from time import perf_counter

from app.agents.supervisor import (
    supervisor_agent
)


TEST_CASES = [

    (
        "Explain breach of contract",
        "research"
    ),

    (
        "Explain the meaning of arbitration",
        "research"
    ),

    (
        "Find relevant sections for breach of contract",
        "provision"
    ),

    (
        "Identify legal provisions related to insolvency",
        "provision"
    ),

    (
        "Find similar court judgments about arbitration",
        "similar_case"
    ),

    (
        "Find previous cases involving unpaid sellers",
        "similar_case"
    ),

    (
        "Summarize this judgment",
        "clarification"
    ),

    (
        "Compare these two judgments",
        "clarification"
    )

]


def evaluate():

    correct = 0

    total_latency = 0

    for question, expected_route in TEST_CASES:

        start = perf_counter()

        result = supervisor_agent({

            "question": question,

            "history": [],

            "execution_trace": []

        })

        latency = perf_counter() - start

        actual_route = result["route"]

        total_latency += latency

        matched = actual_route == expected_route

        if matched:
            correct += 1

        print(
            f"Question: {question}"
        )

        print(
            f"Expected: {expected_route}"
        )

        print(
            f"Actual: {actual_route}"
        )

        print(
            f"Correct: {matched}"
        )

        print(
            f"Latency: {latency:.2f}s\n"
        )

    total = len(TEST_CASES)

    print(
        f"Routing Accuracy: {correct / total * 100:.2f}%"
    )

    print(
        f"Average Latency: {total_latency / total:.2f}s"
    )


if __name__ == "__main__":

    evaluate()