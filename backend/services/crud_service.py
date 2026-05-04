import json
from typing import Dict, Any, List, Optional
from datetime import datetime
from services.ditable_client import DitableClient
from auth.db_models import User, TablePermission

# В начале файла
NUMBERING_CONFIG = {
    "Скворцова ОН": {
        "number_field": "Номер регистрации",
        "date_field": "Дата регистрации",
        "group_by_field": "Вид документа",  # Нумерация по виду документа
        "year_field": "Дата регистрации",      # ← ДОБАВЛЯЕМ привязку к году
        "format": "two_digit"
    },
    "Богданович ОА": {
        "number_field": "Номер регистрации",
        "date_field": "Дата регистрации",
        "group_by_field": None,
        "year_field": "Дата регистрации",  # Нумерация по году
        "format": "two_digit"
    },
    # Другие таблицы...
}

class CrudService:
    """Сервис для CRUD операций с Ditable"""
    
    def __init__(self):
        self.client = DitableClient()
    
    async def check_table_permission(self, db, user_id: str, table_name: str, action: str) -> bool:
        """
        Проверка прав пользователя на таблицу
        """
        from auth.db_models import User, TablePermission
        
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return False
        
        # Админ имеет все права
        if user.role == "admin":
            return True
        
        # Проверяем права в таблице permissions
        permission = db.query(TablePermission).filter(
            TablePermission.user_id == user_id,
            TablePermission.table_name == table_name
        ).first()
        
        if not permission:
            return False
        
        if action == "view":
            return permission.can_view
        elif action == "edit":
            return permission.can_edit
        elif action == "delete":
            return permission.can_delete
        
        return False
    
    
    async def create_row(self, db, table_name: str, row_data: Dict[str, Any], user_id: str) -> Dict[str, Any]:
        """
        Создание новой записи с автоматической нумерацией
        """
        print(f"\n{'='*60}")
        print(f"📝 CrudService.create_row вызван")
        print(f"{'='*60}")
        print(f"📋 Таблица: {table_name}")
        print(f"📦 Исходные данные: {json.dumps(row_data, indent=2, ensure_ascii=False)}")

        # Получаем информацию о пользователе (исполнителе)
        user = db.query(User).filter(User.id == user_id).first()
        if user and user.full_name:
            # Добавляем исполнителя в данные
            row_data["Исполнитель"] = user.full_name
            print(f"   👤 Исполнитель: {user.full_name}")
        
        # Определяем поля
        number_field = "Номер регистрации"
        date_field = "Дата регистрации"
        
        # 1. ГЕНЕРИРУЕМ НОМЕР
        print(f"\n🔢 Генерация номера...")
        
        if table_name == "Скворцова ОН":
            # Для Скворцова - нумерация по виду документа + ГОД
            group_value = row_data.get("Вид документа")
            if group_value:
                print(f"   Вид документа: {group_value}")
                print(f"   Год: {datetime.now().year}")
                new_number = self.get_next_number_by_group_with_year(
                    table_name, number_field, "Вид документа", group_value, date_field
                )
                row_data[number_field] = new_number
                print(f"   ✅ Сгенерирован номер для '{group_value}' в {datetime.now().year} году: {new_number}")
            else:
                print(f"   ⚠️ Вид документа не указан, генерируем общий номер")
                new_number = self.get_next_number_simple(table_name, number_field)
                row_data[number_field] = new_number
                print(f"   ✅ Сгенерирован номер (общий): {new_number}")
        else:
            # Для остальных таблиц - простая нумерация
            new_number = self.get_next_number_simple(table_name, number_field)
            row_data[number_field] = new_number
            print(f"   ✅ Сгенерирован номер: {new_number}")
        
        # 2. УСТАНАВЛИВАЕМ ДАТУ
        current_date = datetime.now().strftime("%Y-%m-%dT00:00:00+05:00")
        row_data[date_field] = current_date
        print(f"   ✅ Установлена дата: {current_date}")
        
        # 3. Добавляем служебные поля
        enriched_data = {
            **row_data,
            "_creator": user_id,
            "_created_at": datetime.now().isoformat()
        }
        
        print(f"\n📦 Отправляемые данные: {json.dumps(enriched_data, indent=2, ensure_ascii=False)}")
        
        # 4. Отправляем запрос в Ditable
        result = self.client.add_row(table_name, enriched_data)
        
        return result
    
    async def create_rows_batch(
        self, 
        db, 
        table_name: str, 
        rows_data: List[Dict[str, Any]], 
        user_id: str
    ) -> List[Dict[str, Any]]:
        """
        Массовое создание записей в Ditable
        """
        enriched_data = []
        for row in rows_data:
            enriched_data.append({
                **row,
                "_creator": user_id,
                "_created_at": datetime.now().isoformat()
            })
        
        result = self.client.add_rows_batch(table_name, enriched_data)
        return result.get("rows", [])
    
    async def update_row(
        self, 
        db, 
        table_name: str, 
        row_id: str, 
        row_data: Dict[str, Any], 
        user_id: str
    ) -> Optional[Dict[str, Any]]:
        """
        Полное обновление записи в Ditable
        """
        print(f"\n📝 CrudService.update_row вызван")
        print(f"   Таблица: {table_name}")
        print(f"   ID: {row_id}")
        print(f"   Данные: {row_data}")
        
        try:
            # Добавляем служебные поля
            enriched_data = {
                **row_data,
                "_editor": user_id,
                "_updated_at": datetime.now().isoformat()
            }
            
            print(f"📦 Обогащенные данные: {enriched_data}")
            
            # Отправляем запрос в Ditable
            result = self.client.update_row(table_name, row_id, enriched_data)
            
            print(f"✅ Результат обновления: {result}")
            return result
            
        except Exception as e:
            print(f"❌ Ошибка в CrudService.update_row: {e}")
            import traceback
            traceback.print_exc()
            raise
    
    async def patch_row(
        self, 
        db, 
        table_name: str, 
        row_id: str, 
        row_data: Dict[str, Any], 
        user_id: str
    ) -> Optional[Dict[str, Any]]:
        """
        Частичное обновление записи в Ditable
        """
        # Получаем существующую запись
        from services.data_service import DataService
        data_service = DataService()
        existing = data_service.get_row_by_id(table_name, row_id)
        
        if not existing:
            return None
        
        # Удаляем служебные поля из обновления
        clean_data = {k: v for k, v in row_data.items() if not k.startswith("_")}
        
        # Объединяем данные
        merged_data = {**existing, **clean_data}
        merged_data["_editor"] = user_id
        merged_data["_updated_at"] = datetime.now().isoformat()
        
        # Отправляем запрос в Ditable
        result = self.client.update_row(table_name, row_id, merged_data)
        
        return result
    
    async def delete_row(
        self, 
        db, 
        table_name: str, 
        row_id: str, 
        user_id: str
    ) -> bool:
        """
        Удаление записи из Ditable
        """
        result = self.client.delete_row(table_name, row_id)
        return result.get("success", False)
    
    async def batch_create_rows(
        self, 
        db, 
        table_name: str, 
        rows_data: List[Dict[str, Any]], 
        user_id: str
    ) -> List[Dict[str, Any]]:
        """
        Массовое создание записей
        """
        return await self.create_rows_batch(db, table_name, rows_data, user_id)
    

    async def update_row_with_links(
        self, 
        db, 
        table_name: str, 
        row_id: str, 
        row_data: Dict[str, Any], 
        user_id: str,
        link_columns: Dict[str, str]  # {column_name: link_id}
    ) -> Optional[Dict[str, Any]]:
        """
        Обновление записи с обработкой связей
        """
        # Разделяем данные
        regular_data = {}
        links_data = {}
        
        for col, value in row_data.items():
            if col in link_columns:
                links_data[col] = value
            else:
                regular_data[col] = value
        
        # Обновляем обычные поля
        if regular_data:
            result = self.client.update_row(table_name, row_id, regular_data)
        
        # Обновляем связи
        for col, link_id in link_columns.items():
            if col in links_data:
                link_value = links_data[col]
                if link_value and isinstance(link_value, dict) and "row_id" in link_value:
                    # Одиночная связь
                    row_links = {row_id: [link_value["row_id"]]}
                elif link_value and isinstance(link_value, list):
                    # Множественная связь
                    row_links = {row_id: [item["row_id"] for item in link_value if "row_id" in item]}
                else:
                    continue
                
                self.client.create_row_link(table_name, link_id, row_links)
        
        return result
    
    def extract_year_from_date(date_value: Any) -> Optional[int]:
        """
        Извлекает год из даты в разных форматах
        """
        if not date_value:
            return None
        
        try:
            if isinstance(date_value, str):
                # Формат ISO: "2026-04-30T00:00:00+05:00"
                if 'T' in date_value:
                    return int(date_value[:4])
                # Формат YYYY-MM-DD
                elif '-' in date_value:
                    return int(date_value.split('-')[0])
            elif isinstance(date_value, datetime):
                return date_value.year
        except (ValueError, TypeError):
            pass
        
        return None

    def format_number(number: int, format_type: str) -> str:
        """
        Форматирует номер в соответствии с форматом
        """
        if format_type == "two_digit":
            return str(number).zfill(2)  # 1 -> 01, 2 -> 02
        else:
            return str(number)  # 1 -> 1, 2 -> 2
        

    def get_next_number_simple(self, table_name: str, number_field: str) -> str:
        """
        Простая сквозная нумерация
        """
        existing_data = self.client.get_table_data(table_name, limit=10000)
        existing_rows = existing_data.get("rows", [])
        
        max_number = 0
        for row in existing_rows:
            reg_number = row.get(number_field)
            if reg_number:
                try:
                    number = int(reg_number)
                    if number > max_number:
                        max_number = number
                except (ValueError, TypeError):
                    pass
        
        next_number = max_number + 1
        return str(next_number).zfill(2)  # Всегда two_digit

    def get_next_number_by_group(self, table_name: str, number_field: str, 
                              group_field: str, group_value: str) -> str:
        """
        Нумерация в разрезе группы (например, по виду документа)
        """
        existing_data = self.client.get_table_data(table_name, limit=10000)
        existing_rows = existing_data.get("rows", [])
        
        max_number = 0
        for row in existing_rows:
            row_group = row.get(group_field)
            if row_group == group_value:
                reg_number = row.get(number_field)
                if reg_number:
                    try:
                        number = int(reg_number)
                        if number > max_number:
                            max_number = number
                    except (ValueError, TypeError):
                        pass
        
        next_number = max_number + 1
        return str(next_number).zfill(2)

    def get_next_number_by_year(self, table_name: str, number_field: str, 
                                date_field: str, format_type: str = "two_digit") -> str:
        """
        Нумерация в рамках года
        """
        current_year = datetime.now().year
        existing_data = self.client.get_table_data(table_name, limit=10000)
        existing_rows = existing_data.get("rows", [])
        
        max_number = 0
        for row in existing_rows:
            reg_date = row.get(date_field)
            if reg_date:
                try:
                    if isinstance(reg_date, str):
                        year = int(reg_date[:4]) if 'T' in reg_date else int(reg_date.split('-')[0])
                        if year == current_year:
                            reg_number = row.get(number_field)
                            if reg_number:
                                number = int(reg_number)
                                if number > max_number:
                                    max_number = number
                except (ValueError, TypeError):
                    pass
        
        next_number = max_number + 1
        if format_type == "two_digit":
            return str(next_number).zfill(2)
        return str(next_number)    
    
    def get_next_number_by_group_with_year(self, table_name: str, number_field: str, 
                                         group_field: str, group_value: str,
                                         year_field: str) -> str:
        """
        Нумерация в разрезе группы ОДНОВРЕМЕННО с учетом года
        Пример: Для вида документа "Трудовой договор" в 2024 году своя нумерация, в 2025 году - новая
        """
        current_year = datetime.now().year
        existing_data = self.client.get_table_data(table_name, limit=10000)
        existing_rows = existing_data.get("rows", [])
        
        max_number = 0
        for row in existing_rows:
            # Проверяем группу
            row_group = row.get(group_field)
            if row_group != group_value:
                continue
            
            # Проверяем год из даты регистрации
            reg_date = row.get(year_field)
            if reg_date:
                try:
                    if isinstance(reg_date, str):
                        # Извлекаем год из разных форматов даты
                        if 'T' in reg_date:
                            year = int(reg_date[:4])
                        elif '-' in reg_date:
                            year = int(reg_date.split('-')[0])
                        else:
                            continue
                        
                        # Если год совпадает с текущим, учитываем номер
                        if year == current_year:
                            reg_number = row.get(number_field)
                            if reg_number:
                                try:
                                    number = int(reg_number)
                                    if number > max_number:
                                        max_number = number
                                except (ValueError, TypeError):
                                    pass
                except (ValueError, TypeError):
                    pass
        
        next_number = max_number + 1
        result = str(next_number).zfill(2)
        print(f"   📊 Для '{group_value}' в {current_year} году: макс номер={max_number}, следующий={result}")
        return result