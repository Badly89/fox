from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from services.data_service import DataService
import asyncio
import json
import logging

logger = logging.getLogger(__name__)
router = APIRouter(tags=["WebSocket"])

class ConnectionManager:
    """Управление WebSocket соединениями"""
    
    def __init__(self):
        self.active_connections: list[WebSocket] = []
        
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"Client connected. Total: {len(self.active_connections)}")
        
    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"Client disconnected. Total: {len(self.active_connections)}")
        
    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)
        
    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.error(f"Error broadcasting to client: {e}")

manager = ConnectionManager()
data_service = DataService()

@router.websocket("/ws/live")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket эндпоинт для real-time обновлений"""
    await manager.connect(websocket)
    
    try:
        # Отправляем начальные данные
        initial_data = data_service.get_structured_data()
        await manager.send_personal_message(
            json.dumps({"type": "init", "data": initial_data}),
            websocket
        )
        
        # Периодические обновления
        last_update = None
        
        while True:
            # Получаем свежие данные
            current_data = data_service.get_structured_data()
            
            # Отправляем только если данные изменились
            if current_data != last_update:
                await manager.send_personal_message(
                    json.dumps({
                        "type": "update",
                        "data": current_data,
                        "timestamp": asyncio.get_event_loop().time()
                    }),
                    websocket
                )
                last_update = current_data
            
            # Ждем 3 секунды перед следующим обновлением
            await asyncio.sleep(3)
            
            # Проверяем сообщения от клиента
            try:
                message = await asyncio.wait_for(
                    websocket.receive_text(),
                    timeout=0.1
                )
                # Обрабатываем команды от клиента
                await handle_client_command(message, websocket)
            except asyncio.TimeoutError:
                pass
            except WebSocketDisconnect:
                break
                
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(websocket)

async def handle_client_command(command: str, websocket: WebSocket):
    """Обработка команд от клиента через WebSocket"""
    try:
        data = json.loads(command)
        cmd_type = data.get("type")
        
        if cmd_type == "subscribe":
            table = data.get("table")
            await manager.send_personal_message(
                json.dumps({"type": "subscribed", "table": table}),
                websocket
            )
        elif cmd_type == "get_stats":
            stats = data_service.get_aggregated_data()
            await manager.send_personal_message(
                json.dumps({"type": "stats", "data": stats}),
                websocket
            )
        elif cmd_type == "ping":
            await manager.send_personal_message(
                json.dumps({"type": "pong", "timestamp": asyncio.get_event_loop().time()}),
                websocket
            )
    except json.JSONDecodeError:
        logger.warning(f"Invalid JSON command: {command}")
    except Exception as e:
        logger.error(f"Error handling client command: {e}")

@router.get("/ws/stats")
async def get_websocket_stats():
    """Получение статистики WebSocket соединений"""
    return {
        "active_connections": len(manager.active_connections),
        "status": "running"
    }