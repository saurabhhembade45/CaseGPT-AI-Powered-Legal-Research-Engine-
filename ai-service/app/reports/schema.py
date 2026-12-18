from pydantic import BaseModel, Field, ConfigDict


class ReportFinding(BaseModel):

    model_config = ConfigDict(extra="forbid")

    heading: str = Field(
        min_length=1,
        max_length=200
    )

    explanation: str = Field(
        min_length=1,
        max_length=4000
    )

    source_ids: list[str] = Field(
        min_length=1,
        max_length=20
    )


class ResearchReport(BaseModel):

    model_config = ConfigDict(extra="forbid")

    title: str = Field(
        min_length=1,
        max_length=200
    )

    executive_summary: str = Field(
        min_length=1,
        max_length=3000
    )

    findings: list[ReportFinding] = Field(
        min_length=1,
        max_length=10
    )

    conclusion: str = Field(
        min_length=1,
        max_length=3000
    )

    limitations: list[str] = Field(
        min_length=1,
        max_length=10
    )