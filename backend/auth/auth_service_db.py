from sqlalchemy.orm import Session
from datetime import datetime
from .db_models import User, Token
from .models import UserRole, Permission, ROLE_PERMISSIONS

class AuthServiceDB:
    def __init__(self, db: Session):
        self.db = db
    
    def verify_token(self, token_value: str) -> User:
        """Проверка токена"""
        token = self.db.query(Token).filter(
            Token.token == token_value,
            Token.is_revoked == False,
            Token.expires_at > datetime.now()
        ).first()
        
        if not token:
            return None
        
        return token.user
    
    def has_permission(self, user: User, permission: Permission) -> bool:
        """Проверка прав пользователя"""
        if not user or not user.is_active:
            return False
        
        # Админ имеет все права
        if user.role == "admin":
            return True
        
        # Получаем права по роли
        role_map = {
            "admin": UserRole.ADMIN,
            "responsible": UserRole.RESPONSIBLE,
            "viewer": UserRole.VIEWER
        }
        user_role = role_map.get(user.role, UserRole.VIEWER)
        role_permissions = ROLE_PERMISSIONS.get(user_role, [])
        
        return permission in role_permissions