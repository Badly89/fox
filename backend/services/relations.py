from typing import Dict, Any, List
from collections import defaultdict

class RelationResolver:
    """Обработчик связей между таблицами"""
    
    @staticmethod
    def resolve_relations(data: Dict[str, Any], relations_config: Dict) -> Dict:
        """
        Преобразует плоские данные в связанную структуру
        """
        resolved_data = {}
        
        # Сначала загружаем все справочники
        lookup_tables = {}
        for table_name, table_data in data.items():
            if "Справочник" in table_name:
                lookup_tables[table_name] = RelationResolver._build_lookup(
                    table_data.get("rows", [])
                )
        
        # Обрабатываем основные таблицы
        for table_name, table_data in data.items():
            if table_name in relations_config:
                resolved_data[table_name] = RelationResolver._resolve_table(
                    table_data.get("rows", []),
                    relations_config[table_name],
                    lookup_tables,
                    data
                )
            else:
                resolved_data[table_name] = table_data.get("rows", [])
        
        return resolved_data
    
    @staticmethod
    def _build_lookup(rows: List[Dict]) -> Dict:
        """Строит lookup словарь для справочников"""
        lookup = {}
        for row in rows:
            # Предполагаем, что есть поле 'name' или '_id'
            key = row.get('_id') or row.get('id')
            if key:
                lookup[key] = row
        return lookup
    
    @staticmethod
    def _resolve_table(rows: List[Dict], config: Dict, 
                      lookup_tables: Dict, all_data: Dict) -> List[Dict]:
        """Резолвит связи для одной таблицы"""
        resolved_rows = []
        
        for row in rows:
            resolved_row = row.copy()
            
            # Обрабатываем внешние ключи
            for fk_field, target_table in config.get("foreign_keys", {}).items():
                if fk_field in row and row[fk_field]:
                    # Если значение - это ID
                    if target_table in lookup_tables:
                        target_id = row[fk_field]
                        if target_id in lookup_tables[target_table]:
                            resolved_row[f"{fk_field}_data"] = lookup_tables[target_table][target_id]
            
            # Обрабатываем обратные связи (child relations)
            for child_table, child_config in config.get("children", {}).items():
                if child_table in all_data:
                    child_rows = all_data[child_table].get("rows", [])
                    parent_field = child_config.get("parent_field", "parent_id")
                    
                    related = [
                        child for child in child_rows
                        if child.get(parent_field) == row.get("_id")
                    ]
                    if related:
                        resolved_row[f"{child_table}_list"] = related
            
            resolved_rows.append(resolved_row)
        
        return resolved_rows