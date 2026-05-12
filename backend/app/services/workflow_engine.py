import asyncio
import httpx
import json
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from app.models.workflow import Workflow, WorkflowExecution, ExecutionStatus, WebhookConfig
from app.core.config import settings
import structlog

logger = structlog.get_logger()


class NodeExecutionError(Exception):
    def __init__(self, node_id: str, message: str):
        self.node_id = node_id
        self.message = message
        super().__init__(f"Node {node_id} failed: {message}")


class WorkflowEngine:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.execution_logs: List[Dict[str, Any]] = []
        self.node_results: Dict[str, Any] = {}

    def _log(self, node_id: str, node_type: str, level: str, message: str, data: Any = None):
        entry = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "node_id": node_id,
            "node_type": node_type,
            "level": level,
            "message": message,
            "data": data,
        }
        self.execution_logs.append(entry)
        log_fn = getattr(logger, level.lower(), logger.info)
        log_fn(message, node_id=node_id, node_type=node_type)

    async def execute_workflow(
        self,
        execution_id: str,
        workflow: Workflow,
        input_data: Dict[str, Any],
        test_mode: bool = False,
    ) -> Dict[str, Any]:
        start_time = time.time()
        self.execution_logs = []
        self.node_results = {}
        context = {"input": input_data, "nodes": {}}

        await self._update_execution_status(execution_id, ExecutionStatus.RUNNING)

        try:
            nodes = workflow.nodes
            edges = workflow.edges

            # Build adjacency list
            adjacency: Dict[str, List[str]] = {}
            for edge in edges:
                src = edge.get("source")
                tgt = edge.get("target")
                if src and tgt:
                    adjacency.setdefault(src, []).append(tgt)

            # Find trigger / start nodes
            target_nodes = {e.get("target") for e in edges}
            start_nodes = [n for n in nodes if n.get("id") not in target_nodes]

            if not start_nodes:
                start_nodes = nodes[:1]

            # Execute nodes in topological order
            visited = set()
            queue = list(start_nodes)

            while queue:
                node = queue.pop(0)
                node_id = node.get("id")

                if node_id in visited:
                    continue
                visited.add(node_id)

                result = await self._execute_node(node, context, test_mode)
                self.node_results[node_id] = result
                context["nodes"][node_id] = result

                # Handle conditional branching
                if result.get("_branch"):
                    branch = result["_branch"]
                    for edge in edges:
                        if edge.get("source") == node_id and edge.get("sourceHandle") == branch:
                            next_node_id = edge.get("target")
                            next_node = next((n for n in nodes if n.get("id") == next_node_id), None)
                            if next_node and next_node_id not in visited:
                                queue.append(next_node)
                else:
                    for next_node_id in adjacency.get(node_id, []):
                        next_node = next((n for n in nodes if n.get("id") == next_node_id), None)
                        if next_node and next_node_id not in visited:
                            queue.append(next_node)

            duration_ms = int((time.time() - start_time) * 1000)
            total_tokens = sum(
                r.get("tokens_used", 0)
                for r in self.node_results.values()
                if isinstance(r, dict)
            )

            output_data = {
                k: v for k, v in self.node_results.items()
                if not str(k).startswith("_")
            }

            await self._complete_execution(
                execution_id=execution_id,
                status=ExecutionStatus.SUCCESS,
                output_data=output_data,
                duration_ms=duration_ms,
                tokens_used=total_tokens,
            )

            return {"status": "success", "output": output_data, "duration_ms": duration_ms}

        except NodeExecutionError as e:
            duration_ms = int((time.time() - start_time) * 1000)
            self._log(e.node_id, "unknown", "error", f"Execution failed: {e.message}")
            await self._complete_execution(
                execution_id=execution_id,
                status=ExecutionStatus.FAILED,
                error_message=e.message,
                duration_ms=duration_ms,
            )
            raise
        except Exception as e:
            duration_ms = int((time.time() - start_time) * 1000)
            self._log("engine", "engine", "error", f"Unexpected error: {str(e)}")
            await self._complete_execution(
                execution_id=execution_id,
                status=ExecutionStatus.FAILED,
                error_message=str(e),
                duration_ms=duration_ms,
            )
            raise

    async def _execute_node(
        self, node: Dict[str, Any], context: Dict[str, Any], test_mode: bool
    ) -> Dict[str, Any]:
        node_id = node.get("id")
        node_type = node.get("type", "unknown")
        node_data = node.get("data", {})
        config = node_data.get("config", {})

        self._log(node_id, node_type, "info", f"Executing node: {node_data.get('label', node_id)}")

        handlers = {
            "trigger": self._execute_trigger,
            "http_request": self._execute_http_request,
            "ai_agent": self._execute_ai_agent,
            "email": self._execute_email,
            "whatsapp": self._execute_whatsapp,
            "delay": self._execute_delay,
            "condition": self._execute_condition,
            "database": self._execute_database,
            "webhook": self._execute_webhook_node,
            "google_sheets": self._execute_google_sheets,
            "transform": self._execute_transform,
        }

        handler = handlers.get(node_type, self._execute_unknown)

        try:
            result = await handler(node_id, config, context, test_mode)
            self._log(node_id, node_type, "info", "Node executed successfully", result)
            return result
        except Exception as e:
            self._log(node_id, node_type, "error", f"Node failed: {str(e)}")
            raise NodeExecutionError(node_id, str(e))

    async def _execute_trigger(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        return {"triggered": True, "input_data": context.get("input", {})}

    async def _execute_http_request(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        if test_mode:
            return {"status_code": 200, "body": {"test": True}, "headers": {}}

        url = self._interpolate(config.get("url", ""), context)
        method = config.get("method", "GET").upper()
        headers = config.get("headers", {})
        body = config.get("body")

        if isinstance(body, str):
            body = self._interpolate(body, context)
            try:
                body = json.loads(body)
            except Exception:
                pass

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.request(
                method=method,
                url=url,
                headers=headers,
                json=body if method not in ["GET", "DELETE"] else None,
                params=body if method in ["GET", "DELETE"] else None,
            )
            try:
                resp_body = response.json()
            except Exception:
                resp_body = response.text

            return {
                "status_code": response.status_code,
                "body": resp_body,
                "headers": dict(response.headers),
            }

    async def _execute_ai_agent(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        if test_mode:
            return {"content": "Test AI response", "tokens_used": 0, "model": "test"}

        from app.services.ai_service import AIService
        ai_service = AIService()

        prompt = self._interpolate(config.get("prompt", ""), context)
        system_prompt = config.get("system_prompt", "You are a helpful AI assistant.")
        raw_model = config.get("model", settings.DEFAULT_AI_MODEL)
        VALID_MODELS = {
            "openai/gpt-4o", "openai/gpt-4o-mini", "openai/gpt-3.5-turbo",
            "anthropic/claude-3-5-sonnet-20241022", "anthropic/claude-3-haiku-20240307",
            "google/gemini-pro-1.5", "meta-llama/llama-3.1-70b-instruct",
        }
        model = raw_model if raw_model in VALID_MODELS else settings.DEFAULT_AI_MODEL
        temperature = float(config.get("temperature", 0.7))
        max_tokens = int(config.get("max_tokens", 2048))
        json_mode = bool(config.get("json_mode", False))

        result = await ai_service.complete(
            messages=[{"role": "user", "content": prompt}],
            system_prompt=system_prompt,
            model=model,
            temperature=temperature,
            max_tokens=max_tokens,
            json_mode=json_mode,
        )

        return {
            "content": result["content"],
            "tokens_used": result.get("tokens_used", 0),
            "model": model,
        }

    async def _execute_email(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        if test_mode:
            return {"sent": True, "to": config.get("to"), "test": True}

        from app.services.email_service import EmailService
        email_service = EmailService()

        to = self._interpolate(config.get("to", ""), context)
        subject = self._interpolate(config.get("subject", ""), context)
        body = self._interpolate(config.get("body", ""), context)

        result = await email_service.send_email(
            to=to,
            subject=subject,
            html_content=body,
        )
        return result

    async def _execute_whatsapp(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        if test_mode:
            return {"sent": True, "to": config.get("to"), "test": True}

        from app.services.whatsapp_service import WhatsAppService
        wa_service = WhatsAppService()

        to = self._interpolate(config.get("to", ""), context)
        message = self._interpolate(config.get("message", ""), context)

        result = await wa_service.send_message(to=to, message=message)
        return result

    async def _execute_delay(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        if not test_mode:
            delay_seconds = int(config.get("seconds", 1))
            await asyncio.sleep(min(delay_seconds, 60))
        return {"delayed": True, "seconds": config.get("seconds", 0)}

    async def _execute_condition(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        condition = config.get("condition", "")
        left = self._interpolate(config.get("left_value", ""), context)
        operator = config.get("operator", "equals")
        right = config.get("right_value", "")

        result = False
        if operator == "equals":
            result = str(left) == str(right)
        elif operator == "not_equals":
            result = str(left) != str(right)
        elif operator == "contains":
            result = str(right) in str(left)
        elif operator == "greater_than":
            try:
                result = float(left) > float(right)
            except (ValueError, TypeError):
                result = False
        elif operator == "less_than":
            try:
                result = float(left) < float(right)
            except (ValueError, TypeError):
                result = False
        elif operator == "is_empty":
            result = not left
        elif operator == "is_not_empty":
            result = bool(left)

        return {
            "result": result,
            "left_value": left,
            "right_value": right,
            "_branch": "true" if result else "false",
        }

    async def _execute_database(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        if test_mode:
            return {"rows": [], "affected": 0, "test": True}
        # Database operations would be implemented here
        return {"rows": [], "affected": 0}

    async def _execute_webhook_node(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        return {"webhook_data": context.get("input", {})}

    async def _execute_google_sheets(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        if test_mode:
            return {"rows": [], "test": True}
        return {"rows": []}

    async def _execute_transform(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        transform_type = config.get("type", "json_extract")
        data = context.get("nodes", {})

        if transform_type == "json_extract":
            path = config.get("path", "")
            parts = path.split(".")
            result = data
            for part in parts:
                if isinstance(result, dict):
                    result = result.get(part)
                else:
                    result = None
                    break
            return {"value": result}

        return {"data": data}

    async def _execute_unknown(self, node_id: str, config: Dict, context: Dict, test_mode: bool):
        return {"executed": True, "config": config}

    def _interpolate(self, template: str, context: Dict) -> str:
        if not isinstance(template, str):
            return str(template)
        try:
            nodes = context.get("nodes", {})
            input_data = context.get("input", {})

            # Replace {{input.key}} patterns
            import re
            def replace_var(match):
                path = match.group(1).strip()
                parts = path.split(".")
                if parts[0] == "input" and len(parts) > 1:
                    val = input_data
                    for p in parts[1:]:
                        if isinstance(val, dict):
                            val = val.get(p, "")
                        else:
                            val = ""
                    return str(val)
                elif parts[0] == "nodes" and len(parts) > 2:
                    node_id = parts[1]
                    val = nodes.get(node_id, {})
                    for p in parts[2:]:
                        if isinstance(val, dict):
                            val = val.get(p, "")
                        else:
                            val = ""
                    return str(val)
                return match.group(0)

            return re.sub(r"\{\{(.+?)\}\}", replace_var, template)
        except Exception:
            return template

    async def _update_execution_status(self, execution_id: str, status: ExecutionStatus):
        updates: Dict[str, Any] = {"status": status}
        if status == ExecutionStatus.RUNNING:
            updates["started_at"] = datetime.now(timezone.utc)

        await self.db.execute(
            update(WorkflowExecution)
            .where(WorkflowExecution.id == execution_id)
            .values(**updates)
        )
        await self.db.commit()

    async def _complete_execution(
        self,
        execution_id: str,
        status: ExecutionStatus,
        output_data: Dict = None,
        error_message: str = None,
        duration_ms: int = None,
        tokens_used: int = 0,
    ):
        await self.db.execute(
            update(WorkflowExecution)
            .where(WorkflowExecution.id == execution_id)
            .values(
                status=status,
                completed_at=datetime.now(timezone.utc),
                output_data=output_data or {},
                error_message=error_message,
                execution_logs=self.execution_logs,
                node_results=self.node_results,
                duration_ms=duration_ms,
                tokens_used=tokens_used,
            )
        )
        await self.db.commit()
