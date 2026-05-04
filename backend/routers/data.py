from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from typing import Optional
from sqlalchemy.orm import Session

from auth.dependencies import get_current_user, require_permission
from auth.models import User, Permission
from auth.db_models import get_db
from services.data_service import DataService

router = APIRouter(prefix="/api", tags=["data"])
data_service = DataService()


@router.get("/data")
async def get_all_data(
    current_user: User = Depends(require_permission(Permission.VIEW_DATA)),
    db: Session = Depends(get_db)
):
    """Получение всех данных с таблиц"""
    try:
        result = data_service.get_structured_data()
        return JSONResponse(content=result)
    except Exception as e:
        print(f"Error in /api/data: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tables")
async def get_all_tables(
    current_user: User = Depends(require_permission(Permission.VIEW_DATA)),
    db: Session = Depends(get_db)
):
    """Получение списка всех таблиц"""
    try:
        tables = data_service.get_all_tables_list()
        return JSONResponse(content={"tables": tables})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tables/{table_name}")
async def get_table_data(
    table_name: str,
    limit: int = Query(100, ge=1, le=10000),
    offset: int = Query(0, ge=0),
    sort_by: Optional[str] = None,
    sort_order: str = Query("asc", regex="^(asc|desc)$"),
    current_user: User = Depends(require_permission(Permission.VIEW_DATA)),
    db: Session = Depends(get_db)
):
    """Получение данных таблицы с пагинацией и сортировкой"""
    try:
        result = data_service.get_table_data(
            table_name=table_name,
            limit=limit,
            offset=offset,
            sort_by=sort_by,
            sort_order=sort_order
        )
        return JSONResponse(content=result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tables/{table_name}/{row_id}")
async def get_table_row(
    table_name: str,
    row_id: str,
    current_user: User = Depends(require_permission(Permission.VIEW_DATA)),
    db: Session = Depends(get_db)
):
    """Получение конкретной записи из таблицы"""
    try:
        row = data_service.get_row_by_id(table_name, row_id)
        if not row:
            raise HTTPException(status_code=404, detail="Запись не найдена")
        return JSONResponse(content=row)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))