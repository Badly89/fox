from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum

class TableName(str, Enum):
    """Доступные таблицы в Ditable"""
    BOGDANOVICH_OA = "Богданович ОА"
    SKVORTSOVA_ON = "Скворцова ОН"
    REGISTRATION = "Регистрация"
    MAILING_LIST = "Список рассылки"
    QUESTIONS_REF = "Справочник вопросы"
    DIVISIONS_REF = "Справочник подразделения"

class FilterParams(BaseModel):
    """Параметры фильтрации"""
    field: str
    value: Any
    operator: str = Field(default="eq", description="eq, ne, gt, lt, contains")

class PaginationParams(BaseModel):
    """Параметры пагинации"""
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=200)
    
    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size
    
    @property
    def limit(self) -> int:
        return self.page_size

class RegistrationRecord(BaseModel):
    """Модель записи регистрации"""
    id: Optional[str]
    podrazdelenie: Optional[str]
    podrazdelenie_data: Optional[Dict]
    vopros: Optional[str]
    vopros_data: Optional[Dict]
    created_at: Optional[datetime]
    status: Optional[str] = "Новая"
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

class DivisionRecord(BaseModel):
    """Модель подразделения"""
    id: Optional[str]
    name: str
    code: Optional[str]
    parent_id: Optional[str]
    
class QuestionRecord(BaseModel):
    """Модель вопроса"""
    id: Optional[str]
    name: str
    category: Optional[str]
    sort_order: Optional[int]

class ApiResponse(BaseModel):
    """Стандартный ответ API"""
    success: bool = True
    message: Optional[str] = None
    data: Optional[Any] = None
    error: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.now)
    
class TableDataResponse(BaseModel):
    """Ответ с данными таблицы"""
    table_name: str
    count: int
    page: int
    page_size: int
    total_pages: int
    data: List[Dict]
    
class SearchRequest(BaseModel):
    """Запрос на поиск"""
    query: str
    tables: Optional[List[str]] = None
    case_sensitive: bool = False