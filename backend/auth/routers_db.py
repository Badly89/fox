from fastapi import APIRouter, HTTPException, Depends, Request
from sqlalchemy.orm import Session
from sqlalchemy import text
import bcrypt
import secrets
from datetime import datetime, timedelta
from typing import List, Dict, Any

from .db_models import get_db, User, Token, TablePermission 
from .models import UserCreate, UserLogin, UserRole, Permission, ROLE_PERMISSIONS
from .dependencies import get_current_user, require_permission

router = APIRouter(prefix="/auth", tags=["auth"])

# ============ Аутентификация ============

@router.post("/login")
async def login(
    login_data: UserLogin,
    request: Request,
    db: Session = Depends(get_db)
):
    """Вход в систему"""
    print(f"🔐 Login attempt: {login_data.username}")
    
    try:
        user = db.query(User).filter(
            (User.username == login_data.username) | (User.email == login_data.username),
            User.is_active == True
        ).first()
        
        if not user:
            print(f"❌ User not found: {login_data.username}")
            raise HTTPException(status_code=401, detail="Неверные учетные данные")
        
        print(f"✅ User found: {user.username}")
        print(f"   Stored hash: {user.password_hash[:30]}...")
        
        # Проверка пароля
        try:
            password_bytes = login_data.password.encode('utf-8')
            hash_bytes = user.password_hash.encode('utf-8')
            
            if bcrypt.checkpw(password_bytes, hash_bytes):
                print("✅ Password verified")
            else:
                print("❌ Password mismatch")
                raise HTTPException(status_code=401, detail="Неверные учетные данные")
        except Exception as e:
            print(f"❌ Bcrypt error: {e}")
            raise HTTPException(status_code=401, detail="Ошибка проверки пароля")
        
        # Обновляем время последнего входа
        user.last_login = datetime.now()
        db.commit()
        
        # Создаем токен
        token_value = secrets.token_urlsafe(32)
        expires_at = datetime.now() + timedelta(days=1)
        
        from .db_models import Token
        token = Token(
            id=secrets.token_urlsafe(16),
            user_id=user.id,
            token=token_value,
            expires_at=expires_at
        )
        db.add(token)
        db.commit()
        
        role_map = {
            "admin": UserRole.ADMIN,
            "responsible": UserRole.RESPONSIBLE,
            "viewer": UserRole.VIEWER
        }
        user_role = role_map.get(user.role, UserRole.VIEWER)
        
        response_data = {
            "access_token": token_value,
            "token_type": "bearer",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "full_name": user.full_name,
                "role": user.role,
                "permissions": [p.value for p in ROLE_PERMISSIONS[user_role]]
            }
        }
        
        print(f"✅ Login successful: {user.username}")
        return response_data
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Login error: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.post("/register")
async def register_user(
    user_data: UserCreate,
    db: Session = Depends(get_db)
):
    """Регистрация нового пользователя"""
    print(f"📝 Register attempt: {user_data.username}")
    
    try:
        # Проверяем существование
        existing = db.query(User).filter(
            (User.username == user_data.username) | (User.email == user_data.email)
        ).first()
        
        if existing:
            raise HTTPException(status_code=400, detail="Пользователь уже существует")
        
        # Хешируем пароль
        import bcrypt
        salt = bcrypt.gensalt()
        password_hash = bcrypt.hashpw(user_data.password.encode('utf-8'), salt)
        
        # Создаем пользователя
        new_user = User(
            id=secrets.token_urlsafe(16),
            username=user_data.username,
            email=user_data.email,
            full_name=user_data.full_name,
            password_hash=password_hash.decode('utf-8'),
            password_salt=salt.decode('utf-8'),
            role=user_data.role.value if hasattr(user_data.role, 'value') else user_data.role,
            is_active=True
        )
        
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        
        # Создаем права по умолчанию для всех таблиц
        from .db_models import TablePermission
        
        # Список всех таблиц
        all_tables = [
            "Регистрация",
            "Справочник подразделения",
            "Справочник вопросы",
            "Список рассылки",
            "Богданович ОА",
            "Скворцова ОН",
        ]
        
        # В зависимости от роли, устанавливаем права
        if new_user.role == "admin":
            # Админ имеет полный доступ ко всем таблицам (но мы не создаем записи, так как админ и так всё видит)
            pass
        elif new_user.role == "responsible":
            # Ответственный - доступ ко всем таблицам на просмотр и редактирование
            for table_name in all_tables:
                permission = TablePermission(
                    user_id=new_user.id,
                    table_name=table_name,
                    can_view=True,
                    can_edit=True,
                    can_delete=False
                )
                db.add(permission)
        else:
            # Наблюдатель - только просмотр основных таблиц
            main_tables = ["Регистрация", "Богданович ОА", "Скворцова ОН"]
            for table_name in main_tables:
                permission = TablePermission(
                    user_id=new_user.id,
                    table_name=table_name,
                    can_view=True,
                    can_edit=False,
                    can_delete=False
                )
                db.add(permission)
        
        db.commit()
        
        print(f"✅ User created: {user_data.username}")
        print(f"   Role: {new_user.role}")
        print(f"   Permissions created for {len(all_tables)} tables")
        
        return {"message": "Пользователь создан", "user_id": new_user.id}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Register error: {e}")
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# ============ Управление пользователями ============

@router.get("/users")
async def get_all_users(
    db: Session = Depends(get_db)
):
    """Получение списка всех пользователей"""
    users = db.query(User).all()
    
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

@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: str,
    role: str,
    db: Session = Depends(get_db)
):
    """Обновление роли пользователя"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    user.role = role
    db.commit()
    
    return {"message": "Роль обновлена"}

@router.delete("/users/{user_id}")
async def delete_user(
    user_id: str,
    db: Session = Depends(get_db)
):
    """Удаление пользователя"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    if user.username == "admin":
        raise HTTPException(status_code=403, detail="Нельзя удалить администратора")
    
    db.delete(user)
    db.commit()
    
    return {"message": "Пользователь удален"}

@router.put("/users/{user_id}/password")
async def change_user_password(
    user_id: str,
    password_data: dict,
    current_user: User = Depends(get_current_user),  # ← убрали require_permission
    db: Session = Depends(get_db)
):
    """Смена пароля пользователя (пользователь может менять свой пароль)"""
    # Проверяем, что пользователь меняет свой пароль или админ
    if current_user.id != user_id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    new_password = password_data.get("password")
    if not new_password or len(new_password) < 6:
        raise HTTPException(status_code=400, detail="Пароль должен быть не менее 6 символов")
    
    salt = bcrypt.gensalt()
    password_hash = bcrypt.hashpw(new_password.encode('utf-8'), salt)
    
    user.password_hash = password_hash.decode('utf-8')
    user.password_salt = salt.decode('utf-8')
    db.commit()
    
    return {"message": "Пароль успешно изменен"}


@router.put("/users/{user_id}/profile")
async def update_user_profile(
    user_id: str,
    profile_data: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Обновление профиля пользователя"""
    if current_user.id != user_id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    if "full_name" in profile_data:
        user.full_name = profile_data["full_name"]
    
    db.commit()
    
    return {"message": "Профиль обновлен"}

# ============ Доступные таблицы для пользователя ============

@router.get("/user/tables")
async def get_user_available_tables(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получение списка таблиц, доступных пользователю"""
    
    # Все существующие таблицы
    all_tables = [
        "Регистрация",
        "Справочник подразделения",
        "Справочник вопросы",
        "Список рассылки",
        "Богданович ОА",
        "Скворцова ОН",
    ]
    
    # Основные таблицы (требуют проверки прав)
    main_tables = [ "Богданович ОА", "Скворцова ОН","Регистрация"]
    
    # Справочники и служебные таблицы (доступны только админу)
    hidden_tables = ["Справочник подразделения", "Справочник вопросы", "Список рассылки"]
    
    available_tables = []
    
    # Проверяем права для основных таблиц
    for table in main_tables:
        has_access = False
        
        # Админ имеет доступ ко всему
        if current_user.role == "admin":
            has_access = True
        else:
            # Проверяем права в таблице permissions
            permission = db.query(TablePermission).filter(
                TablePermission.user_id == current_user.id,
                TablePermission.table_name == table,
                TablePermission.can_view == True
            ).first()
            if permission:
                has_access = True
        
        if has_access:
            available_tables.append(table)
    
    # Справочники и служебные таблицы показываем только админу
    if current_user.role == "admin":
        available_tables.extend(hidden_tables)
    
    return {"tables": available_tables}

# ============ Управление правами на таблицы ============

@router.get("/permissions/tables")
async def get_available_tables():
    """Получение списка доступных таблиц"""
    tables = [
        "Регистрация",
        "Справочник подразделения",
        "Справочник вопросы",
        "Список рассылки",
        "Богданович ОА",
        "Скворцова ОН",
    ]
    return {"tables": tables}

@router.get("/permissions/{user_id}")
async def get_user_permissions(
    user_id: str,
    db: Session = Depends(get_db)
):
    """Получение прав пользователя на таблицы"""
    from .db_models import TablePermission  # ← добавить импорт внутри функции
    
    # Получаем пользователя
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    # Админ имеет все права
    if user.role == "admin":
        all_tables = [
            "Регистрация",
            "Справочник подразделения",
            "Справочник вопросы",
            "Список рассылки",
            "Богданович ОА",
            "Скворцова ОН",
        ]
        return [
            {
                "table_name": table,
                "can_view": True,
                "can_edit": True,
                "can_delete": True,
            }
            for table in all_tables
        ]
    
    # Получаем существующие права
    permissions = db.query(TablePermission).filter(
        TablePermission.user_id == user_id
    ).all()
    
    # Если прав нет, создаем по умолчанию
    if not permissions:
        if user.role == "responsible":
            all_tables = [
                "Регистрация",
                "Справочник подразделения",
                "Справочник вопросы",
                "Список рассылки",
                "Богданович ОА",
                "Скворцова ОН",
            ]
            for table_name in all_tables:
                permission = TablePermission(
                    user_id=user_id,
                    table_name=table_name,
                    can_view=True,
                    can_edit=True,
                    can_delete=False
                )
                db.add(permission)
            db.commit()
            permissions = db.query(TablePermission).filter(
                TablePermission.user_id == user_id
            ).all()
        elif user.role == "viewer":
            main_tables = ["Регистрация", "Богданович ОА", "Скворцова ОН"]
            for table_name in main_tables:
                permission = TablePermission(
                    user_id=user_id,
                    table_name=table_name,
                    can_view=True,
                    can_edit=False,
                    can_delete=False
                )
                db.add(permission)
            db.commit()
            permissions = db.query(TablePermission).filter(
                TablePermission.user_id == user_id
            ).all()
    
    return [
        {
            "table_name": p.table_name,
            "can_view": p.can_view,
            "can_edit": p.can_edit,
            "can_delete": p.can_delete,
        }
        for p in permissions
    ]

@router.post("/permissions/{user_id}")
async def set_user_permission(
    user_id: str,
    permission_data: dict,
    db: Session = Depends(get_db)
):
    """Установка прав пользователя на таблицу"""
    from .db_models import TablePermission  # ← добавить импорт внутри функции
    
    table_name = permission_data.get("table_name")
    can_view = permission_data.get("can_view", True)
    can_edit = permission_data.get("can_edit", False)
    can_delete = permission_data.get("can_delete", False)
    
    # Проверяем существует ли пользователь
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    # Ищем существующее разрешение
    permission = db.query(TablePermission).filter(
        TablePermission.user_id == user_id,
        TablePermission.table_name == table_name
    ).first()
    
    if permission:
        permission.can_view = can_view
        permission.can_edit = can_edit
        permission.can_delete = can_delete
        print(f"✅ Updated permission for {user.username} on {table_name}")
    else:
        permission = TablePermission(
            user_id=user_id,
            table_name=table_name,
            can_view=can_view,
            can_edit=can_edit,
            can_delete=can_delete
        )
        db.add(permission)
        print(f"✅ Created permission for {user.username} on {table_name}")
    
    db.commit()
    
    return {"message": "Права установлены"}

@router.post("/permissions/{user_id}/batch")
async def set_user_permissions_batch(
    user_id: str,
    permissions_data: list,
    db: Session = Depends(get_db)
):
    """Массовое установка прав пользователя на таблицы"""
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    for perm_data in permissions_data:
        table_name = perm_data.get("table_name")
        can_view = perm_data.get("can_view", True)
        can_edit = perm_data.get("can_edit", False)
        can_delete = perm_data.get("can_delete", False)
        
        permission = db.query(TablePermission).filter(
            TablePermission.user_id == user_id,
            TablePermission.table_name == table_name
        ).first()
        
        if permission:
            permission.can_view = can_view
            permission.can_edit = can_edit
            permission.can_delete = can_delete
        else:
            permission = TablePermission(
                user_id=user_id,
                table_name=table_name,
                can_view=can_view,
                can_edit=can_edit,
                can_delete=can_delete
            )
            db.add(permission)
    
    db.commit()
    
    return {"message": "Права установлены"}

@router.delete("/permissions/{user_id}/{table_name}")
async def delete_user_permission(
    user_id: str,
    table_name: str,
    db: Session = Depends(get_db)
):
    """Удаление прав пользователя на таблицу"""
    permission = db.query(TablePermission).filter(
        TablePermission.user_id == user_id,
        TablePermission.table_name == table_name
    ).first()
    
    if permission:
        db.delete(permission)
        db.commit()
    
    return {"message": "Права удалены"}

@router.post("/debug/check-password")
async def debug_check_password(
    username: str,
    password: str,
    db: Session = Depends(get_db)
):
    """Отладочный эндпоинт для проверки пароля"""
    user = db.query(User).filter(User.username == username).first()
    if not user:
        return {"error": "User not found"}
    
    
    try:
        is_valid = bcrypt.checkpw(password.encode('utf-8'), user.password_hash.encode('utf-8'))
        return {
            "username": username,
            "password_valid": is_valid,
            "stored_hash_preview": user.password_hash[:30],
            "password_length": len(password)
        }
    except Exception as e:
        return {"error": str(e)}

# ============ Тестовые эндпоинты ============

@router.options("/login")
async def options_login():
    return {"message": "OK"}

@router.get("/test")
async def test_auth(db: Session = Depends(get_db)):
    try:
        result = db.execute(text("SELECT 1")).scalar()
        return {"message": "Auth endpoint works", "db_connection": "ok", "result": result}
    except Exception as e:
        return {"message": "Auth endpoint works", "db_connection": "error", "error": str(e)}