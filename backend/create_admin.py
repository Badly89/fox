import bcrypt
import secrets
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from config import settings
from auth.db_models import User, Base

# Подключение к БД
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
        }
    )

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def create_admin():
    db = SessionLocal()
    try:
        # Удаляем существующего админа
        db.query(User).filter(User.username == "admin").delete()
        db.commit()
        
        # Создаем нового админа
        password = "Yjz,hmcr89"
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
        print("✅ Администратор успешно создан!")
        print(f"   Username: admin")
        print(f"   Password: password")
        
    except Exception as e:
        print(f"❌ Ошибка: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_admin()