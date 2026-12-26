
from typing import TypedDict, Literal
from pydantic import BaseModel, Field


class TaskStep(BaseModel):

    id: int

    description: str

    tool: str

    arguments: dict = Field(default_factory=dict)

    expected_result: str

    requires_approval: bool = False


class TaskPlan(BaseModel):

    goal: str

    steps: list[TaskStep]

    clarification: str | None = None


class AgentState(TypedDict, total=False):

    user_request: str

    goal: str

    plan: list[dict]

    current_step: int

    completed_steps: list[dict]

    execution_results: list[dict]

    failed_steps: list[dict]

    errors: list[str]

    approval_required: bool

    approved: bool

    retry_count: int

    max_retries: int

    final_response: str
    task_id: str

    status: Literal[
        "planning",
        "awaiting_approval",
        "awaiting_clarification",
        "executing",
        "verifying",
        "replanning",
        "completed",
        "failed"
       
    ]
