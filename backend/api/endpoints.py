from fastapi import APIRouter, HTTPException, Query, Depends
from typing import Optional, List
from models import FilterParams, PaginationParams, ApiResponse, TableDataResponse, SearchRequest
from services.data_service import DataService
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["Data API"])

# Dependency для получения сервиса
def get_data_service():
    return DataService()

@router.get("/health", response_model=ApiResponse)
async def health_check():
    """Проверка работоспособности"""
    return ApiResponse(
        success=True,
        message="Service is healthy",
        data={"status": "online"}
    )

@router.get("/data", response_model=ApiResponse)
async def get_full_data(
    include_metadata: bool = Query(True, description="Включить метаданные"),
    service: DataService = Depends(get_data_service)
):
    """Получение всех данных со связями"""
    try:
        result = service.get_structured_data()
        
        if not include_metadata:
            result = result.get("data", {})
            
        return ApiResponse(
            success=True,
            data=result,
            message="Data retrieved successfully"
        )
    except Exception as e:
        logger.error(f"Error getting full data: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/table/{table_name}", response_model=ApiResponse)
async def get_table_data(
    table_name: str,
    pagination: PaginationParams = Depends(),
    filter_field: Optional[str] = Query(None),
    filter_value: Optional[str] = Query(None),
    sort_by: Optional[str] = Query(None),
    sort_desc: bool = Query(False),
    service: DataService = Depends(get_data_service)
):
    """Получение данных конкретной таблицы с пагинацией и фильтрацией"""
    try:
        # Применяем фильтры
        filters = {}
        if filter_field and filter_value:
            filters[filter_field] = filter_value
            
        # Получаем данные
        all_data = service.get_filtered_data(table_name, filters)
        
        # Сортировка
        if sort_by and all_data:
            all_data.sort(
                key=lambda x: x.get(sort_by, ""),
                reverse=sort_desc
            )
        
        # Пагинация
        total = len(all_data)
        total_pages = (total + pagination.page_size - 1) // pagination.page_size
        paginated_data = all_data[pagination.offset:pagination.offset + pagination.limit]
        
        response_data = TableDataResponse(
            table_name=table_name,
            count=len(paginated_data),
            page=pagination.page,
            page_size=pagination.page_size,
            total_pages=total_pages,
            data=paginated_data
        )
        
        return ApiResponse(
            success=True,
            data=response_data.dict(),
            message=f"Retrieved {len(paginated_data)} records from {table_name}"
        )
    except Exception as e:
        logger.error(f"Error getting table {table_name}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/stats", response_model=ApiResponse)
async def get_statistics(
    service: DataService = Depends(get_data_service)
):
    """Получение статистики по данным"""
    try:
        stats = service.get_aggregated_data()
        return ApiResponse(
            success=True,
            data=stats,
            message="Statistics calculated successfully"
        )
    except Exception as e:
        logger.error(f"Error getting stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/search", response_model=ApiResponse)
async def search_data(
    search_request: SearchRequest,
    service: DataService = Depends(get_data_service)
):
    """Расширенный поиск по всем данным"""
    try:
        full_data = service.get_structured_data()
        results = []
        
        # Определяем таблицы для поиска
        search_tables = search_request.tables or list(full_data["data"].keys())
        
        for table_name in search_tables:
            if table_name not in full_data["data"]:
                continue
                
            rows = full_data["data"][table_name]
            if not isinstance(rows, list):
                rows = [rows] if rows else []
                
            for row in rows:
                found = False
                match_details = []
                
                for key, value in row.items():
                    if isinstance(value, (str, int, float, bool)):
                        str_value = str(value)
                        query = search_request.query
                        
                        if not search_request.case_sensitive:
                            str_value = str_value.lower()
                            query = query.lower()
                            
                        if query in str_value:
                            found = True
                            match_details.append({
                                "field": key,
                                "value": value,
                                "matched": True
                            })
                
                if found:
                    results.append({
                        "table": table_name,
                        "record": row,
                        "matches": match_details
                    })
        
        return ApiResponse(
            success=True,
            data={
                "query": search_request.query,
                "total_results": len(results),
                "results": results
            },
            message=f"Found {len(results)} matching records"
        )
    except Exception as e:
        logger.error(f"Error searching data: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/export/{table_name}")
async def export_table_data(
    table_name: str,
    format: str = Query("json", regex="^(json|csv)$"),
    service: DataService = Depends(get_data_service)
):
    """Экспорт данных таблицы в JSON или CSV"""
    try:
        data = service.get_filtered_data(table_name)
        
        if format == "json":
            from fastapi.responses import JSONResponse
            return JSONResponse(content={
                "table_name": table_name,
                "export_date": datetime.now().isoformat(),
                "records": data
            })
        else:  # CSV
            import csv
            from fastapi.responses import StreamingResponse
            import io
            
            if not data:
                return StreamingResponse(
                    io.StringIO("No data"),
                    media_type="text/csv",
                    headers={"Content-Disposition": f"attachment; filename={table_name}_empty.csv"}
                )
            
            output = io.StringIO()
            writer = csv.DictWriter(output, fieldnames=data[0].keys())
            writer.writeheader()
            writer.writerows(data)
            
            output.seek(0)
            return StreamingResponse(
                output,
                media_type="text/csv",
                headers={"Content-Disposition": f"attachment; filename={table_name}_{datetime.now().strftime('%Y%m%d')}.csv"}
            )
    except Exception as e:
        logger.error(f"Error exporting {table_name}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/relations/schema")
async def get_relations_schema(
    service: DataService = Depends(get_data_service)
):
    """Получение схемы связей между таблицами"""
    from config import settings
    
    return ApiResponse(
        success=True,
        data={
            "relations": settings.RELATIONS,
            "visualization": {
                "nodes": list(settings.RELATIONS.keys()) + 
                         list(set([v for rel in settings.RELATIONS.values() 
                                  for v in rel.get("foreign_keys", {}).values()])),
                "edges": [
                    {
                        "from": table,
                        "to": target,
                        "type": "foreign_key"
                    }
                    for table, config in settings.RELATIONS.items()
                    for field, target in config.get("foreign_keys", {}).items()
                ]
            }
        }
    )