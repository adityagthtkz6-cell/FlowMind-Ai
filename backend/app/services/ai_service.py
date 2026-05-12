import json
from typing import Any, Dict, List, Optional
import httpx
from app.core.config import settings
import structlog

logger = structlog.get_logger()

AVAILABLE_MODELS = [
    {"id": "anthropic/claude-3-5-sonnet-20241022", "name": "Claude 3.5 Sonnet", "provider": "Anthropic", "context": 200000},
    {"id": "anthropic/claude-3-haiku", "name": "Claude 3 Haiku", "provider": "Anthropic", "context": 200000},
    {"id": "openai/gpt-4o", "name": "GPT-4o", "provider": "OpenAI", "context": 128000},
    {"id": "openai/gpt-4o-mini", "name": "GPT-4o Mini", "provider": "OpenAI", "context": 128000},
    {"id": "openai/gpt-3.5-turbo", "name": "GPT-3.5 Turbo", "provider": "OpenAI", "context": 16385},
    {"id": "google/gemini-pro-1.5", "name": "Gemini Pro 1.5", "provider": "Google", "context": 1000000},
    {"id": "meta-llama/llama-3.1-70b-instruct", "name": "Llama 3.1 70B", "provider": "Meta", "context": 131072},
]


class AIService:
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.OPENROUTER_API_KEY
        self.base_url = settings.OPENROUTER_BASE_URL

    async def complete(
        self,
        messages: List[Dict[str, str]],
        model: str = None,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 2048,
        json_mode: bool = False,
    ) -> Dict[str, Any]:
        if not self.api_key:
            raise ValueError("OpenRouter API key not configured")

        model = model or settings.DEFAULT_AI_MODEL

        all_messages = []
        if system_prompt:
            all_messages.append({"role": "system", "content": system_prompt})
        all_messages.extend(messages)

        payload: Dict[str, Any] = {
            "model": model,
            "messages": all_messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": settings.FRONTEND_URL,
            "X-Title": settings.APP_NAME,
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                f"{self.base_url}/chat/completions",
                json=payload,
                headers=headers,
            )
            response.raise_for_status()
            data = response.json()

        choice = data["choices"][0]
        content = choice["message"]["content"]
        usage = data.get("usage", {})

        return {
            "content": content,
            "model": model,
            "tokens_used": usage.get("total_tokens", 0),
            "prompt_tokens": usage.get("prompt_tokens", 0),
            "completion_tokens": usage.get("completion_tokens", 0),
            "finish_reason": choice.get("finish_reason", "stop"),
        }

    async def generate_workflow_suggestion(self, description: str) -> Dict[str, Any]:
        prompt = f"""You are an AI workflow automation expert. Based on the following description, generate a complete workflow configuration.

Description: {description}

Generate a JSON response with this exact structure:
{{
  "name": "workflow name",
  "description": "workflow description",
  "nodes": [
    {{
      "id": "node_1",
      "type": "trigger",
      "position": {{"x": 100, "y": 100}},
      "data": {{
        "label": "Trigger",
        "type": "trigger",
        "config": {{}}
      }}
    }}
  ],
  "edges": [
    {{
      "id": "edge_1",
      "source": "node_1",
      "target": "node_2"
    }}
  ],
  "explanation": "how this workflow works"
}}

Node types available: trigger, http_request, ai_agent, email, whatsapp, delay, condition, database, webhook, google_sheets, transform

Return ONLY valid JSON."""

        result = await self.complete(
            messages=[{"role": "user", "content": prompt}],
            model="openai/gpt-4o-mini",
            temperature=0.3,
            max_tokens=4096,
            json_mode=True,
        )

        content = result["content"]
        # Extract JSON from markdown code blocks if present
        import re
        match = re.search(r"```(?:json)?\s*({.*?})\s*```", content, re.DOTALL)
        if match:
            content = match.group(1)
        try:
            parsed = json.loads(content)
            return {**parsed, "tokens_used": result["tokens_used"]}
        except json.JSONDecodeError:
            raise ValueError("Failed to generate valid workflow JSON")

    async def analyze_document(
        self, text: str, task: str = "summarize", question: Optional[str] = None
    ) -> Dict[str, Any]:
        if task == "summarize":
            prompt = f"Please provide a comprehensive summary of the following document:\n\n{text[:10000]}"
        elif task == "extract":
            prompt = f"Extract all key information, data points, and facts from this document:\n\n{text[:10000]}"
        elif task == "qa" and question:
            prompt = f"Based on the following document, answer this question: {question}\n\nDocument:\n{text[:10000]}"
        else:
            prompt = f"Analyze the following document:\n\n{text[:10000]}"

        result = await self.complete(
            messages=[{"role": "user", "content": prompt}],
            system_prompt="You are a document analysis expert. Provide clear, structured, and accurate analysis.",
            temperature=0.3,
            max_tokens=2048,
        )

        return {
            "result": result["content"],
            "tokens_used": result["tokens_used"],
        }

    def get_available_models(self) -> List[Dict[str, Any]]:
        return AVAILABLE_MODELS
