from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr
from enum import Enum

class UserRole(str, Enum):
    ADMIN = "admin"
    RESPONSIBLE = "responsible"
    VIEWER = "viewer"

class User(BaseModel):
    id: str
    email: EmailStr
    username: str
    full_name: str
    role: UserRole
    is_active: bool = True
    created_at: datetime
    last_login: Optional[datetime] = None
    permissions: List[str] = []

class UserCreate(BaseModel):
    email: EmailStr
    username: str
    full_name: str
    password: str
    role: UserRole = UserRole.VIEWER

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: EmailStr
    username: str
    full_name: str
    role: UserRole
    permissions: List[str]

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class Permission(str, Enum):
    VIEW_DATA = "view_data"
    EDIT_DATA = "edit_data"
    DELETE_DATA = "delete_data"
    MANAGE_USERS = "manage_users"
    MANAGE_ROLES = "manage_roles"
    EXPORT_DATA = "export_data"
    GROUP_DATA = "group_data"

# Права по ролям
ROLE_PERMISSIONS = {
    UserRole.ADMIN: [
        Permission.VIEW_DATA,
        Permission.EDIT_DATA,
        Permission.DELETE_DATA,
        Permission.MANAGE_USERS,
        Permission.MANAGE_ROLES,
        Permission.EXPORT_DATA,
        Permission.GROUP_DATA,
    ],
    UserRole.RESPONSIBLE: [
        Permission.VIEW_DATA,
        Permission.EDIT_DATA,
        Permission.EXPORT_DATA,
        Permission.GROUP_DATA,
    ],
    UserRole.VIEWER: [
        Permission.VIEW_DATA,
        Permission.GROUP_DATA,
    ],
}