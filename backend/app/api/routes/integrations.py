from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from pydantic import BaseModel
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.integration import Integration

router = APIRouter(prefix="/integrations", tags=["Integrations"])

AVAILABLE_INTEGRATIONS = [
    {"id": "google_sheets", "name": "Google Sheets", "category": "productivity", "icon": "sheets"},
    {"id": "gmail", "name": "Gmail", "category": "email", "icon": "gmail"},
    {"id": "slack", "name": "Slack", "category": "communication", "icon": "slack"},
    {"id": "discord", "name": "Discord", "category": "communication", "icon": "discord"},
    {"id": "notion", "name": "Notion", "category": "productivity", "icon": "notion"},
    {"id": "hubspot", "name": "HubSpot", "category": "crm", "icon": "hubspot"},
    {"id": "airtable", "name": "Airtable", "category": "database", "icon": "airtable"},
    {"id": "typeform", "name": "Typeform", "category": "forms", "icon": "typeform"},
    {"id": "stripe", "name": "Stripe", "category": "payments", "icon": "stripe"},
    {"id": "github", "name": "GitHub", "category": "developer", "icon": "github"},
    {"id": "jira", "name": "Jira", "category": "project", "icon": "jira"},
    {"id": "zendesk", "name": "Zendesk", "category": "support", "icon": "zendesk"},
]


class ConnectIntegrationRequest(BaseModel):
    service_name: str
    display_name: Optional[str] = None
    credentials: dict = {}
    config: dict = {}


class UpdateIntegrationRequest(BaseModel):
    display_name: Optional[str] = None
    credentials: Optional[dict] = None
    config: Optional[dict] = None
    is_active: Optional[bool] = None


@router.get("/available")
async def get_available_integrations():
    return {"integrations": AVAILABLE_INTEGRATIONS}


@router.get("")
async def list_integrations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Integration).where(Integration.user_id == current_user.id)
    )
    integrations = result.scalars().all()

    return {
        "integrations": [
            {
                "id": i.id,
                "service_name": i.service_name,
                "display_name": i.display_name,
                "is_active": i.is_active,
                "config": i.config,
                "last_synced_at": i.last_synced_at.isoformat() if i.last_synced_at else None,
                "created_at": i.created_at.isoformat(),
            }
            for i in integrations
        ]
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def connect_integration(
    data: ConnectIntegrationRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Check if already connected
    result = await db.execute(
        select(Integration).where(
            Integration.user_id == current_user.id,
            Integration.service_name == data.service_name,
        )
    )
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Integration '{data.service_name}' already connected",
        )

    svc = next((s for s in AVAILABLE_INTEGRATIONS if s["id"] == data.service_name), None)
    integration = Integration(
        user_id=current_user.id,
        service_name=data.service_name,
        display_name=data.display_name or (svc["name"] if svc else data.service_name),
        credentials=data.credentials,
        config=data.config,
    )
    db.add(integration)
    await db.commit()
    await db.refresh(integration)

    return {
        "id": integration.id,
        "service_name": integration.service_name,
        "display_name": integration.display_name,
        "is_active": integration.is_active,
        "created_at": integration.created_at.isoformat(),
    }


@router.delete("/{integration_id}", status_code=status.HTTP_204_NO_CONTENT)
async def disconnect_integration(
    integration_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Integration).where(
            Integration.id == integration_id,
            Integration.user_id == current_user.id,
        )
    )
    integration = result.scalar_one_or_none()
    if not integration:
        raise HTTPException(status_code=404, detail="Integration not found")

    await db.delete(integration)
    await db.commit()
