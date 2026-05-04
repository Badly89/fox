from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from typing import Optional
from sqlalchemy.orm import Session

from auth.dependencies import require_permission
from auth.models import User, Permission
from auth.db_models import get_db
from services.data_service import DataService

router = APIRouter(prefix="/api", tags=["search"])
data_service = DataService()


@router.get("/search")
async def search_data(
    query: str,
    tables: Optional[str] = None,
    current_user: User = Depends(require_permission(Permission.VIEW_DATA)),
    db: Session = Depends(get_db)
):
    """Поиск по всем таблицам"""
    try:
        table_list = tables.split(",") if tables else None
        results = data_service.search(query, table_list)
        return JSONResponse(content={
            "query": query,
            "total": len(results),
            "results": results
        })
    except Exception as e:
        print(f"Error in search_data: {e}")
        raise HTTPException(status_code=500, detail=str(e))