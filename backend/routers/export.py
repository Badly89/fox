from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from auth.dependencies import require_permission
from auth.models import User, Permission
from auth.db_models import get_db
from services.data_service import DataService

router = APIRouter(prefix="/api", tags=["export"])
data_service = DataService()


@router.get("/export/{table_name}")
async def export_table_data(
    table_name: str,
    format: str = Query("csv", regex="^(csv|json)$"),
    current_user: User = Depends(require_permission(Permission.EXPORT_DATA)),
    db: Session = Depends(get_db)
):
    """
    Экспорт данных таблицы
    """
    try:
        data = data_service.get_table_data(table_name, limit=10000)
        
        if format == "csv":
            # TODO: Реализовать экспорт в CSV
            return JSONResponse(content={"message": "CSV экспорт будет реализован"})
        else:
            return JSONResponse(content=data)
    except Exception as e:
        print(f"Error in export_table_data: {e}")
        raise HTTPException(status_code=500, detail=str(e))