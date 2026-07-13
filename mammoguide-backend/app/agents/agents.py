import math
from typing import Optional


class HospitalAgent:
    async def handle(self, payload: dict, user: dict = None) -> dict:
        return {"hospitals": []}

    def calculate_distance(self, lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """Haversine formula for distance in km."""
        R = 6371
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        return round(R * c, 2)

    def enrich_with_distance(self, hospitals: list, user_lat: Optional[float], user_lon: Optional[float]) -> list:
        if not user_lat or not user_lon:
            return hospitals
        for h in hospitals:
            if h.get("latitude") and h.get("longitude"):
                h["distance"] = self.calculate_distance(user_lat, user_lon, h["latitude"], h["longitude"])
        return sorted(hospitals, key=lambda x: x.get("distance", 9999))


class FollowUpAgent:
    async def handle(self, payload: dict, user: dict = None) -> dict:
        return {"followups": []}

    def generate_timeline(self, followups: list) -> list:
        """Build timeline events from follow-up records."""
        timeline = []
        for f in followups:
            status = f.get("status", "pending")
            timeline.append({
                "id": str(f.get("_id", "")),
                "date": f.get("last_screening_date") or f.get("created_at", ""),
                "title": f.get("screening_type", "Screening"),
                "status": status,
                "result": f.get("result", ""),
                "doctor": f.get("doctor_name", ""),
                "notes": f.get("notes", ""),
            })
        return sorted(timeline, key=lambda x: x.get("date", ""))

    def calculate_progress(self, followups: list) -> dict:
        total = len(followups)
        if total == 0:
            return {"total": 0, "completed": 0, "missed": 0, "pending": 0, "rate": 0}
        completed = sum(1 for f in followups if f.get("status") == "completed")
        missed = sum(1 for f in followups if f.get("status") == "missed")
        pending = total - completed - missed
        return {
            "total": total,
            "completed": completed,
            "missed": missed,
            "pending": pending,
            "rate": round((completed / total) * 100, 1),
        }


hospital_agent = HospitalAgent()
followup_agent = FollowUpAgent()
