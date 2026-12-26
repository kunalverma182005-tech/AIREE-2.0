
from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel, Field, StrictBool

from engine.task_manager import (
    start_task,
    get_task,
    get_task_activity,
    approve_task
)


router = APIRouter(
    prefix="/tasks",
    tags=["Agentic Task Engine"]
)


class TaskRequest(BaseModel):

    message: str = Field(
        min_length=1,
        max_length=4000
    )


class ApprovalRequest(BaseModel):

    approval_id: str = Field(
        min_length=1,
        max_length=128
    )

    approved: StrictBool


@router.post("", status_code=202)
def create_task(request: TaskRequest):

    message = request.message.strip()

    if not message:

        raise HTTPException(
            status_code=400,
            detail="Task message cannot be empty"
        )

    try:

        return start_task(message)

    except RuntimeError:

        raise HTTPException(
            status_code=503,
            detail="Task capacity reached"
        )


@router.get("/{task_id}")
def task_status(
    task_id: str,
    x_task_token: str = Header(...)
):

    try:

        return get_task(
            task_id,
            x_task_token
        )

    except KeyError:

        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )


@router.get("/{task_id}/activity")
def task_activity(
    task_id: str,
    x_task_token: str = Header(...)
):

    try:

        return {
            "task_id": task_id,
            "activity": get_task_activity(
                task_id,
                x_task_token
            )
        }

    except KeyError:

        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )


@router.post("/{task_id}/approval", status_code=202)
def task_approval(
    task_id: str,
    request: ApprovalRequest,
    x_task_token: str = Header(...)
):

    try:

        return approve_task(
            task_id=task_id,
            token=x_task_token,
            approval_id=request.approval_id,
            approved=request.approved
        )

    except KeyError:

        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    except RuntimeError as error:

        raise HTTPException(
            status_code=409,
            detail=str(error)
        )
