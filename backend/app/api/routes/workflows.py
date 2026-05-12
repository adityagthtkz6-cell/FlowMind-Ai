import uuid
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks, Query


def _validate_uuid(workflow_id: str) -> None:
    try:
        uuid.UUID(workflow_id)
    except (ValueError, AttributeError):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete, func, desc
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.workflow import (
    Workflow,
    WorkflowExecution,
    WorkflowVersion,
    WebhookConfig,
    WorkflowStatus,
    ExecutionStatus,
)
from app.schemas.workflow import (
    CreateWorkflowRequest,
    UpdateWorkflowRequest,
    WorkflowResponse,
    ExecuteWorkflowRequest,
    ExecutionResponse,
    WebhookConfigResponse,
    WorkflowStatsResponse,
    WorkflowVersionResponse,
)
from app.core.security import generate_webhook_secret
import secrets

router = APIRouter(prefix="/workflows", tags=["Workflows"])


def workflow_to_response(workflow: Workflow, webhook_id: Optional[str] = None) -> WorkflowResponse:
    return WorkflowResponse(
        id=workflow.id,
        name=workflow.name,
        description=workflow.description,
        status=workflow.status,
        trigger_type=workflow.trigger_type,
        nodes=workflow.nodes or [],
        edges=workflow.edges or [],
        settings=workflow.settings or {},
        version=workflow.version,
        is_template=workflow.is_template,
        template_category=workflow.template_category,
        tags=workflow.tags or [],
        execution_count=workflow.execution_count,
        last_executed_at=workflow.last_executed_at.isoformat() if workflow.last_executed_at else None,
        owner_id=workflow.owner_id,
        workspace_id=workflow.workspace_id,
        created_at=workflow.created_at.isoformat(),
        updated_at=workflow.updated_at.isoformat(),
        webhook_id=webhook_id,
    )


@router.post("", response_model=WorkflowResponse, status_code=status.HTTP_201_CREATED)
async def create_workflow(
    data: CreateWorkflowRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    workflow = Workflow(
        name=data.name,
        description=data.description,
        trigger_type=data.trigger_type,
        nodes=data.nodes,
        edges=data.edges,
        settings=data.settings,
        tags=data.tags,
        owner_id=current_user.id,
        workspace_id=current_user.workspace_id,
        status=WorkflowStatus.DRAFT,
    )
    db.add(workflow)
    await db.flush()

    # Create initial version
    version = WorkflowVersion(
        workflow_id=workflow.id,
        version=1,
        nodes=data.nodes,
        edges=data.edges,
        change_notes="Initial version",
        created_by=current_user.id,
    )
    db.add(version)

    # Create webhook if trigger is webhook
    webhook_id = None
    if data.trigger_type.value == "webhook":
        webhook_id = secrets.token_urlsafe(16)
        webhook = WebhookConfig(
            workflow_id=workflow.id,
            webhook_id=webhook_id,
            secret=generate_webhook_secret(),
        )
        db.add(webhook)

    await db.commit()
    await db.refresh(workflow)
    return workflow_to_response(workflow, webhook_id)


@router.get("", response_model=List[WorkflowResponse])
async def list_workflows(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Workflow).where(Workflow.owner_id == current_user.id)

    if status:
        query = query.where(Workflow.status == status)
    if search:
        query = query.where(Workflow.name.ilike(f"%{search}%"))

    query = query.order_by(desc(Workflow.updated_at)).offset((page - 1) * limit).limit(limit)

    result = await db.execute(query)
    workflows = result.scalars().all()

    responses = []
    for wf in workflows:
        webhook_result = await db.execute(
            select(WebhookConfig.webhook_id).where(WebhookConfig.workflow_id == wf.id)
        )
        webhook_id = webhook_result.scalar_one_or_none()
        responses.append(workflow_to_response(wf, webhook_id))

    return responses


@router.get("/stats", response_model=WorkflowStatsResponse)
async def get_workflow_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    total_result = await db.execute(
        select(func.count(Workflow.id)).where(Workflow.owner_id == current_user.id)
    )
    active_result = await db.execute(
        select(func.count(Workflow.id)).where(
            Workflow.owner_id == current_user.id,
            Workflow.status == WorkflowStatus.ACTIVE,
        )
    )
    exec_query = select(WorkflowExecution).join(Workflow).where(Workflow.owner_id == current_user.id)
    exec_result = await db.execute(exec_query)
    executions = exec_result.scalars().all()

    total_exec = len(executions)
    success_exec = sum(1 for e in executions if e.status == ExecutionStatus.SUCCESS)
    failed_exec = sum(1 for e in executions if e.status == ExecutionStatus.FAILED)
    total_tokens = sum(e.tokens_used for e in executions)
    durations = [e.duration_ms for e in executions if e.duration_ms]
    avg_duration = sum(durations) / len(durations) if durations else 0.0

    return WorkflowStatsResponse(
        total_workflows=total_result.scalar() or 0,
        active_workflows=active_result.scalar() or 0,
        total_executions=total_exec,
        successful_executions=success_exec,
        failed_executions=failed_exec,
        total_tokens_used=total_tokens,
        avg_execution_time_ms=avg_duration,
    )


@router.get("/{workflow_id}", response_model=WorkflowResponse)
async def get_workflow(
    workflow_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _validate_uuid(workflow_id)
    result = await db.execute(
        select(Workflow).where(
            Workflow.id == workflow_id,
            Workflow.owner_id == current_user.id,
        )
    )
    workflow = result.scalar_one_or_none()
    if not workflow:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")

    webhook_result = await db.execute(
        select(WebhookConfig.webhook_id).where(WebhookConfig.workflow_id == workflow.id)
    )
    webhook_id = webhook_result.scalar_one_or_none()
    return workflow_to_response(workflow, webhook_id)


@router.patch("/{workflow_id}", response_model=WorkflowResponse)
async def update_workflow(
    workflow_id: str,
    data: UpdateWorkflowRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _validate_uuid(workflow_id)
    result = await db.execute(
        select(Workflow).where(
            Workflow.id == workflow_id,
            Workflow.owner_id == current_user.id,
        )
    )
    workflow = result.scalar_one_or_none()
    if not workflow:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")

    updates = data.model_dump(exclude_none=True)

    if "nodes" in updates or "edges" in updates:
        new_version = workflow.version + 1
        version = WorkflowVersion(
            workflow_id=workflow.id,
            version=new_version,
            nodes=data.nodes or workflow.nodes,
            edges=data.edges or workflow.edges,
            created_by=current_user.id,
        )
        db.add(version)
        updates["version"] = new_version

    await db.execute(update(Workflow).where(Workflow.id == workflow_id).values(**updates))
    await db.commit()
    await db.refresh(workflow)

    webhook_result = await db.execute(
        select(WebhookConfig.webhook_id).where(WebhookConfig.workflow_id == workflow.id)
    )
    webhook_id = webhook_result.scalar_one_or_none()
    return workflow_to_response(workflow, webhook_id)


@router.delete("/{workflow_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_workflow(
    workflow_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Workflow).where(
            Workflow.id == workflow_id,
            Workflow.owner_id == current_user.id,
        )
    )
    workflow = result.scalar_one_or_none()
    if not workflow:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")

    await db.delete(workflow)
    await db.commit()


@router.post("/{workflow_id}/execute", response_model=ExecutionResponse)
async def execute_workflow(
    workflow_id: str,
    data: ExecuteWorkflowRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Workflow).where(
            Workflow.id == workflow_id,
            Workflow.owner_id == current_user.id,
        )
    )
    workflow = result.scalar_one_or_none()
    if not workflow:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")

    execution = WorkflowExecution(
        workflow_id=workflow.id,
        status=ExecutionStatus.PENDING,
        trigger_type="manual",
        input_data=data.input_data,
        triggered_by=current_user.id,
    )
    db.add(execution)
    await db.flush()
    execution_id = execution.id

    # Update workflow execution count
    await db.execute(
        update(Workflow)
        .where(Workflow.id == workflow_id)
        .values(
            execution_count=Workflow.execution_count + 1,
            last_executed_at=datetime.now(timezone.utc),
        )
    )
    await db.commit()

    background_tasks.add_task(
        _run_workflow_background,
        execution_id=execution_id,
        workflow_id=workflow_id,
        input_data=data.input_data,
        test_mode=data.test_mode,
    )

    # Return initial execution state
    await db.refresh(execution)
    return ExecutionResponse(
        id=execution.id,
        workflow_id=execution.workflow_id,
        status=execution.status,
        trigger_type=execution.trigger_type,
        input_data=execution.input_data,
        output_data=execution.output_data,
        error_message=execution.error_message,
        execution_logs=execution.execution_logs,
        node_results=execution.node_results,
        duration_ms=execution.duration_ms,
        tokens_used=execution.tokens_used,
        started_at=execution.started_at.isoformat() if execution.started_at else None,
        completed_at=execution.completed_at.isoformat() if execution.completed_at else None,
        created_at=execution.created_at.isoformat(),
    )


async def _run_workflow_background(
    execution_id: str, workflow_id: str, input_data: dict, test_mode: bool
):
    from app.core.database import AsyncSessionLocal
    from app.services.workflow_engine import WorkflowEngine

    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Workflow).where(Workflow.id == workflow_id))
        workflow = result.scalar_one_or_none()
        if not workflow:
            return

        engine = WorkflowEngine(db)
        try:
            await engine.execute_workflow(execution_id, workflow, input_data, test_mode)
        except Exception:
            pass


@router.get("/{workflow_id}/executions", response_model=List[ExecutionResponse])
async def list_executions(
    workflow_id: str,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Workflow).where(
            Workflow.id == workflow_id,
            Workflow.owner_id == current_user.id,
        )
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Workflow not found")

    exec_result = await db.execute(
        select(WorkflowExecution)
        .where(WorkflowExecution.workflow_id == workflow_id)
        .order_by(desc(WorkflowExecution.created_at))
        .offset((page - 1) * limit)
        .limit(limit)
    )
    executions = exec_result.scalars().all()

    return [
        ExecutionResponse(
            id=e.id,
            workflow_id=e.workflow_id,
            status=e.status,
            trigger_type=e.trigger_type,
            input_data=e.input_data,
            output_data=e.output_data,
            error_message=e.error_message,
            execution_logs=e.execution_logs,
            node_results=e.node_results,
            duration_ms=e.duration_ms,
            tokens_used=e.tokens_used,
            started_at=e.started_at.isoformat() if e.started_at else None,
            completed_at=e.completed_at.isoformat() if e.completed_at else None,
            created_at=e.created_at.isoformat(),
        )
        for e in executions
    ]


@router.post("/{workflow_id}/clone", response_model=WorkflowResponse)
async def clone_workflow(
    workflow_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Workflow).where(Workflow.id == workflow_id)
    )
    original = result.scalar_one_or_none()
    if not original:
        raise HTTPException(status_code=404, detail="Workflow not found")

    clone = Workflow(
        name=f"{original.name} (Copy)",
        description=original.description,
        trigger_type=original.trigger_type,
        nodes=original.nodes,
        edges=original.edges,
        settings=original.settings,
        tags=original.tags,
        owner_id=current_user.id,
        workspace_id=current_user.workspace_id,
        status=WorkflowStatus.DRAFT,
    )
    db.add(clone)
    await db.commit()
    await db.refresh(clone)
    return workflow_to_response(clone)


@router.get("/{workflow_id}/versions", response_model=List[WorkflowVersionResponse])
async def list_versions(
    workflow_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WorkflowVersion)
        .where(WorkflowVersion.workflow_id == workflow_id)
        .order_by(desc(WorkflowVersion.version))
    )
    versions = result.scalars().all()
    return [
        WorkflowVersionResponse(
            id=v.id,
            workflow_id=v.workflow_id,
            version=v.version,
            nodes=v.nodes,
            edges=v.edges,
            change_notes=v.change_notes,
            created_by=v.created_by,
            created_at=v.created_at.isoformat(),
        )
        for v in versions
    ]
