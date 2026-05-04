from fastapi import Request, HTTPException
from starlette.middleware.base import BaseHTTPMiddleware
from typing import Set

from auth.auth_service import auth_service

# Публичные маршруты (не требующие авторизации)
PUBLIC_PATHS: Set[str] = {
    "/",
    "/health",
    "/auth/login",
    "/auth/options",
    "/docs",
    "/openapi.json",
    "/redoc",
}

class AuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Проверяем, является ли путь публичным
        path = request.url.path
        
        # OPTIONS запросы всегда пропускаем (CORS preflight)
        if request.method == "OPTIONS":
            return await call_next(request)
        
        if any(path.startswith(public_path) for public_path in PUBLIC_PATHS):
            return await call_next(request)
        
        # Проверяем токен
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Не авторизован")
        
        token = auth_header.replace("Bearer ", "")
        user = auth_service.verify_token(token)
        if not user:
            raise HTTPException(status_code=401, detail="Недействительный токен")
        
        # Добавляем пользователя в request state
        request.state.user = user
        
        return await call_next(request)