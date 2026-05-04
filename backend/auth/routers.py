from fastapi import APIRouter, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from typing import List

from .models import UserCreate, UserLogin, UserResponse, UserRole, Permission, User
from .auth_service import auth_service
from .dependencies import get_current_user, require_permission, require_role

router = APIRouter(prefix="/auth", tags=["auth"])

@router.options("/login")
async def options_login():
    """CORS preflight request"""
    return {"message": "OK"}

@router.post("/login")
async def login(login_data: UserLogin):
    """Вход в систему"""
    token = auth_service.login(login_data.username, login_data.password)
    if not token:
        raise HTTPException(status_code=401, detail="Неверные учетные данные")
    return token

@router.post("/logout")
async def logout(current_user: User = Depends(get_current_user)):
    """Выход из системы"""
    return {"message": "Выход выполнен"}

@router.get("/me")
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Получение информации о текущем пользователе"""
    return {
        "id": current_user.id,
        "username": current_user.username,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role,
        "permissions": current_user.permissions,
    }

@router.post("/register")
async def register_user(
    user_data: UserCreate,
    current_user: User = Depends(require_permission(Permission.MANAGE_USERS))
):
    """Регистрация нового пользователя (только для админа)"""
    user = auth_service.register_user(user_data, current_user.role)
    if not user:
        raise HTTPException(status_code=400, detail="Пользователь уже существует")
    return user

@router.get("/users")
async def get_all_users(
    current_user: User = Depends(require_permission(Permission.MANAGE_USERS))
):
    """Получение списка всех пользователей (только для админа)"""
    users = auth_service.get_all_users(current_user.role)
    return [
        {
            "id": u.id,
            "username": u.username,
            "full_name": u.full_name,
            "email": u.email,
            "role": u.role,
            "is_active": u.is_active,
            "last_login": u.last_login,
        }
        for u in users
    ]

@router.put("/users/{username}/role")
async def update_user_role(
    username: str,
    role: UserRole,
    current_user: User = Depends(require_permission(Permission.MANAGE_ROLES))
):
    """Обновление роли пользователя (только для админа)"""
    success = auth_service.update_user_role(username, role, current_user.role)
    if not success:
        raise HTTPException(status_code=400, detail="Не удалось обновить роль")
    return {"message": "Роль обновлена"}

@router.delete("/users/{username}")
async def delete_user(
    username: str,
    current_user: User = Depends(require_permission(Permission.MANAGE_USERS))
):
    """Удаление пользователя (только для админа)"""
    success = auth_service.delete_user(username, current_user.role)
    if not success:
        raise HTTPException(status_code=400, detail="Не удалось удалить пользователя")
    return {"message": "Пользователь удален"}