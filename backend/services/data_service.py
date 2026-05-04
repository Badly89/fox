from typing import Dict, Any, List, Optional
from datetime import datetime
from services.ditable_client import DitableClient
from services.relations import RelationResolver
from config import settings


class DataService:
    def __init__(self):
        self.client = DitableClient()
    
    def get_structured_data(self) -> Dict[str, Any]:
        """Получение всех данных со связями"""
        table_names = [
            "Богданович ОА",
            "Скворцова ОН",
            "Регистрация",
            "Список рассылки",
            "Справочник вопросы",
            "Справочник подразделения"
        ]
        
        raw_data = self.client.get_all_tables(table_names)
        structured_data = RelationResolver.resolve_relations(
            raw_data,
            settings.RELATIONS
        )
        
        return {
            "metadata": {
                "last_update": datetime.now().isoformat(),
                "tables_count": len(table_names),
                "relations_config": settings.RELATIONS
            },
            "data": structured_data
        }
    
    def get_aggregated_data(self) -> Dict[str, Any]:
        """Получение агрегированных данных для статистики"""
        data = self.get_structured_data()
        
        registrations = data.get("data", {}).get("Регистрация", [])
        questions = data.get("data", {}).get("Справочник вопросы", [])
        divisions = data.get("data", {}).get("Справочник подразделения", [])
        
        # Агрегация по подразделениям
        registrations_by_division = {}
        for reg in registrations:
            division = reg.get("подразделение_data", {}).get("name", "Не указано")
            registrations_by_division[division] = registrations_by_division.get(division, 0) + 1
        
        # Статусы
        status_distribution = {}
        for reg in registrations:
            status = reg.get("status", "new")
            status_distribution[status] = status_distribution.get(status, 0) + 1
        
        return {
            "total_registrations": len(registrations),
            "total_questions": len(questions),
            "total_divisions": len(divisions),
            "registrations_by_division": registrations_by_division,
            "status_distribution": status_distribution,
            "popular_questions": []
        }
    
    def get_filtered_data(self, table_name: str, limit: int = 1000) -> List[Dict[str, Any]]:
        """Получение отфильтрованных данных таблицы"""
        data = self.client.get_table_data(table_name, limit=limit, convert_keys=True)
        return data.get("rows", [])
    
    def get_all_tables_list(self) -> List[str]:
        """Получение списка всех таблиц"""
        return [
            "Регистрация",
            "Справочник подразделения",
            "Справочник вопросы",
            "Список рассылки",
            "Богданович ОА",
            "Скворцова ОН",
        ]
    
    def get_table_data(self, table_name: str, limit: int = 100, offset: int = 0, 
                       sort_by: Optional[str] = None, sort_order: str = "asc") -> Dict[str, Any]:
        """Получение данных таблицы с пагинацией и сортировкой"""
        # Получаем все данные таблицы
        all_data = self.get_filtered_data(table_name, limit=10000)
        
        # Сортировка
        if sort_by and all_data:
            reverse = sort_order == "desc"
            all_data.sort(key=lambda x: x.get(sort_by, ""), reverse=reverse)
        
        # Пагинация
        total = len(all_data)
        data = all_data[offset:offset + limit]
        
        return {
            "table_name": table_name,
            "total": total,
            "offset": offset,
            "limit": limit,
            "data": data
        }
    
    def get_row_by_id(self, table_name: str, row_id: str) -> Optional[Dict[str, Any]]:
        """Получение записи по ID"""
        data = self.get_filtered_data(table_name, limit=10000)
        for row in data:
            if row.get("_id") == row_id or row.get("id") == row_id:
                return row
        return None
    
    def search(self, query: str, tables: Optional[List[str]] = None) -> List[Dict[str, Any]]:
        """Поиск по таблицам"""
        if not tables:
            tables = self.get_all_tables_list()
        
        results = []
        for table_name in tables:
            data = self.get_filtered_data(table_name, limit=10000)
            for row in data:
                # Поиск по всем полям
                for key, value in row.items():
                    if key.startswith("_"):
                        continue
                    if query.lower() in str(value).lower():
                        results.append({
                            "table": table_name,
                            "row": row,
                            "field": key
                        })
                        break
        
        return results
    
    def add_rows_batch(self, table_name: str, rows_data: List[Dict[str, Any]]) -> Dict:
        """
        Добавляет несколько строк в таблицу (пакетно)
        """
        token = self._get_base_token()
        url = f"{self.base_url}/api/v1/dtables/{self.base_uuid}/rows/batch/"
        
        payload = {
            "table_name": table_name,
            "rows": rows_data
        }
        
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}",
            "content-type": "application/json"
        }
        
        print(f"\n📤 Пакетное добавление {len(rows_data)} записей в таблицу: {table_name}")
        
        response = requests.post(url, headers=headers, json=payload)
        
        if response.status_code not in [200, 201]:
            raise Exception(f"Ошибка пакетного добавления: {response.status_code} - {response.text}")
        
        # Инвалидируем кэш
        cache_key = f"table_{table_name}_"
        keys_to_remove = [k for k in self.cache.keys() if k.startswith(cache_key)]
        for k in keys_to_remove:
            del self.cache[k]
        
        return response.json()