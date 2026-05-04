import requests
import json
from typing import Dict, List, Optional
from cachetools import TTLCache
from config import settings
import traceback

class DitableClient:
    def __init__(self):
        self.base_url = settings.DITABLE_URL
        self.base_uuid = settings.BASE_UUID
        self.api_token = settings.API_TOKEN
        self.cache = TTLCache(maxsize=100, ttl=settings.CACHE_TTL)
        
    def _get_base_token(self) -> str:
        """Получает или из кэша base token"""
        if "base_token" in self.cache:
            return self.cache["base_token"]
            
        response = requests.get(
            f"{self.base_url}/api/v2.1/dtable/app-access-token/",
            headers={
                "accept": "application/json",
                "authorization": f"Bearer {self.api_token}"
            },
            params={"exp": "3d"}
        )
        
        if response.status_code != 200:
            raise Exception(f"Ошибка получения токена: {response.status_code} - {response.text}")
        
        token = response.json()["access_token"]
        self.cache["base_token"] = token
        print(f"✅ Получен base_token: {token[:20]}...")
        return token
    
    def get_table_data(self, table_name: str, limit: int = 1000, convert_keys: bool = True) -> Dict:
        """Получает данные из конкретной таблицы"""
        token = self._get_base_token()
        response = requests.get(
            f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/rows/",
            headers={
                "accept": "application/json",
                "authorization": f"Bearer {token}"
            },
            params={
                "table_name": table_name,
                "limit": limit,
                "convert_keys": convert_keys
            }
        )
        
        if response.status_code != 200:
            raise Exception(f"Ошибка получения таблицы {table_name}: {response.status_code}")
        
        data = response.json()
        
        # Отладка: выводим первую запись, чтобы увидеть структуру
        if data.get("rows") and len(data["rows"]) > 0:
            print(f"\n📋 Пример данных из таблицы {table_name}:")
            first_row = data["rows"][0]
            for key, value in first_row.items():
                if key in ['Вопрос', 'Откуда', 'Рассылка', 'Кому']:
                    print(f"   {key}: {value} (тип: {type(value).__name__})")
        
        return data
    
    def get_all_tables(self, table_names: List[str]) -> Dict:
        """Получает все таблицы сразу"""
        result = {}
        for table_name in table_names:
            try:
                result[table_name] = self.get_table_data(table_name)
                print(f"✅ Загружена таблица: {table_name}")
            except Exception as e:
                print(f"❌ Ошибка получения таблицы {table_name}: {e}")
                result[table_name] = {"error": str(e)}
        return result
    
    def _process_link_fields(self, row_data: Dict[str, any]) -> Dict[str, any]:
        """
        Преобразует связанные поля из формата {row_id, display_value} в массив row_id
        """
        processed = {}
        link_fields = ['Откуда', 'Вопрос', 'Рассылка', 'Кому']
        
        for key, value in row_data.items():
            if key.startswith('_'):
                continue
            
            if key in link_fields and value:
                if isinstance(value, list) and len(value) > 0:
                    if isinstance(value[0], dict) and 'row_id' in value[0]:
                        processed[key] = [item['row_id'] for item in value]
                    elif isinstance(value[0], str):
                        processed[key] = value
                    else:
                        processed[key] = value
                elif isinstance(value, dict) and 'row_id' in value:
                    processed[key] = [value['row_id']]
                elif isinstance(value, str):
                    processed[key] = [value]
                else:
                    processed[key] = value
            else:
                processed[key] = value
        
        return processed
    
    # ============ CRUD МЕТОДЫ ============
    
    def add_row(self, table_name: str, row_data: Dict[str, any]) -> Dict:
        """
        Добавляет одну строку в таблицу и создает связи
        """
        token = self._get_base_token()
        
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}",
            "content-type": "application/json"
        }
        
        # ========== ДОБАВЛЯЕМ НОМЕР И ДАТУ ==========
        # Проверяем и устанавливаем номер регистрации
        if "Номер регистрации" in row_data:
            # Если номер пустой или прочерк - генерируем
            if not row_data["Номер регистрации"] or row_data["Номер регистрации"] == "-":
                # Здесь вызов вашей функции генерации номера
                # row_data["Номер регистрации"] = self.get_next_number_by_year(table_name)
                row_data["Номер регистрации"] = "01"  # Временное значение, замените на вашу функцию
                print(f"   📝 Сгенерирован номер: {row_data['Номер регистрации']}")
        
        # Проверяем и устанавливаем дату регистрации
        if "Дата регистрации" in row_data:
            if not row_data["Дата регистрации"] or row_data["Дата регистрации"] == "-":
                from datetime import datetime
                row_data["Дата регистрации"] = datetime.now().strftime("%Y-%m-%dT00:00:00+05:00")
                print(f"   📅 Установлена дата: {row_data['Дата регистрации']}")
        # ===========================================
        
        # Получаем метаданные
        metadata_url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/metadata/"
        metadata_response = requests.get(metadata_url, headers=headers)
        metadata = metadata_response.json()
        
        # Сохраняем link_id для колонок-связей
        link_ids = {}
        for table in metadata.get('metadata', {}).get('tables', []):
            if table.get('name') == table_name:
                for col in table.get('columns', []):
                    if col.get('type') == 'link':
                        link_ids[col.get('name')] = col.get('data', {}).get('link_id')
        
        # Разделяем данные
        regular_data = {}
        links_to_create = {}
        
        for key, value in row_data.items():
            if key.startswith('_'):
                continue
            
            if key in link_ids and value:
                other_row_ids = []
                if isinstance(value, list):
                    for item in value:
                        if isinstance(item, dict) and 'row_id' in item:
                            other_row_ids.append(item['row_id'])
                        elif isinstance(item, str):
                            other_row_ids.append(item)
                elif isinstance(value, dict) and 'row_id' in value:
                    other_row_ids = [value['row_id']]
                elif isinstance(value, str):
                    other_row_ids = [value]
                
                if other_row_ids:
                    links_to_create[key] = {
                        'link_id': link_ids[key],
                        'other_row_ids': other_row_ids
                    }
            else:
                regular_data[key] = value
        
        # Создаем запись
        rows_url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/rows/"
        payload = {
            "table_name": table_name,
            "rows": [regular_data]
        }
        
        print(f"\n📤 Создание записи")
        print(f"📦 Данные: {json.dumps(payload, indent=2, ensure_ascii=False)}")
        
        response = requests.post(rows_url, headers=headers, json=payload)
        
        if response.status_code not in [200, 201]:
            raise Exception(f"Ошибка: {response.status_code} - {response.text}")
        
        result = response.json()
        
        # Получаем ID созданной записи
        created_row_id = None
        if result.get('row_ids') and len(result['row_ids']) > 0:
            created_row_id = result['row_ids'][0].get('_id')
        elif result.get('rows') and len(result['rows']) > 0:
            created_row_id = result['rows'][0].get('_id')
        elif result.get('first_row'):
            created_row_id = result['first_row'].get('_id')
        
        if not created_row_id:
            print(f"⚠️ Не удалось получить ID созданной записи")
            return result
        
        print(f"✅ Создана запись с ID: {created_row_id}")
        
        # Создаем связи
        mapping = {
            'Откуда': 'Справочник подразделения',
            'Вопрос': 'Справочник вопросы',
            'Рассылка': 'Список рассылки'
        }
        
        if links_to_create:
            links_url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/links/"
            
            for link_name, link_info in links_to_create.items():
                other_table_name = mapping.get(link_name, link_name)
                link_id = link_info['link_id']
                other_row_ids = link_info['other_row_ids']
                
                payload_link = {
                    "table_name": table_name,
                    "other_table_name": other_table_name,
                    "link_id": link_id,
                    "other_rows_ids_map": {
                        created_row_id: other_row_ids
                    }
                }
                
                print(f"\n🔗 Создание связи для {link_name}")
                print(f"   other_table_name: {other_table_name}")
                print(f"   link_id: {link_id}")
                print(f"   other_rows_ids_map: {created_row_id} -> {other_row_ids}")
                
                response_link = requests.post(links_url, headers=headers, json=payload_link)
                print(f"📥 Статус создания связи: {response_link.status_code}")
                
                if response_link.status_code in [200, 201]:
                    print(f"✅ Связь для {link_name} создана")
                else:
                    print(f"⚠️ Ошибка: {response_link.text}")
        
        self._invalidate_cache(table_name)
        return result
    
    def update_row(self, table_name: str, row_id: str, row_data: Dict[str, any]) -> Dict:
        """
        Обновляет строку и связи
        """
        token = self._get_base_token()
        
        link_columns = {
            'Откуда': 'Справочник подразделения',
            'Вопрос': 'Справочник вопросы',
            'Рассылка': 'Список рассылки'
        }
        
        # Разделяем данные
        regular_data = {}
        links_data = {}
        
        for key, value in row_data.items():
            if key.startswith('_'):
                continue
            if key in link_columns and value:
                if isinstance(value, list):
                    links_data[key] = [item.get('row_id', item) for item in value if item]
                elif isinstance(value, dict):
                    links_data[key] = [value.get('row_id', value)]
                else:
                    links_data[key] = [value] if value else []
            else:
                regular_data[key] = value
        
        # 1. Обновляем обычные поля
        if regular_data:
            url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/rows/"
            headers = {
                "accept": "application/json",
                "authorization": f"Bearer {token}",
                "content-type": "application/json"
            }
            
            payload = {
                "table_name": table_name,
                "updates": [
                    {
                        "row_id": row_id,
                        "row": regular_data
                    }
                ]
            }
            
            response = requests.put(url, headers=headers, json=payload)
            print(f"📥 Обновление полей: {response.status_code}")
        
        # 2. Обновляем связи (через DELETE старых + POST новых)
        if links_data:
            # Получаем метаданные
            metadata_url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/metadata/"
            headers = {"accept": "application/json", "authorization": f"Bearer {token}"}
            metadata_response = requests.get(metadata_url, headers=headers)
            metadata = metadata_response.json()
            
            for link_name, linked_ids in links_data.items():
                # Ищем link_id
                link_id = None
                other_table_name = link_columns[link_name]
                
                for table in metadata.get('metadata', {}).get('tables', []):
                    if table.get('name') == table_name:
                        for col in table.get('columns', []):
                            if col.get('name') == link_name and col.get('type') == 'link':
                                link_id = col.get('data', {}).get('link_id')
                                break
                        break
                
                if not link_id:
                    print(f"⚠️ Не найден link_id для {link_name}")
                    continue
                
                # Используем PUT для полной замены связей
                links_url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/links/"
                links_payload = {
                    "table_name": table_name,
                    "other_table_name": other_table_name,
                    "link_id": link_id,
                    "other_rows_ids_map": {
                        row_id: linked_ids
                    }
                }
                
                print(f"🔗 Обновление связи {link_name}: {linked_ids}")
                response = requests.put(links_url, headers=headers, json=links_payload)
                print(f"📥 Статус: {response.status_code}")
        
        self._invalidate_cache(table_name)
        return {"success": True}
    
    def delete_row(self, table_name: str, row_id: str) -> Dict:
        """
        Удаляет строку из таблицы (DELETE)
        """
        token = self._get_base_token()
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/rows/"
        
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}",
            "content-type": "application/json"
        }
        
        payload = {
            "table_name": table_name,
            "row_ids": [row_id]
        }
        
        print(f"\n📤 DELETE (удаление записи)")
        print(f"📋 Таблица: {table_name}")
        print(f"🆔 ID: {row_id}")
        
        response = requests.delete(url, headers=headers, json=payload)
        
        print(f"📥 Статус: {response.status_code}")
        
        if response.status_code != 204 and response.status_code != 200:
            raise Exception(f"Ошибка удаления записи: {response.status_code} - {response.text}")
        
        self._invalidate_cache(table_name)
        return {"success": True, "message": "Запись удалена"}
    
    def update_links(self, link_id: str, table_name: str, other_table_name: str, 
                row_id: str, other_row_ids: List[str]) -> Dict:
        """
        Обновляет связи для строки (полностью заменяет)
        """
        token = self._get_base_token()
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/links/"
        
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}",
            "content-type": "application/json"
        }
        
        payload = {
            "table_name": table_name,
            "other_table_name": other_table_name,
            "link_id": link_id,
            "other_rows_ids_map": {
                row_id: other_row_ids
            }
        }
        
        print(f"\n🔗 Обновление связей")
        print(f"   link_id: {link_id}")
        print(f"   other_table_name: {other_table_name}")
        print(f"   row_id: {row_id}")
        print(f"   other_row_ids: {other_row_ids}")
        
        response = requests.put(url, headers=headers, json=payload)
        
        print(f"📥 Статус: {response.status_code}")
        
        if response.status_code in [200, 201, 204]:
            return {"success": True}
        
        raise Exception(f"Ошибка обновления связей: {response.status_code} - {response.text}")

        
    def _invalidate_cache(self, table_name: str):
        """Инвалидирует кэш для конкретной таблицы"""
        cache_key = f"table_{table_name}_"
        keys_to_remove = [k for k in self.cache.keys() if k.startswith(cache_key)]
        for k in keys_to_remove:
            del self.cache[k]
        print(f"🗑️ Кэш для таблицы {table_name} инвалидирован")


    def get_link_info(self, table_name: str, column_name: str) -> Optional[Dict]:
        """
        Получает информацию о связи: link_id и связанную таблицу
        """
        token = self._get_base_token()
        
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/metadata/"
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}"
        }
        
        response = requests.get(url, headers=headers)
        if response.status_code != 200:
            return None
        
        metadata = response.json()
        
        for table in metadata.get("tables", []):
            if table.get("name") == table_name:
                for column in table.get("columns", []):
                    if column.get("name") == column_name and column.get("type") == "link":
                        return {
                            "link_id": column.get("link_id"),
                            "other_table_id": column.get("other_table_id"),
                            "other_table_name": column.get("other_table_name")
                        }
        return None    
    
    

    def get_link_id(self, table_name: str, column_name: str) -> Optional[str]:
        """
        Получает link_id для колонки связи
        """
        token = self._get_base_token()
        
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/metadata/"
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}"
        }
        
        response = requests.get(url, headers=headers)
        if response.status_code != 200:
            print(f"❌ Ошибка получения метаданных: {response.status_code}")
            return None
        
        data = response.json()
        metadata = data.get("metadata", {})
        
        print(f"\n🔍 Поиск link_id для '{column_name}' в таблице '{table_name}'")
        
        for table in metadata.get("tables", []):
            if table.get("name") == table_name:
                for column in table.get("columns", []):
                    if column.get("name") == column_name:
                        col_type = column.get("type")
                        print(f"   Найдена колонка: '{column_name}', тип: {col_type}")
                        
                        if col_type == "link":
                            link_id = column.get("link_id")
                            other_table = column.get("other_table_name")
                            print(f"   ✅ link_id: {link_id}, связанная таблица: {other_table}")
                            return link_id
                        else:
                            print(f"   ⚠️ Колонка '{column_name}' имеет тип '{col_type}', ожидался 'link'")
                            return None
        
        print(f"   ❌ Колонка '{column_name}' не найдена")
        return None

    def debug_metadata(self, table_name: str):
        """
        Выводит все колонки таблицы для отладки
        """
        token = self._get_base_token()
        
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/metadata/"
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}"
        }
        
        response = requests.get(url, headers=headers)
        if response.status_code != 200:
            print(f"❌ Ошибка получения метаданных: {response.status_code}")
            return
        
        data = response.json()
        metadata = data.get("metadata", {})
        
        print(f"\n{'='*60}")
        print(f"📋 МЕТАДАННЫЕ ТАБЛИЦЫ: {table_name}")
        print(f"{'='*60}")
        
        for table in metadata.get("tables", []):
            if table.get("name") == table_name or table.get("_id") == table_name:
                print(f"\n📊 Таблица: {table.get('name')} (ID: {table.get('_id')})")
                print(f"   Колонки:")
                for column in table.get("columns", []):
                    col_name = column.get("name")
                    col_type = column.get("type")
                    print(f"      - {col_name} (тип: {col_type})")
                    if col_type == "link":
                        print(f"        link_id: {column.get('link_id')}")
                        print(f"        other_table: {column.get('other_table_name')}")
        
        print(f"{'='*60}\n")

    def update_row_links(self, table_name: str, link_id: str, 
                     other_rows_ids_map: Dict[str, List[str]]) -> Dict:
        """
        Полностью заменяет связи для указанных строк (PUT /links/)
        """
        token = self._get_base_token()
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/links/"
        
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}",
            "content-type": "application/json"
        }
        
        payload = {
            "table_name": table_name,
            "link_id": link_id,
            "other_rows_ids_map": other_rows_ids_map
        }
        
        print(f"\n🔗 PUT /links/ - обновление связей")
        print(f"   link_id: {link_id}")
        print(f"   other_rows_ids_map: {other_rows_ids_map}")
        
        response = requests.put(url, headers=headers, json=payload)
        
        print(f"📥 Статус: {response.status_code}")
        
        if response.status_code == 204:
            return {"success": True}
        
        if response.status_code in [200, 201]:
            return response.json() if response.text else {"success": True}
        
        # Если PUT не работает, пробуем POST (создание связей)
        print(f"⚠️ PUT не сработал, пробуем POST...")
        response = requests.post(url, headers=headers, json=payload)
        print(f"📥 Статус POST: {response.status_code}")
        
        if response.status_code in [200, 201, 204]:
            return {"success": True}
        
        raise Exception(f"Ошибка обновления связей: {response.status_code} - {response.text}")
    
    def update_links_batch(self, table_name: str, row_id: str, 
                       links_data: Dict[str, List[str]]) -> Dict:
        """
        Пакетное обновление связей
        """
        token = self._get_base_token()
        
        # Пробуем разные варианты URL
        urls_to_try = [
            f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/links/",
            f"{self.base_url}/api/v2.1/dtable/links/",
            f"{self.base_url}/dtable-server/api/v1/dtables/{self.base_uuid}/links/",
        ]
        
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}",
            "content-type": "application/json"
        }
        
        link_mapping = {
            'Откуда': 'Справочник подразделения',
            'Вопрос': 'Справочник вопросы',
            'Рассылка': 'Список рассылки'
        }
        
        # Формируем обновления
        updates = []
        for link_name, other_row_ids in links_data.items():
            if other_row_ids:
                updates.append({
                    "table_name": table_name,
                    "link_column_name": link_name,
                    "other_table_name": link_mapping.get(link_name, link_name),
                    "row_id": row_id,
                    "other_row_ids": other_row_ids
                })
        
        if not updates:
            return {"success": True}
        
        payload = {"updates": updates}
        
        for url in urls_to_try:
            print(f"\n🔗 Пробуем URL: {url}")
            try:
                response = requests.put(url, headers=headers, json=payload)
                print(f"📥 Статус: {response.status_code}")
                
                if response.status_code in [200, 201, 204]:
                    print(f"✅ Успех с URL: {url}")
                    return {"success": True, "message": "Связи обновлены"}
            except Exception as e:
                print(f"❌ Ошибка: {e}")
        
        raise Exception("Не удалось обновить связи ни через один URL")
    
    def get_all_link_ids(self, table_name: str) -> Dict[str, str]:
        """
        Получает все link_id для колонок-связей в таблице
        Возвращает словарь {название_колонки: link_id}
        """
        token = self._get_base_token()
        
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/metadata/"
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}"
        }
        
        response = requests.get(url, headers=headers)
        if response.status_code != 200:
            raise Exception(f"Ошибка получения метаданных: {response.status_code}")
        
        data = response.json()
        metadata = data.get("metadata", {})
        
        link_ids = {}
        
        for table in metadata.get("tables", []):
            if table.get("name") == table_name:
                for column in table.get("columns", []):
                    if column.get("type") == "link":
                        col_name = column.get("name")
                        link_id = column.get("link_id")
                        if link_id:
                            link_ids[col_name] = link_id
                            print(f"🔗 Найден link_id для '{col_name}': {link_id}")
        
        return link_ids
    
    def create_link(self, table_name: str, other_table_name: str, link_id: str, 
                row_id: str, other_row_ids: List[str]) -> Dict:
        """
        Создает связи между строками (POST /links/)
        Рабочий код из вашего примера
        """
        token = self._get_base_token()
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/links/"
        
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}",
            "content-type": "application/json"
        }
        
        payload = {
            "table_name": table_name,
            "other_table_name": other_table_name,
            "link_id": link_id,
            "other_rows_ids_map": {
                row_id: other_row_ids
            }
        }
        
        print(f"\n🔗 СОЗДАНИЕ СВЯЗЕЙ")
        print(f"   Таблица: {table_name}")
        print(f"   Связанная таблица: {other_table_name}")
        print(f"   link_id: {link_id}")
        print(f"   row_id: {row_id}")
        print(f"   other_row_ids: {other_row_ids}")
        
        response = requests.post(url, headers=headers, json=payload)
        
        print(f"📥 Статус: {response.status_code}")
        print(f"📄 Ответ: {response.text[:500] if response.text else '(пусто)'}")
        
        if response.status_code == 200:
            result = response.json()
            if result.get('success'):
                print(f"✅ Связи успешно созданы!")
                return result
            else:
                print(f"⚠️ Ответ получен, но success != true: {result}")
                return result
        else:
            raise Exception(f"Ошибка создания связей: {response.status_code} - {response.text}")

    def update_row_links_working(self, table_name: str, other_table_name: str, 
                                link_id: str, row_id: str, other_row_ids: List[str]) -> Dict:
        """
        Обновляет связи - сначала удаляет старые, потом создает новые
        """
        print(f"\n🔄 ОБНОВЛЕНИЕ СВЯЗЕЙ для строки {row_id}")
        
        # Сначала получаем существующие связи
        existing_links = self.get_row_links(table_name, row_id)
        
        # Удаляем старые связи (если они есть)
        if existing_links:
            print(f"   Удаляем старые связи: {existing_links}")
            for old_link in existing_links:
                try:
                    self.delete_link(table_name, row_id, old_link)
                except Exception as e:
                    print(f"   ⚠️ Ошибка удаления связи: {e}")
        
        # Создаем новые связи
        return self.create_link(table_name, other_table_name, link_id, row_id, other_row_ids)

    def get_row_links(self, table_name: str, row_id: str) -> List[str]:
        """
        Получает существующие связи для строки
        """
        token = self._get_base_token()
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/rows/{row_id}/"
        
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}"
        }
        
        response = requests.get(url, headers=headers, params={"table_name": table_name})
        
        if response.status_code == 200:
            row_data = response.json()
            # Ищем поля-связи
            for key, value in row_data.items():
                if isinstance(value, list) and len(value) > 0:
                    if isinstance(value[0], dict) and 'row_id' in value[0]:
                        return [item['row_id'] for item in value]
        return []
    
    def get_select_options(self, table_name: str, column_name: str) -> List[str]:
        """
        Получает варианты для single select колонки
        """
        token = self._get_base_token()
        
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/metadata/"
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}"
        }
        
        response = requests.get(url, headers=headers)
        if response.status_code != 200:
            return []
        
        data = response.json()
        metadata = data.get('metadata', {})
        
        for table in metadata.get('tables', []):
            if table.get('name') == table_name:
                for col in table.get('columns', []):
                    if col.get('name') == column_name and col.get('type') == 'select':
                        # Варианты хранятся в data.select_options
                        options = col.get('data', {}).get('select_options', [])
                        print(f"📋 Найдены варианты для {column_name}: {options}")
                        return options
        
        return []
    
    def get_select_options_from_metadata(self, table_name: str, column_name: str) -> List[str]:
        """
        Получает варианты для single select колонки из метаданных Ditable
        """
        try:
            token = self._get_base_token()
            
            url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/metadata/"
            headers = {
                "accept": "application/json",
                "authorization": f"Bearer {token}"
            }
            
            print(f"🔍 Запрос метаданных: {url}")
            
            response = requests.get(url, headers=headers)
            print(f"📥 Статус метаданных: {response.status_code}")
            
            if response.status_code != 200:
                print(f"❌ Ошибка: {response.text[:200]}")
                return []
            
            data = response.json()
            metadata = data.get('metadata', {})
            
            for table in metadata.get('tables', []):
                if table.get('name') == table_name:
                    print(f"✅ Найдена таблица: {table.get('name')}")
                    for col in table.get('columns', []):
                        if col.get('name') == column_name:
                            print(f"✅ Найдена колонка: {column_name}, тип: {col.get('type')}")
                            
                            col_data = col.get('data', {})
                            
                            # Пробуем получить options из разных мест
                            options = []
                            
                            # Вариант 1: data.options (как в вашем случае)
                            if 'options' in col_data:
                                options = col_data.get('options', [])
                                print(f"📋 Найдены options в data.options")
                            # Вариант 2: data.select_options
                            elif 'select_options' in col_data:
                                options = col_data.get('select_options', [])
                                print(f"📋 Найдены options в data.select_options")
                            # Вариант 3: column_data.options
                            elif 'options' in col.get('column_data', {}):
                                options = col.get('column_data', {}).get('options', [])
                                print(f"📋 Найдены options в column_data.options")
                            
                            if options:
                                # Извлекаем названия опций
                                option_names = []
                                for opt in options:
                                    if isinstance(opt, dict):
                                        name = opt.get('name', opt.get('label', str(opt)))
                                        option_names.append(name)
                                    else:
                                        option_names.append(str(opt))
                                
                                print(f"📋 Варианты для {column_name}: {option_names}")
                                return option_names
                            else:
                                print(f"⚠️ В колонке {column_name} нет options")
                                print(f"   Доступные ключи в data: {list(col_data.keys())}")
                                return []
            
            print(f"❌ Колонка {column_name} не найдена")
            return []
        except Exception as e:
            print(f"❌ Ошибка: {e}")
            import traceback
            traceback.print_exc()
            return []
   
    def add_select_option(self, table_name: str, column_name: str, option_name: str, color: str = "#000000", text_color: str = "#FFFFFF") -> Dict:
        """
        Добавляет новую опцию в select колонку
        POST /api-gateway/api/v2/dtables/{base_uuid}/column-options/
        """
        token = self._get_base_token()
        
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/column-options/"
        
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}",
            "content-type": "application/json"
        }
        
        payload = {
            "table_name": table_name,
            "column": column_name,
            "options": [
                {
                    "name": option_name,
                    "color": color,
                    "textColor": text_color
                }
            ]
        }
        
        print(f"\n📤 Добавление опции в select колонку")
        print(f"   Таблица: {table_name}")
        print(f"   Колонка: {column_name}")
        print(f"   Новая опция: {option_name}")
        
        response = requests.post(url, headers=headers, json=payload)
        
        print(f"📥 Статус: {response.status_code}")
        if response.text:
            print(f"📄 Ответ: {response.text[:200]}")
        
        if response.status_code not in [200, 201]:
            raise Exception(f"Ошибка добавления опции: {response.status_code} - {response.text}")
        
        return response.json()
    
    def add_select_option(self, table_name: str, column_name: str, option_name: str, 
                       color: str = "#46A1FD", text_color: str = "#FFFFFF") -> Dict:
        """
        Добавляет новую опцию в select колонку
        POST /api-gateway/api/v2/dtables/{base_uuid}/column-options/
        """
        token = self._get_base_token()
        
        url = f"{self.base_url}/api-gateway/api/v2/dtables/{self.base_uuid}/column-options/"
        
        headers = {
            "accept": "application/json",
            "authorization": f"Bearer {token}",
            "content-type": "application/json"
        }
        
        payload = {
            "table_name": table_name,
            "column": column_name,
            "options": [
                {
                    "name": option_name,
                    "color": color,
                    "textColor": text_color
                }
            ]
        }
        
        print(f"\n📤 Добавление опции в select колонку")
        print(f"   Таблица: {table_name}")
        print(f"   Колонка: {column_name}")
        print(f"   Новая опция: {option_name}")
        print(f"   Цвет: {color}")
        
        response = requests.post(url, headers=headers, json=payload)
        
        print(f"📥 Статус: {response.status_code}")
        if response.text:
            print(f"📄 Ответ: {response.text[:200]}")
        
        if response.status_code == 409:
            raise Exception(f"Опция '{option_name}' уже существует")
        
        if response.status_code not in [200, 201]:
            raise Exception(f"Ошибка добавления опции: {response.status_code} - {response.text}")
        
        # Инвалидируем кэш метаданных
        cache_key = f"metadata_{table_name}"
        if cache_key in self.cache:
            del self.cache[cache_key]
        
        return response.json()