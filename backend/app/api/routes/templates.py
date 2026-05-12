from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.workflow import Workflow, WorkflowStatus

router = APIRouter(prefix="/templates", tags=["Templates"])

BUILT_IN_TEMPLATES = [
    {
        "id": "tpl_lead_qualification",
        "name": "AI Lead Qualification",
        "description": "Automatically qualify leads using AI scoring based on company size, industry, and budget.",
        "category": "sales",
        "tags": ["ai", "sales", "crm"],
        "nodes": [
            {"id": "n1", "type": "trigger", "position": {"x": 100, "y": 200}, "data": {"label": "Webhook Trigger", "type": "trigger", "config": {}}},
            {"id": "n2", "type": "ai_agent", "position": {"x": 350, "y": 200}, "data": {"label": "Score Lead", "type": "ai_agent", "config": {"prompt": "Analyze this lead and score it from 1-100: {{input.body}}", "model": "openai/gpt-4o-mini", "temperature": 0.3}}},
            {"id": "n3", "type": "condition", "position": {"x": 600, "y": 200}, "data": {"label": "High Score?", "type": "condition", "config": {"left_value": "{{nodes.n2.content}}", "operator": "contains", "right_value": "high"}}},
            {"id": "n4", "type": "email", "position": {"x": 850, "y": 100}, "data": {"label": "Notify Sales", "type": "email", "config": {"to": "sales@company.com", "subject": "Hot Lead Alert!", "body": "A high-quality lead has been identified."}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
            {"id": "e3", "source": "n3", "target": "n4", "sourceHandle": "true"},
        ],
        "use_count": 342,
    },
    {
        "id": "tpl_ai_support",
        "name": "AI Customer Support",
        "description": "Auto-respond to customer inquiries using AI with context from your knowledge base.",
        "category": "support",
        "tags": ["ai", "support", "email"],
        "nodes": [
            {"id": "n1", "type": "trigger", "position": {"x": 100, "y": 200}, "data": {"label": "Email Trigger", "type": "trigger", "config": {}}},
            {"id": "n2", "type": "ai_agent", "position": {"x": 350, "y": 200}, "data": {"label": "Generate Response", "type": "ai_agent", "config": {"prompt": "You are a helpful customer support agent. Respond to: {{input.body.message}}", "model": "openai/gpt-4o-mini", "temperature": 0.5}}},
            {"id": "n3", "type": "email", "position": {"x": 600, "y": 200}, "data": {"label": "Send Response", "type": "email", "config": {"to": "{{input.body.from}}", "subject": "Re: {{input.body.subject}}", "body": "{{nodes.n2.content}}"}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
        ],
        "use_count": 521,
    },
    {
        "id": "tpl_whatsapp_autoresponder",
        "name": "WhatsApp AI Autoresponder",
        "description": "Automatically respond to WhatsApp messages using AI for 24/7 customer engagement.",
        "category": "communication",
        "tags": ["whatsapp", "ai", "automation"],
        "nodes": [
            {"id": "n1", "type": "webhook", "position": {"x": 100, "y": 200}, "data": {"label": "WhatsApp Webhook", "type": "webhook", "config": {}}},
            {"id": "n2", "type": "ai_agent", "position": {"x": 350, "y": 200}, "data": {"label": "Generate Reply", "type": "ai_agent", "config": {"prompt": "Reply to this WhatsApp message professionally: {{input.body.message}}", "model": "openai/gpt-4o-mini", "temperature": 0.7}}},
            {"id": "n3", "type": "whatsapp", "position": {"x": 600, "y": 200}, "data": {"label": "Send WhatsApp", "type": "whatsapp", "config": {"to": "{{input.body.from}}", "message": "{{nodes.n2.content}}"}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
        ],
        "use_count": 289,
    },
    {
        "id": "tpl_invoice_automation",
        "name": "Invoice Processing Automation",
        "description": "Extract data from uploaded invoices using AI and automatically update your records.",
        "category": "finance",
        "tags": ["ai", "finance", "documents"],
        "nodes": [
            {"id": "n1", "type": "trigger", "position": {"x": 100, "y": 200}, "data": {"label": "File Upload Trigger", "type": "trigger", "config": {}}},
            {"id": "n2", "type": "ai_agent", "position": {"x": 350, "y": 200}, "data": {"label": "Extract Invoice Data", "type": "ai_agent", "config": {"prompt": "Extract invoice number, amount, date, vendor from: {{input.body}}", "model": "openai/gpt-4o-mini", "temperature": 0.1, "json_mode": True}}},
            {"id": "n3", "type": "database", "position": {"x": 600, "y": 200}, "data": {"label": "Save to DB", "type": "database", "config": {"operation": "insert", "table": "invoices"}}},
            {"id": "n4", "type": "email", "position": {"x": 850, "y": 200}, "data": {"label": "Send Confirmation", "type": "email", "config": {"to": "finance@company.com", "subject": "Invoice Processed", "body": "Invoice has been processed and saved."}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
            {"id": "e3", "source": "n3", "target": "n4"},
        ],
        "use_count": 178,
    },
    {
        "id": "tpl_email_followup",
        "name": "Email Follow-up Sequence",
        "description": "Automated multi-step email follow-up sequences with AI-personalized content.",
        "category": "marketing",
        "tags": ["email", "marketing", "automation"],
        "nodes": [
            {"id": "n1", "type": "trigger", "position": {"x": 100, "y": 200}, "data": {"label": "New Contact", "type": "trigger", "config": {}}},
            {"id": "n2", "type": "email", "position": {"x": 350, "y": 200}, "data": {"label": "Welcome Email", "type": "email", "config": {"to": "{{input.body.email}}", "subject": "Welcome!", "body": "Welcome to our platform!"}}},
            {"id": "n3", "type": "delay", "position": {"x": 600, "y": 200}, "data": {"label": "Wait 3 Days", "type": "delay", "config": {"seconds": 259200}}},
            {"id": "n4", "type": "ai_agent", "position": {"x": 850, "y": 200}, "data": {"label": "Generate Follow-up", "type": "ai_agent", "config": {"prompt": "Write a follow-up email for {{input.body.name}} who signed up 3 days ago.", "model": "openai/gpt-4o-mini"}}},
            {"id": "n5", "type": "email", "position": {"x": 1100, "y": 200}, "data": {"label": "Send Follow-up", "type": "email", "config": {"to": "{{input.body.email}}", "subject": "Following up...", "body": "{{nodes.n4.content}}"}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
            {"id": "e3", "source": "n3", "target": "n4"},
            {"id": "e4", "source": "n4", "target": "n5"},
        ],
        "use_count": 445,
    },
    {
        "id": "tpl_crm_automation",
        "name": "CRM Data Enrichment",
        "description": "Automatically enrich CRM contacts with AI-researched company information.",
        "category": "sales",
        "tags": ["crm", "ai", "data"],
        "nodes": [
            {"id": "n1", "type": "trigger", "position": {"x": 100, "y": 200}, "data": {"label": "New CRM Contact", "type": "trigger", "config": {}}},
            {"id": "n2", "type": "http_request", "position": {"x": 350, "y": 200}, "data": {"label": "Fetch Company Data", "type": "http_request", "config": {"url": "https://api.example.com/company?domain={{input.body.domain}}", "method": "GET"}}},
            {"id": "n3", "type": "ai_agent", "position": {"x": 600, "y": 200}, "data": {"label": "Enrich Data", "type": "ai_agent", "config": {"prompt": "Summarize this company for sales: {{nodes.n2.body}}", "model": "openai/gpt-4o-mini", "temperature": 0.3}}},
            {"id": "n4", "type": "database", "position": {"x": 850, "y": 200}, "data": {"label": "Update CRM", "type": "database", "config": {"operation": "update", "table": "contacts"}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
            {"id": "e3", "source": "n3", "target": "n4"},
        ],
        "use_count": 267,
    },
    {
        "id": "tpl_employee_onboarding",
        "name": "Employee Onboarding Automation",
        "description": "Automate new employee onboarding with welcome emails, account setup tasks, and HR notifications.",
        "category": "hr",
        "tags": ["hr", "onboarding", "email", "automation"],
        "nodes": [
            {"id": "n1", "type": "trigger", "position": {"x": 100, "y": 200}, "data": {"label": "New Employee Trigger", "type": "trigger", "config": {}}},
            {"id": "n2", "type": "email", "position": {"x": 350, "y": 100}, "data": {"label": "Welcome Email", "type": "email", "config": {"to": "{{input.body.email}}", "subject": "Welcome to the team!", "body": "Hi {{input.body.name}}, welcome aboard!"}}},
            {"id": "n3", "type": "ai_agent", "position": {"x": 350, "y": 300}, "data": {"label": "Generate Onboarding Plan", "type": "ai_agent", "config": {"prompt": "Create a 30-day onboarding plan for a new {{input.body.role}} employee named {{input.body.name}}.", "model": "openai/gpt-4o-mini"}}},
            {"id": "n4", "type": "email", "position": {"x": 600, "y": 200}, "data": {"label": "Notify HR Manager", "type": "email", "config": {"to": "hr@company.com", "subject": "New Employee: {{input.body.name}}", "body": "Onboarding plan: {{nodes.n3.content}}"}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n1", "target": "n3"},
            {"id": "e3", "source": "n3", "target": "n4"},
        ],
        "use_count": 198,
    },
    {
        "id": "tpl_leave_approval",
        "name": "Leave Request Approval",
        "description": "Automate leave request submissions, manager approvals, and HR record updates.",
        "category": "hr",
        "tags": ["hr", "approval", "workflow"],
        "nodes": [
            {"id": "n1", "type": "webhook", "position": {"x": 100, "y": 200}, "data": {"label": "Leave Request", "type": "webhook", "config": {}}},
            {"id": "n2", "type": "ai_agent", "position": {"x": 350, "y": 200}, "data": {"label": "Check Policy", "type": "ai_agent", "config": {"prompt": "Check if this leave request complies with policy: {{input.body}}", "model": "openai/gpt-4o-mini"}}},
            {"id": "n3", "type": "email", "position": {"x": 600, "y": 200}, "data": {"label": "Notify Manager", "type": "email", "config": {"to": "manager@company.com", "subject": "Leave Request Pending", "body": "{{input.body.name}} requested {{input.body.days}} days off."}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
        ],
        "use_count": 134,
    },
    {
        "id": "tpl_ci_cd_notification",
        "name": "CI/CD Pipeline Alerts",
        "description": "Get instant notifications when deployments succeed or fail, with AI-generated summaries.",
        "category": "devops",
        "tags": ["devops", "ci-cd", "notifications", "github"],
        "nodes": [
            {"id": "n1", "type": "webhook", "position": {"x": 100, "y": 200}, "data": {"label": "GitHub Webhook", "type": "webhook", "config": {}}},
            {"id": "n2", "type": "condition", "position": {"x": 350, "y": 200}, "data": {"label": "Build Status?", "type": "condition", "config": {"left_value": "{{input.body.status}}", "operator": "equals", "right_value": "success"}}},
            {"id": "n3", "type": "ai_agent", "position": {"x": 600, "y": 100}, "data": {"label": "Summarize Deploy", "type": "ai_agent", "config": {"prompt": "Summarize this deployment in 2 sentences: {{input.body}}", "model": "openai/gpt-4o-mini"}}},
            {"id": "n4", "type": "email", "position": {"x": 850, "y": 200}, "data": {"label": "Alert Team", "type": "email", "config": {"to": "devops@company.com", "subject": "Deployment {{input.body.status}}", "body": "{{nodes.n3.content}}"}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3", "sourceHandle": "true"},
            {"id": "e3", "source": "n2", "target": "n4", "sourceHandle": "false"},
            {"id": "e4", "source": "n3", "target": "n4"},
        ],
        "use_count": 312,
    },
    {
        "id": "tpl_server_monitor",
        "name": "Server Health Monitoring",
        "description": "Monitor server health endpoints and auto-alert the team when downtime is detected.",
        "category": "devops",
        "tags": ["devops", "monitoring", "alerts"],
        "nodes": [
            {"id": "n1", "type": "trigger", "position": {"x": 100, "y": 200}, "data": {"label": "Schedule Trigger", "type": "trigger", "config": {}}},
            {"id": "n2", "type": "http_request", "position": {"x": 350, "y": 200}, "data": {"label": "Check Health", "type": "http_request", "config": {"url": "{{config.health_url}}", "method": "GET"}}},
            {"id": "n3", "type": "condition", "position": {"x": 600, "y": 200}, "data": {"label": "Is Down?", "type": "condition", "config": {"left_value": "{{nodes.n2.status_code}}", "operator": "not_equals", "right_value": "200"}}},
            {"id": "n4", "type": "email", "position": {"x": 850, "y": 200}, "data": {"label": "Send Alert", "type": "email", "config": {"to": "ops@company.com", "subject": "🚨 Server Down!", "body": "Server health check failed."}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
            {"id": "e3", "source": "n3", "target": "n4", "sourceHandle": "true"},
        ],
        "use_count": 421,
    },
    {
        "id": "tpl_ai_content_generator",
        "name": "AI Content Generator",
        "description": "Generate blog posts, social media content, or marketing copy using AI with your brand voice.",
        "category": "ai",
        "tags": ["ai", "content", "marketing", "writing"],
        "nodes": [
            {"id": "n1", "type": "trigger", "position": {"x": 100, "y": 200}, "data": {"label": "Content Request", "type": "trigger", "config": {}}},
            {"id": "n2", "type": "ai_agent", "position": {"x": 350, "y": 200}, "data": {"label": "Generate Content", "type": "ai_agent", "config": {"prompt": "Write a {{input.body.type}} about {{input.body.topic}} in a {{input.body.tone}} tone.", "model": "openai/gpt-4o-mini", "temperature": 0.8}}},
            {"id": "n3", "type": "email", "position": {"x": 600, "y": 200}, "data": {"label": "Deliver Content", "type": "email", "config": {"to": "{{input.body.email}}", "subject": "Your content is ready!", "body": "{{nodes.n2.content}}"}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
        ],
        "use_count": 567,
    },
    {
        "id": "tpl_ai_data_analyzer",
        "name": "AI Data Analyzer",
        "description": "Automatically analyze incoming data, detect anomalies, and generate AI-powered insights reports.",
        "category": "ai",
        "tags": ["ai", "analytics", "data", "insights"],
        "nodes": [
            {"id": "n1", "type": "webhook", "position": {"x": 100, "y": 200}, "data": {"label": "Data Input", "type": "webhook", "config": {}}},
            {"id": "n2", "type": "ai_agent", "position": {"x": 350, "y": 200}, "data": {"label": "Analyze Data", "type": "ai_agent", "config": {"prompt": "Analyze this dataset and identify key trends, anomalies, and insights: {{input.body.data}}", "model": "openai/gpt-4o-mini", "temperature": 0.2}}},
            {"id": "n3", "type": "database", "position": {"x": 600, "y": 200}, "data": {"label": "Store Insights", "type": "database", "config": {"operation": "insert", "table": "insights"}}},
            {"id": "n4", "type": "email", "position": {"x": 850, "y": 200}, "data": {"label": "Email Report", "type": "email", "config": {"to": "{{input.body.report_to}}", "subject": "AI Insights Report", "body": "{{nodes.n2.content}}"}}},
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"},
            {"id": "e3", "source": "n2", "target": "n4"},
        ],
        "use_count": 389,
    },
]


@router.get("")
async def list_templates(
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    templates = BUILT_IN_TEMPLATES.copy()

    if category:
        templates = [t for t in templates if t["category"] == category]
    if search:
        templates = [
            t for t in templates
            if search.lower() in t["name"].lower() or search.lower() in t["description"].lower()
        ]

    return {"templates": templates, "total": len(templates)}


@router.get("/{template_id}")
async def get_template(template_id: str):
    template = next((t for t in BUILT_IN_TEMPLATES if t["id"] == template_id), None)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template


@router.post("/{template_id}/use")
async def use_template(
    template_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    template = next((t for t in BUILT_IN_TEMPLATES if t["id"] == template_id), None)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")

    workflow = Workflow(
        name=template["name"],
        description=template["description"],
        nodes=template["nodes"],
        edges=template["edges"],
        tags=template["tags"],
        owner_id=current_user.id,
        workspace_id=current_user.workspace_id,
        status=WorkflowStatus.DRAFT,
        is_template=False,
    )
    db.add(workflow)
    await db.commit()
    await db.refresh(workflow)

    return {
        "id": workflow.id,
        "name": workflow.name,
        "message": f"Workflow created from template '{template['name']}'",
    }
