import os
import secrets
from collections import defaultdict
from contextlib import asynccontextmanager
from typing import Any, Dict, List
from dotenv import load_dotenv
from fastapi import FastAPI, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.routes.api import router as api_router
from app.services.feedback_db import init_db

load_dotenv()


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SignBridge AI API",
    version="1.0.0",
    description="Privacy-first backend for optional sentence refinement and consented feedback.",
    lifespan=lifespan,
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,https://signbridge-three-eta.vercel.app",
    ).split(",")
    if origin.strip()
]
allowed_origin_regex = os.getenv(
    "ALLOWED_ORIGIN_REGEX",
    r"^https://.*\.vercel\.app$",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=allowed_origin_regex,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)

app.include_router(api_router)


ROOM_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"


def normalize_room_code(raw: str) -> str:
    cleaned = "".join(ch for ch in raw.strip().upper() if ch.isalnum() or ch in "-_")[:48]
    return cleaned or "SIGNBRIDGE-ROOM-1"


class ConversationRoomManager:
    """In-memory WebSocket relay for real-time multi-user sign & speech rooms."""

    def __init__(self) -> None:
        self.rooms: Dict[str, List[Dict[str, Any]]] = defaultdict(list)

    async def connect(
        self, room_id: str, websocket: WebSocket, name: str, role: str
    ) -> None:
        await websocket.accept()
        self.rooms[room_id].append(
            {
                "ws": websocket,
                "name": name[:32] or "Guest",
                "role": role[:16] or "both",
            }
        )
        await self.broadcast_presence(room_id)

    async def update_member(
        self, room_id: str, websocket: WebSocket, name: str | None, role: str | None
    ) -> None:
        for member in self.rooms.get(room_id, []):
            if member["ws"] is websocket:
                if name is not None and name.strip():
                    member["name"] = name.strip()[:32]
                if role is not None and role.strip():
                    member["role"] = role.strip()[:16]
                break
        await self.broadcast_presence(room_id)

    async def disconnect(self, room_id: str, websocket: WebSocket) -> None:
        members = self.rooms.get(room_id, [])
        self.rooms[room_id] = [m for m in members if m["ws"] is not websocket]
        if not self.rooms[room_id]:
            self.rooms.pop(room_id, None)
            return
        await self.broadcast_presence(room_id)

    def get_room_summary(self, room_id: str) -> Dict[str, Any]:
        conns = self.rooms.get(room_id, [])
        return {
            "room": room_id,
            "participants": len(conns),
            "members": [{"name": m["name"], "role": m["role"]} for m in conns],
        }

    async def broadcast_presence(self, room_id: str) -> None:
        conns = list(self.rooms.get(room_id, []))
        payload = {"type": "room_status", **self.get_room_summary(room_id)}
        dead: List[WebSocket] = []
        for member in conns:
            ws = member["ws"]
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            await self.disconnect(room_id, ws)

    async def broadcast(self, room_id: str, payload: dict, sender: WebSocket) -> None:
        dead: List[WebSocket] = []
        for member in list(self.rooms.get(room_id, [])):
            ws = member["ws"]
            if ws is not sender:
                try:
                    await ws.send_json(payload)
                except Exception:
                    dead.append(ws)
        for ws in dead:
            await self.disconnect(room_id, ws)


room_manager = ConversationRoomManager()


@app.post("/api/rooms")
async def create_room() -> Dict[str, str]:
    suffix = "".join(secrets.choice(ROOM_CODE_ALPHABET) for _ in range(6))
    code = f"SB-{suffix}"
    return {"room_code": code, "ws_path": f"/ws/conversation/{code}"}


@app.get("/api/rooms/{room_id}")
async def room_info(room_id: str) -> Dict[str, Any]:
    safe_room = normalize_room_code(room_id)
    return room_manager.get_room_summary(safe_room)


@app.websocket("/ws/conversation/{room_id}")
async def conversation_websocket(
    websocket: WebSocket,
    room_id: str,
    name: str = Query(default="Guest"),
    role: str = Query(default="both"),
) -> None:
    safe_room = normalize_room_code(room_id)
    await room_manager.connect(safe_room, websocket, name=name, role=role)
    try:
        while True:
            data = await websocket.receive_json()
            if isinstance(data, dict):
                if data.get("type") == "update_profile":
                    await room_manager.update_member(
                        safe_room,
                        websocket,
                        data.get("name"),
                        data.get("role"),
                    )
                else:
                    await room_manager.broadcast(safe_room, data, websocket)
    except WebSocketDisconnect:
        await room_manager.disconnect(safe_room, websocket)
    except Exception:
        await room_manager.disconnect(safe_room, websocket)
