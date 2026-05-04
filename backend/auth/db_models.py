from sqlalchemy import create_engine, Column, String, Boolean, DateTime, Integer, Text, JSON, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from sqlalchemy.sql import func
from datetime import datetime

from config import settings

Base = declarative_base()

# Создаем engine
def get_engine():
    return create_engine(
        f"mysql+pymysql://",
        connect_args={
            "host": settings.DB_HOST,
            "port": settings.DB_PORT,
            "user": settings.DB_USER,
            "password": settings.DB_PASSWORD,
            "database": settings.DB_NAME,
            "charset": "utf8mb4",
        },
        pool_pre_ping=True,
        pool_recycle=3600
    )

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

class User(Base):
    __tablename__ = "users"
    
    id = Column(String(64), primary_key=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(100), unique=True, nullable=False, index=True)
    full_name = Column(String(100), nullable=False)
    password_hash = Column(String(255), nullable=False)
    password_salt = Column(String(64), nullable=False)
    role = Column(String(20), nullable=False, default="viewer")  # Используем String вместо Enum
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    last_login = Column(DateTime, nullable=True)
    
    tokens = relationship("Token", back_populates="user", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user")
    table_permissions = relationship("TablePermission", back_populates="user", cascade="all, delete-orphan")

class Token(Base):
    __tablename__ = "tokens"
    
    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    token = Column(String(255), unique=True, nullable=False, index=True)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    is_revoked = Column(Boolean, default=False)
    
    user = relationship("User", back_populates="tokens")

class AuditLog(Base):
    __tablename__ = "audit_log"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=True)
    action = Column(String(50), nullable=False)
    details = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    
    user = relationship("User", back_populates="audit_logs")

class TablePermission(Base):
    __tablename__ = "table_permissions"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    table_name = Column(String(100), nullable=False)
    can_view = Column(Boolean, default=True)
    can_edit = Column(Boolean, default=False)
    can_delete = Column(Boolean, default=False)
    granted_at = Column(DateTime, server_default=func.now())
    granted_by = Column(String(64), nullable=True)
    
    user = relationship("User", back_populates="table_permissions")

# Создание таблиц
# В функции init_db замените создание админа на:

def init_db():
    """Инициализация базы данных"""
    print(f"🔧 Подключение к БД: {settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_NAME}")
    
    # Проверяем подключение
    try:
        with engine.connect() as conn:
            from sqlalchemy import text
            conn.execute(text("SELECT 1"))
        print("✅ Подключение к базе данных установлено")
    except Exception as e:
        print(f"❌ Ошибка подключения к БД: {e}")
        return
    
    # Создаем таблицы если их нет
    Base.metadata.create_all(bind=engine)
    print("✅ Таблицы проверены/созданы")
    
    # Создаем администратора по умолчанию, если его нет
    from sqlalchemy.orm import Session
    from sqlalchemy import text
    import bcrypt
    import secrets
    
    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.username == "admin").first()
        if not admin:
            password = "password"
            salt = bcrypt.gensalt()
            password_hash = bcrypt.hashpw(password.encode('utf-8'), salt)
            
            admin = User(
                id=secrets.token_urlsafe(16),
                username="admin",
                email="admin@example.com",
                full_name="Системный администратор",
                password_hash=password_hash.decode('utf-8'),
                password_salt=salt.decode('utf-8'),
                role="admin",
                is_active=True
            )
            db.add(admin)
            db.commit()
            print("✅ Администратор по умолчанию создан (admin/password)")
        else:
            # Проверяем и обновляем пароль если он некорректный
            try:
                test_hash = admin.password_hash.encode('utf-8')
                bcrypt.checkpw(b'test', test_hash)
            except Exception as e:
                print(f"⚠️ Пароль администратора поврежден, пересоздаем...")
                password = "password"
                salt = bcrypt.gensalt()
                password_hash = bcrypt.hashpw(password.encode('utf-8'), salt)
                admin.password_hash = password_hash.decode('utf-8')
                admin.password_salt = salt.decode('utf-8')
                db.commit()
                print("✅ Пароль администратора обновлен (admin/password)")
            
            print("✅ Администратор уже существует")
    except Exception as e:
        print(f"⚠️ Ошибка при создании администратора: {e}")
        db.rollback()
    finally:
        db.close()

def get_db():
    db = SessionLocal()
    try:
        yield db
    except Exception as e:
        db.rollback()
        raise e
    finally:
        db.close()