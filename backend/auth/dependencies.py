from fastapi import HTTPException, Depends, Header
from typing import Optional
from sqlalchemy.orm import Session
from datetime import datetime

from .db_models import get_db, User, Token, TablePermission
from .models import Permission


async def get_current_user(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> User:
    """Получение текущего пользователя из токена"""
    if not authorization:
        raise HTTPException(status_code=401, detail="Не авторизован")
    
    token_value = authorization.replace("Bearer ", "")
    
    token = db.query(Token).filter(
        Token.token == token_value,
        Token.is_revoked == False,
        Token.expires_at > datetime.now()
    ).first()
    
    if not token:
        raise HTTPException(status_code=401, detail="Недействительный токен")
    
    return token.user


# Алиас для обратной совместимости
current_user_dependency = get_current_user


async def check_table_permission(
    user_id: str, 
    table_name: str, 
    action: str,
    db: Session
) -> bool:
    """
    Проверка прав пользователя на таблицу
    """
    from services.crud_service import CrudService
    crud = CrudService()
    return await crud.check_table_permission(db, user_id, table_name, action)


def require_table_permission(table_name: str, action: str):
    """
    Декоратор для проверки прав на конкретную таблицу
    """
    async def dependency(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db)
    ):
        has_permission = await check_table_permission(
            current_user.id, table_name, action, db
        )
        
        if not has_permission:
            action_text = {
                "view": "просмотр",
                "edit": "редактирование",
                "delete": "удаление"
            }.get(action, action)
            
            raise HTTPException(
                status_code=403, 
                detail=f"Нет прав на {action_text} таблицы {table_name}"
            )
        
        return current_user
    
    return dependency


def require_permission(permission: Permission):
    """Декоратор для проверки прав"""
    async def dependency(current_user: User = Depends(get_current_user)):
        # Админ имеет все права
        if current_user.role == "admin":
            return current_user
        
        # Проверяем права по роли
        allowed_roles = {
            Permission.VIEW_DATA: ["admin", "responsible", "viewer"],
            Permission.EDIT_DATA: ["admin", "responsible"],
            Permission.DELETE_DATA: ["admin"],
            Permission.MANAGE_USERS: ["admin"],
            Permission.MANAGE_ROLES: ["admin"],
            Permission.EXPORT_DATA: ["admin", "responsible"],
            Permission.GROUP_DATA: ["admin", "responsible", "viewer"],
        }
        
        if permission in allowed_roles and current_user.role in allowed_roles[permission]:
            return current_user
        
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    return dependency