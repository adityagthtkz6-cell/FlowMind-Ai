from pydantic import BaseModel
from typing import Optional, List, Dict, Any


class ChatMessage(BaseModel):
    role: str
    content: str


class AICompletionRequest(BaseModel):
    model: str = "anthropic/claude-3.5-sonnet"
    messages: List[ChatMessage]
    system_prompt: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 2048
    json_mode: bool = False
    stream: bool = False


class AICompletionResponse(BaseModel):
    content: str
    model: str
    tokens_used: int
    finish_reason: str


class DocumentAnalysisRequest(BaseModel):
    file_id: str
    question: Optional[str] = None
    task: str = "summarize"


class DocumentAnalysisResponse(BaseModel):
    file_id: str
    task: str
    result: str
    tokens_used: int


class WorkflowSuggestionRequest(BaseModel):
    description: str
    use_case: Optional[str] = None


class WorkflowSuggestionResponse(BaseModel):
    name: str
    description: str
    nodes: List[Dict[str, Any]]
    edges: List[Dict[str, Any]]
    explanation: str


class AvailableModelsResponse(BaseModel):
    models: List[Dict[str, Any]]
