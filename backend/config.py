import os
from dotenv import load_dotenv
from urllib.parse import quote_plus

load_dotenv()

class Settings:
    # Ditable API
    API_TOKEN: str = os.getenv("API_TOKEN", "cff2f00dcfdd8931ab7e1d5a3ea8377f5e636dfa")
    BASE_UUID: str = os.getenv("BASE_UUID", "65d08730-22fb-45db-b8be-19fb42cbafb2")
    DITABLE_URL: str = os.getenv("DITABLE_URL", "https://ditable.yanao.ru")
    CACHE_TTL: int = int(os.getenv("CACHE_TTL", "300"))
    
    # Database
    DB_HOST: str = os.getenv("DB_HOST", "10.87.0.59")
    DB_PORT: int = int(os.getenv("DB_PORT", "3308"))
    DB_NAME: str = os.getenv("DB_NAME", "ditable_auth")
    DB_USER: str = os.getenv("DB_USER", "fox_app")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "")
    
    # API Server
    API_HOST: str = os.getenv("API_HOST", "0.0.0.0")
    API_PORT: int = int(os.getenv("API_PORT", "8002"))
    
    @property
    def DATABASE_URL(self) -> str:
        # Кодируем пароль для безопасного использования в URL
        encoded_password = quote_plus(self.DB_PASSWORD)
        return f"mysql+pymysql://{self.DB_USER}:{encoded_password}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}?charset=utf8mb4"
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "your-jwt-secret-key")
    
    # Relations
    RELATIONS: dict = {
        "Регистрация": {
            "foreign_keys": {
                "подразделение": "Справочник подразделения",
                "вопрос": "Справочник вопросы"
            }
        },
        "Список рассылки": {
            "foreign_keys": {
                "регистрация_id": "Регистрация"
            }
        }
    }

settings = Settings()

# Вывод для отладки (без показа пароля)
print(f"🔧 Database: {settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_NAME}")
print(f"🔧 User: {settings.DB_USER}")