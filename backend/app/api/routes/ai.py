from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.integration import UploadedFile
from app.schemas.ai import (
    AICompletionRequest,
    AICompletionResponse,
    DocumentAnalysisRequest,
    DocumentAnalysisResponse,
    WorkflowSuggestionRequest,
    WorkflowSuggestionResponse,
    AvailableModelsResponse,
)
from app.services.ai_service import AIService
from app.core.config import settings
import aiofiles
import os
import uuid
import tempfile

router = APIRouter(prefix="/ai", tags=["AI"])



@router.post("/complete", response_model=AICompletionResponse)
async def ai_complete(
    data: AICompletionRequest,
    current_user: User = Depends(get_current_user),
):
    api_key = current_user.openrouter_api_key or settings.OPENROUTER_API_KEY
    ai_service = AIService(api_key=api_key)

    try:
        result = await ai_service.complete(
            messages=[m.model_dump() for m in data.messages],
            model=data.model,
            system_prompt=data.system_prompt,
            temperature=data.temperature,
            max_tokens=data.max_tokens,
            json_mode=data.json_mode,
        )
        return AICompletionResponse(
            content=result["content"],
            model=result["model"],
            tokens_used=result["tokens_used"],
            finish_reason=result.get("finish_reason", "stop"),
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=f"AI service error: {str(e)}")


@router.post("/suggest-workflow", response_model=WorkflowSuggestionResponse)
async def suggest_workflow(
    data: WorkflowSuggestionRequest,
    current_user: User = Depends(get_current_user),
):
    api_key = current_user.openrouter_api_key or settings.OPENROUTER_API_KEY
    ai_service = AIService(api_key=api_key)

    try:
        result = await ai_service.generate_workflow_suggestion(data.description)
        return WorkflowSuggestionResponse(
            name=result.get("name", "Generated Workflow"),
            description=result.get("description", ""),
            nodes=result.get("nodes", []),
            edges=result.get("edges", []),
            explanation=result.get("explanation", ""),
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))


@router.post("/analyze-document", response_model=DocumentAnalysisResponse)
async def analyze_document(
    data: DocumentAnalysisRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import select
    result = await db.execute(
        select(UploadedFile).where(
            UploadedFile.id == data.file_id,
            UploadedFile.user_id == current_user.id,
        )
    )
    file = result.scalar_one_or_none()

    if not file:
        raise HTTPException(status_code=404, detail="File not found")

    if not file.extracted_text:
        raise HTTPException(status_code=400, detail="File has no extracted text")

    api_key = current_user.openrouter_api_key
    ai_service = AIService(api_key=api_key)

    try:
        result = await ai_service.analyze_document(
            text=file.extracted_text,
            task=data.task,
            question=data.question,
        )
        return DocumentAnalysisResponse(
            file_id=data.file_id,
            task=data.task,
            result=result["result"],
            tokens_used=result["tokens_used"],
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/models", response_model=AvailableModelsResponse)
async def get_available_models(current_user: User = Depends(get_current_user)):
    ai_service = AIService()
    return AvailableModelsResponse(models=ai_service.get_available_models())


@router.post("/upload-document")
async def upload_document(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    allowed_types = ["application/pdf", "text/plain", "text/csv",
                     "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
    allowed_extensions = [".pdf", ".txt", ".csv", ".docx"]

    file_ext = os.path.splitext(file.filename or "")[1].lower()
    if file_ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail=f"Unsupported file type. Allowed: {allowed_extensions}")

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:  # 10MB limit
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")

    extracted_text = ""

    # Extract text based on type
    if file_ext == ".pdf":
        try:
            import pypdf
            import io
            reader = pypdf.PdfReader(io.BytesIO(content))
            extracted_text = " ".join(page.extract_text() or "" for page in reader.pages)
        except Exception as e:
            extracted_text = f"Failed to extract PDF text: {str(e)}"

    elif file_ext == ".docx":
        try:
            import docx
            import io
            doc = docx.Document(io.BytesIO(content))
            extracted_text = " ".join(para.text for para in doc.paragraphs)
        except Exception as e:
            extracted_text = f"Failed to extract DOCX text: {str(e)}"

    elif file_ext in [".txt", ".csv"]:
        try:
            extracted_text = content.decode("utf-8", errors="ignore")
        except Exception:
            extracted_text = ""

    file_record = UploadedFile(
        user_id=current_user.id,
        filename=f"{uuid.uuid4()}{file_ext}",
        original_name=file.filename or "unknown",
        file_type=file_ext.lstrip("."),
        file_size=len(content),
        storage_path=f"uploads/{current_user.id}/",
        extracted_text=extracted_text[:50000],  # Limit stored text
    )
    db.add(file_record)
    await db.commit()
    await db.refresh(file_record)

    return {
        "id": file_record.id,
        "filename": file_record.original_name,
        "file_type": file_record.file_type,
        "file_size": file_record.file_size,
        "has_text": bool(extracted_text),
        "text_length": len(extracted_text),
    }
