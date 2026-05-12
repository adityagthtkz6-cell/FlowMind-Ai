from typing import Optional, List, Dict, Any
import httpx
from app.core.config import settings
import structlog

logger = structlog.get_logger()


class EmailService:
    def __init__(self):
        self.api_key = settings.RESEND_API_KEY
        self.from_email = settings.FROM_EMAIL
        self.from_name = settings.FROM_NAME

    async def send_email(
        self,
        to: str | List[str],
        subject: str,
        html_content: str,
        text_content: Optional[str] = None,
        reply_to: Optional[str] = None,
    ) -> Dict[str, Any]:
        if not self.api_key:
            logger.warning("Email service not configured - RESEND_API_KEY missing")
            return {"sent": False, "error": "Email service not configured"}

        to_list = [to] if isinstance(to, str) else to
        payload: Dict[str, Any] = {
            "from": f"{self.from_name} <{self.from_email}>",
            "to": to_list,
            "subject": subject,
            "html": html_content,
        }

        if text_content:
            payload["text"] = text_content
        if reply_to:
            payload["reply_to"] = reply_to

        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.resend.com/emails",
                json=payload,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
            )
            response.raise_for_status()
            data = response.json()
            return {"sent": True, "email_id": data.get("id"), "to": to}

    async def send_welcome_email(self, to: str, full_name: str) -> Dict[str, Any]:
        html = f"""
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center;">
            <h1 style="color: white; margin: 0;">Welcome to FlowMind AI</h1>
          </div>
          <div style="padding: 30px 0;">
            <p>Hi {full_name},</p>
            <p>Welcome to FlowMind AI! You're now part of the future of AI-powered workflow automation.</p>
            <p>With FlowMind AI, you can:</p>
            <ul>
              <li>Create powerful AI-driven workflows</li>
              <li>Automate repetitive tasks</li>
              <li>Connect your favorite apps</li>
              <li>Use AI agents to process data intelligently</li>
            </ul>
            <a href="{settings.FRONTEND_URL}/dashboard" 
               style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                      color: white; padding: 15px 30px; text-decoration: none; 
                      border-radius: 8px; display: inline-block; margin-top: 20px;">
              Get Started
            </a>
          </div>
          <p style="color: #888; font-size: 12px;">FlowMind AI | AI Workflow Automation Platform</p>
        </body>
        </html>
        """
        return await self.send_email(to=to, subject="Welcome to FlowMind AI!", html_content=html)

    async def send_password_reset_email(self, to: str, reset_token: str) -> Dict[str, Any]:
        reset_url = f"{settings.FRONTEND_URL}/reset-password?token={reset_token}"
        html = f"""
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2>Password Reset Request</h2>
          <p>You requested to reset your password for FlowMind AI.</p>
          <p>Click the button below to reset your password:</p>
          <a href="{reset_url}" 
             style="background: #667eea; color: white; padding: 15px 30px; 
                    text-decoration: none; border-radius: 8px; display: inline-block;">
            Reset Password
          </a>
          <p style="color: #888; margin-top: 20px;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
        </body>
        </html>
        """
        return await self.send_email(to=to, subject="Reset Your FlowMind AI Password", html_content=html)

    async def send_team_invite_email(
        self, to: str, inviter_name: str, workspace_name: str, invite_token: str
    ) -> Dict[str, Any]:
        invite_url = f"{settings.FRONTEND_URL}/invite?token={invite_token}"
        html = f"""
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2>You've been invited to FlowMind AI</h2>
          <p>{inviter_name} has invited you to join <strong>{workspace_name}</strong> on FlowMind AI.</p>
          <a href="{invite_url}" 
             style="background: #667eea; color: white; padding: 15px 30px; 
                    text-decoration: none; border-radius: 8px; display: inline-block;">
            Accept Invitation
          </a>
        </body>
        </html>
        """
        return await self.send_email(
            to=to,
            subject=f"{inviter_name} invited you to {workspace_name} on FlowMind AI",
            html_content=html,
        )
