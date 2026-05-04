from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from auth.dependencies import require_permission
from auth.models import User, Permission
from auth.db_models import get_db
from services.data_service import DataService

router = APIRouter(prefix="/api", tags=["stats"])
data_service = DataService()


@router.get("/stats")
async def get_statistics(
    current_user: User = Depends(require_permission(Permission.VIEW_DATA)),
    db: Session = Depends(get_db)
):
    """Получение статистики по данным"""
    try:
        stats = data_service.get_aggregated_data()
        return JSONResponse(content=stats)
    except Exception as e:
        print(f"Error in /api/stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))