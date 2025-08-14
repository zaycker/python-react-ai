from dataclasses import dataclass


@dataclass
class MockLLM:
    model: str = "mock-llm-v1"

    def answer(self, question: str, context: str) -> str:
        # Very simple heuristic mock: echo first 500 chars from context and the question
        ctx = (context or "").strip()
        snippet = ctx[:500] + ("..." if len(ctx) > 500 else "")
        if not snippet:
            snippet = "(Документ пуст или текст не извлечен)"
        return f"На основе контекста: '{snippet}'\nОтвет на вопрос '{question}': это демонстрационный ответ от {self.model}."


llm = MockLLM()
