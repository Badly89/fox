from fastapi import FastAPI, HTTPException, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session

from config import settings
from auth.routers_db import router as auth_router
from auth.dependencies import get_current_user, require_permission
from auth.models import User, Permission
from auth.db_models import init_db, get_db
from routers import data_router, crud_router, stats_router, search_router, export_router
from services.data_service import DataService

app = FastAPI(
    title="Ditable Data Service",
    description="Сервис для работы с данными из Ditable",
    version="2.0.0"
)

# ============ CORS НАСТРОЙКИ ============
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8002",
        "http://127.0.0.1:8002",
        "*"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# ============ ИНИЦИАЛИЗАЦИЯ ============
@app.on_event("startup")
async def startup_event():
    init_db()
    print("=" * 50)
    print("✅ Сервер успешно запущен")
    print(f"📍 Адрес: http://{settings.API_HOST}:{settings.API_PORT}")
    print(f"📚 Документация: http://{settings.API_HOST}:{settings.API_PORT}/docs")
    print("=" * 50)

# ============ ПОДКЛЮЧЕНИЕ РОУТЕРОВ ============
app.include_router(auth_router)
app.include_router(data_router)
app.include_router(crud_router)
app.include_router(stats_router)
app.include_router(search_router)
app.include_router(export_router)

# ============ ПУБЛИЧНЫЕ ЭНДПОИНТЫ ============

@app.get("/")
async def root():
    return {
        "service": "Ditable Data Service",
        "version": "2.0.0",
        "status": "running",
        "timestamp": datetime.now().isoformat(),
        "endpoints": {
            "health": "/health",
            "auth": "/auth/login",
            "data": "/api/data",
            "tables": "/api/tables",
            "docs": "/docs"
        }
    }

@app.get("/health")
async def health_check():
    """Проверка здоровья сервиса"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "port": settings.API_PORT,
        "database": "connected"
    }

@app.get("/api/debug/select-options")
async def get_select_options(
    table_name: str,
    column_name: str
):
    """Получение вариантов select поля из метаданных"""
    try:
        from services.ditable_client import DitableClient
        
        client = DitableClient()
        options = client.get_select_options_from_metadata(table_name, column_name)
        
        response = JSONResponse(content={"success": True, "options": options})
        response.headers["Access-Control-Allow-Origin"] = "*"
        return response
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        response = JSONResponse(content={"success": False, "options": [], "error": str(e)})
        response.headers["Access-Control-Allow-Origin"] = "*"
        return response

# ============ ЭНДПОИНТ ДЛЯ ДОБАВЛЕНИЯ ОПЦИИ В SELECT КОЛОНКУ ============

@app.post("/api/table/{table_name}/add-select-option")
async def add_select_option(
    table_name: str,
    column_name: str,
    option_name: str,
    current_user: User = Depends(require_permission(Permission.EDIT_DATA)),
    db: Session = Depends(get_db)
):
    """Добавление новой опции в select колонку"""
    from services.ditable_client import DitableClient
    import random
    
    client = DitableClient()
    
    # Генерируем случайный цвет
    colors = ["#46A1FD", "#59CB74", "#F4667C", "#DC82D2", "#9F8CF1", "#FBD44A", "#ADDF84"]
    color = random.choice(colors)
    
    try:
        result = client.add_select_option(table_name, column_name, option_name, color)
        return JSONResponse(
            content={"success": True, "message": f"Опция '{option_name}' добавлена", "data": result},
            status_code=201
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=True,
        log_level="info"
    )