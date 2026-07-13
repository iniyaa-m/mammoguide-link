"""
Agent Orchestrator – coordinates all MammoGuide agents.
Routes requests to appropriate specialized agents based on intent.
"""
from loguru import logger
from typing import Optional


class AgentOrchestrator:
    def __init__(self):
        self.agents = {}

    def register(self, name: str, agent):
        self.agents[name] = agent
        logger.info(f"Agent registered: {name}")

    def get(self, name: str):
        return self.agents.get(name)

    async def route(self, intent: str, payload: dict, user: Optional[dict] = None):
        """Route to appropriate agent based on intent."""
        routing_map = {
            "awareness": "awareness",
            "risk": "risk",
            "voice": "voice",
            "video": "video",
            "hospital": "hospital",
            "reminder": "reminder",
            "followup": "followup",
        }
        agent_name = routing_map.get(intent)
        if not agent_name or agent_name not in self.agents:
            return {"error": f"No agent found for intent: {intent}"}
        return await self.agents[agent_name].handle(payload, user)


orchestrator = AgentOrchestrator()
