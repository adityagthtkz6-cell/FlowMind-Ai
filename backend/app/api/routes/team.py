import secrets
from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete
from pydantic import BaseModel, EmailStr
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_admin
from app.models.user import User, Workspace, UserRole
from app.models.integration import TeamInvite
from app.services.email_service import EmailService

router = APIRouter(prefix="/team", tags=["Team"])


class InviteMemberRequest(BaseModel):
    email: EmailStr
    role: str = "member"


class UpdateMemberRequest(BaseModel):
    role: Optional[str] = None
    is_active: Optional[bool] = None


@router.get("/members")
async def get_team_members(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.workspace_id:
        return {"members": []}

    result = await db.execute(
        select(User).where(User.workspace_id == current_user.workspace_id)
    )
    members = result.scalars().all()

    return {
        "members": [
            {
                "id": m.id,
                "email": m.email,
                "username": m.username,
                "full_name": m.full_name,
                "role": m.role,
                "is_active": m.is_active,
                "avatar_url": m.avatar_url,
                "last_login": m.last_login.isoformat() if m.last_login else None,
                "created_at": m.created_at.isoformat(),
            }
            for m in members
        ]
    }


@router.post("/invite")
async def invite_member(
    data: InviteMemberRequest,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.workspace_id:
        raise HTTPException(status_code=400, detail="No workspace found")

    # Get workspace
    wf_result = await db.execute(
        select(Workspace).where(Workspace.id == current_user.workspace_id)
    )
    workspace = wf_result.scalar_one_or_none()

    # Check if user already in workspace
    existing_result = await db.execute(
        select(User).where(User.email == data.email, User.workspace_id == current_user.workspace_id)
    )
    if existing_result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="User already in workspace")

    invite_token = secrets.token_urlsafe(32)
    invite = TeamInvite(
        workspace_id=current_user.workspace_id,
        invited_by=current_user.id,
        email=data.email,
        role=data.role,
        token=invite_token,
        expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db.add(invite)
    await db.commit()

    # Send invite email
    try:
        email_service = EmailService()
        await email_service.send_team_invite_email(
            to=data.email,
            inviter_name=current_user.full_name,
            workspace_name=workspace.name if workspace else "FlowMind AI",
            invite_token=invite_token,
        )
    except Exception:
        pass

    return {
        "message": f"Invitation sent to {data.email}",
        "invite_token": invite_token,
    }


@router.get("/invites")
async def get_pending_invites(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(TeamInvite).where(
            TeamInvite.workspace_id == current_user.workspace_id,
            TeamInvite.is_accepted == False,
        )
    )
    invites = result.scalars().all()

    return {
        "invites": [
            {
                "id": i.id,
                "email": i.email,
                "role": i.role,
                "expires_at": i.expires_at.isoformat(),
                "created_at": i.created_at.isoformat(),
            }
            for i in invites
        ]
    }


@router.post("/accept-invite")
async def accept_invite(
    token: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(TeamInvite).where(
            TeamInvite.token == token,
            TeamInvite.is_accepted == False,
            TeamInvite.email == current_user.email,
        )
    )
    invite = result.scalar_one_or_none()

    if not invite:
        raise HTTPException(status_code=404, detail="Invite not found or already accepted")

    if invite.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Invite has expired")

    await db.execute(
        update(User)
        .where(User.id == current_user.id)
        .values(workspace_id=invite.workspace_id, role=invite.role)
    )
    await db.execute(
        update(TeamInvite).where(TeamInvite.id == invite.id).values(is_accepted=True)
    )
    await db.commit()

    return {"message": "Successfully joined workspace"}


@router.delete("/members/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_member(
    member_id: str,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    if member_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot remove yourself from the workspace")

    result = await db.execute(
        select(User).where(
            User.id == member_id,
            User.workspace_id == current_user.workspace_id,
        )
    )
    member = result.scalar_one_or_none()

    if not member:
        raise HTTPException(status_code=404, detail="Member not found in workspace")

    await db.execute(
        update(User).where(User.id == member_id).values(workspace_id=None)
    )
    await db.commit()
