from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.workflow import Workflow, WorkflowExecution, ExecutionStatus, WorkflowStatus

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/overview")
async def get_analytics_overview(
    days: int = Query(30, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    since = datetime.now(timezone.utc) - timedelta(days=days)

    # Get user's workflows
    wf_result = await db.execute(
        select(Workflow).where(Workflow.owner_id == current_user.id)
    )
    workflows = wf_result.scalars().all()
    workflow_ids = [wf.id for wf in workflows]

    if not workflow_ids:
        return {
            "total_workflows": 0,
            "active_workflows": 0,
            "total_executions": 0,
            "successful_executions": 0,
            "failed_executions": 0,
            "total_tokens": 0,
            "avg_success_rate": 0,
            "executions_by_day": [],
            "top_workflows": [],
        }

    # Executions in period
    exec_result = await db.execute(
        select(WorkflowExecution).where(
            WorkflowExecution.workflow_id.in_(workflow_ids),
            WorkflowExecution.created_at >= since,
        )
    )
    executions = exec_result.scalars().all()

    total_exec = len(executions)
    success_exec = sum(1 for e in executions if e.status == ExecutionStatus.SUCCESS)
    failed_exec = sum(1 for e in executions if e.status == ExecutionStatus.FAILED)
    total_tokens = sum(e.tokens_used for e in executions)
    success_rate = (success_exec / total_exec * 100) if total_exec > 0 else 0

    # Executions by day
    day_map: dict = {}
    for e in executions:
        day_key = e.created_at.strftime("%Y-%m-%d")
        if day_key not in day_map:
            day_map[day_key] = {"date": day_key, "total": 0, "success": 0, "failed": 0}
        day_map[day_key]["total"] += 1
        if e.status == ExecutionStatus.SUCCESS:
            day_map[day_key]["success"] += 1
        elif e.status == ExecutionStatus.FAILED:
            day_map[day_key]["failed"] += 1

    executions_by_day = sorted(day_map.values(), key=lambda x: x["date"])

    # Top workflows by execution
    wf_exec_count: dict = {}
    for e in executions:
        wf_exec_count[e.workflow_id] = wf_exec_count.get(e.workflow_id, 0) + 1

    top_workflows = []
    for wf in sorted(workflows, key=lambda w: wf_exec_count.get(w.id, 0), reverse=True)[:5]:
        top_workflows.append({
            "id": wf.id,
            "name": wf.name,
            "executions": wf_exec_count.get(wf.id, 0),
            "status": wf.status,
        })

    return {
        "total_workflows": len(workflows),
        "active_workflows": sum(1 for w in workflows if w.status == WorkflowStatus.ACTIVE),
        "total_executions": total_exec,
        "successful_executions": success_exec,
        "failed_executions": failed_exec,
        "total_tokens": total_tokens,
        "avg_success_rate": round(success_rate, 2),
        "executions_by_day": executions_by_day,
        "top_workflows": top_workflows,
    }


@router.get("/executions")
async def get_all_executions(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    wf_result = await db.execute(
        select(Workflow.id).where(Workflow.owner_id == current_user.id)
    )
    workflow_ids = [row[0] for row in wf_result.all()]

    if not workflow_ids:
        return {"executions": [], "total": 0}

    query = select(WorkflowExecution, Workflow.name).join(
        Workflow, WorkflowExecution.workflow_id == Workflow.id
    ).where(WorkflowExecution.workflow_id.in_(workflow_ids))

    if status_filter:
        try:
            query = query.where(WorkflowExecution.status == ExecutionStatus(status_filter))
        except ValueError:
            pass

    total_result = await db.execute(
        select(func.count()).select_from(
            select(WorkflowExecution).where(
                WorkflowExecution.workflow_id.in_(workflow_ids)
            ).subquery()
        )
    )
    total = total_result.scalar() or 0

    query = query.order_by(desc(WorkflowExecution.created_at)).offset((page - 1) * limit).limit(limit)
    result = await db.execute(query)
    rows = result.all()

    executions = []
    for execution, wf_name in rows:
        executions.append({
            "id": execution.id,
            "workflow_id": execution.workflow_id,
            "workflow_name": wf_name,
            "status": execution.status,
            "trigger_type": execution.trigger_type,
            "duration_ms": execution.duration_ms,
            "tokens_used": execution.tokens_used,
            "started_at": execution.started_at.isoformat() if execution.started_at else None,
            "completed_at": execution.completed_at.isoformat() if execution.completed_at else None,
            "created_at": execution.created_at.isoformat(),
        })

    return {"executions": executions, "total": total, "page": page, "limit": limit}
