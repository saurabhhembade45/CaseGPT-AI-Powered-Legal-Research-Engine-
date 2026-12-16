from pydantic import BaseModel, Field


class LegalProvision(BaseModel):

    act: str

    section: str

    explanation: str

    source_ids: list[str]


class ProvisionResponse(BaseModel):

    provisions: list[LegalProvision]

    insufficient_information: bool


class LegalSummary(BaseModel):

    title: str

    background: str

    important_facts: list[str]

    legal_issues: list[str]

    applicable_laws: list[str]

    reasoning: str

    decision: str

    conclusion: str

    source_ids: list[str]


class ComparisonPoint(BaseModel):

    parameter: str

    case_one: str

    case_two: str

    source_ids: list[str]


class CaseComparison(BaseModel):

    case_one_title: str

    case_two_title: str

    similarities: list[str]

    differences: list[str]

    comparison: list[ComparisonPoint]

    conclusion: str

    source_ids: list[str]