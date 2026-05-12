from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from app.core.database import get_db
from app.models.workflow import Workflow, WorkflowExecution, WebhookConfig, ExecutionStatus
import structlog

logger = structlog.get_logger()
router = APIRouter(prefix="/webhook", tags=["Webhooks"])


@router.post("/{webhook_id}")
async def handle_webhook(
    webhook_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WebhookConfig).where(
            WebhookConfig.webhook_id == webhook_id,
            WebhookConfig.is_active == True,
        )
    )
    webhook_config = result.scalar_one_or_none()

    if not webhook_config:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Webhook not found")

    # Get workflow
    wf_result = await db.execute(
        select(Workflow).where(Workflow.id == webhook_config.workflow_id)
    )
    workflow = wf_result.scalar_one_or_none()

    if not workflow:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")

    # Parse incoming data
    try:
        body = await request.json()
    except Exception:
        body = {}

    headers = dict(request.headers)
    query_params = dict(request.query_params)

    input_data = {
        "body": body,
        "headers": headers,
        "query": query_params,
        "method": request.method,
        "webhook_id": webhook_id,
    }

    # Create execution
    execution = WorkflowExecution(
        workflow_id=workflow.id,
        status=ExecutionStatus.PENDING,
        trigger_type="webhook",
        input_data=input_data,
    )
    db.add(execution)

    # Update webhook stats
    await db.execute(
        update(WebhookConfig)
        .where(WebhookConfig.webhook_id == webhook_id)
        .values(
            call_count=WebhookConfig.call_count + 1,
            last_called_at=datetime.now(timezone.utc),
        )
    )

    await db.flush()
    execution_id = execution.id

    await db.execute(
        update(Workflow)
        .where(Workflow.id == workflow.id)
        .values(
            execution_count=Workflow.execution_count + 1,
            last_executed_at=datetime.now(timezone.utc),
        )
    )
    await db.commit()

    # Run workflow in background
    from fastapi import BackgroundTasks
    from app.services.workflow_engine import WorkflowEngine
    from app.core.database import AsyncSessionLocal

    async def run_in_background():
        async with AsyncSessionLocal() as bg_db:
            wf_res = await bg_db.execute(select(Workflow).where(Workflow.id == workflow.id))
            wf = wf_res.scalar_one_or_none()
            if wf:
                engine = WorkflowEngine(bg_db)
                try:
                    await engine.execute_workflow(execution_id, wf, input_data)
                except Exception as e:
                    logger.error("Webhook workflow execution failed", error=str(e))

    import asyncio
    asyncio.create_task(run_in_background())

    return {
        "success": True,
        "execution_id": execution_id,
        "message": "Workflow triggered successfully",
    }


@router.get("/{webhook_id}/verify")
async def verify_webhook(
    webhook_id: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WebhookConfig).where(WebhookConfig.webhook_id == webhook_id)
    )
    config = result.scalar_one_or_none()
    if not config:
        raise HTTPException(status_code=404, detail="Webhook not found")

    return {
        "webhook_id": webhook_id,
        "is_active": config.is_active,
        "call_count": config.call_count,
    }
