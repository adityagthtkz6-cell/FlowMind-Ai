from pydantic import BaseModel, field_validator
from typing import Optional, List, Any, Dict
from datetime import datetime
from app.models.workflow import WorkflowStatus, ExecutionStatus, TriggerType


class NodeData(BaseModel):
    label: str
    type: str
    config: Dict[str, Any] = {}
    description: Optional[str] = None


class WorkflowNode(BaseModel):
    id: str
    type: str
    position: Dict[str, float]
    data: NodeData
    width: Optional[int] = None
    height: Optional[int] = None


class WorkflowEdge(BaseModel):
    id: str
    source: str
    target: str
    sourceHandle: Optional[str] = None
    targetHandle: Optional[str] = None
    label: Optional[str] = None
    type: Optional[str] = "default"


class WorkflowSettings(BaseModel):
    retry_on_failure: bool = False
    max_retries: int = 3
    timeout_seconds: int = 300
    parallel_execution: bool = False
    error_notification_email: Optional[str] = None


class CreateWorkflowRequest(BaseModel):
    name: str
    description: Optional[str] = None
    trigger_type: TriggerType = TriggerType.MANUAL
    nodes: List[Dict[str, Any]] = []
    edges: List[Dict[str, Any]] = []
    settings: Dict[str, Any] = {}
    tags: List[str] = []

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        if len(v.strip()) < 2:
            raise ValueError("Workflow name must be at least 2 characters")
        return v.strip()


class UpdateWorkflowRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[WorkflowStatus] = None
    trigger_type: Optional[TriggerType] = None
    nodes: Optional[List[Dict[str, Any]]] = None
    edges: Optional[List[Dict[str, Any]]] = None
    settings: Optional[Dict[str, Any]] = None
    tags: Optional[List[str]] = None


class WorkflowResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    status: WorkflowStatus
    trigger_type: TriggerType
    nodes: List[Dict[str, Any]]
    edges: List[Dict[str, Any]]
    settings: Dict[str, Any]
    version: int
    is_template: bool
    template_category: Optional[str] = None
    tags: List[str]
    execution_count: int
    last_executed_at: Optional[str] = None
    owner_id: str
    workspace_id: Optional[str] = None
    created_at: str
    updated_at: str
    webhook_id: Optional[str] = None

    class Config:
        from_attributes = True


class ExecuteWorkflowRequest(BaseModel):
    input_data: Dict[str, Any] = {}
    test_mode: bool = False


class ExecutionLogEntry(BaseModel):
    timestamp: str
    node_id: str
    node_type: str
    level: str
    message: str
    data: Optional[Dict[str, Any]] = None


class ExecutionResponse(BaseModel):
    id: str
    workflow_id: str
    status: ExecutionStatus
    trigger_type: str
    input_data: Dict[str, Any]
    output_data: Dict[str, Any]
    error_message: Optional[str] = None
    execution_logs: List[Dict[str, Any]]
    node_results: Dict[str, Any]
    duration_ms: Optional[int] = None
    tokens_used: int
    started_at: Optional[str] = None
    completed_at: Optional[str] = None
    created_at: str

    class Config:
        from_attributes = True


class WebhookConfigResponse(BaseModel):
    id: str
    workflow_id: str
    webhook_id: str
    is_active: bool
    allowed_methods: List[str]
    call_count: int
    last_called_at: Optional[str] = None
    webhook_url: str

    class Config:
        from_attributes = True


class WorkflowStatsResponse(BaseModel):
    total_workflows: int
    active_workflows: int
    total_executions: int
    successful_executions: int
    failed_executions: int
    total_tokens_used: int
    avg_execution_time_ms: float


class WorkflowVersionResponse(BaseModel):
    id: str
    workflow_id: str
    version: int
    nodes: List[Dict[str, Any]]
    edges: List[Dict[str, Any]]
    change_notes: Optional[str] = None
    created_by: str
    created_at: str

    class Config:
        from_attributes = True
