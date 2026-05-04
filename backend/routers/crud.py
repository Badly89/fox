from fastapi import APIRouter, Depends, HTTPException, Body
from fastapi.responses import JSONResponse
from typing import Dict, Any, List
from sqlalchemy.orm import Session

from auth.dependencies import get_current_user, require_permission  # убрали current_user_dependency
from auth.models import User, Permission
from auth.db_models import get_db
from services.crud_service import CrudService

router = APIRouter(prefix="/api/tables", tags=["crud"])
crud_service = CrudService()


@router.post("/{table_name}/rows")
async def create_row(
    table_name: str,
    row_data: Dict[str, Any] = Body(..., description="Данные новой записи"),
    current_user: User = Depends(require_permission(Permission.EDIT_DATA)),
    db: Session = Depends(get_db)
):
    """Создание новой записи в таблице"""
    try:
        has_permission = await crud_service.check_table_permission(
            db, current_user.id, table_name, "edit"
        )
        if not has_permission:
            raise HTTPException(
                status_code=403, 
                detail=f"Нет прав на редактирование таблицы {table_name}"
            )
        
        result = await crud_service.create_row(db, table_name, row_data, current_user.id)
        return JSONResponse(
            content={"success": True, "message": "Запись создана", "data": result},
            status_code=201
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in create_row: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{table_name}/rows/batch")
async def create_rows_batch(
    table_name: str,
    rows_data: List[Dict[str, Any]] = Body(..., description="Массив данных для создания"),
    current_user: User = Depends(require_permission(Permission.EDIT_DATA)),
    db: Session = Depends(get_db)
):
    """Массовое создание записей в таблице"""
    try:
        has_permission = await crud_service.check_table_permission(
            db, current_user.id, table_name, "edit"
        )
        if not has_permission:
            raise HTTPException(
                status_code=403, 
                detail=f"Нет прав на редактирование таблицы {table_name}"
            )
        
        result = await crud_service.create_rows_batch(db, table_name, rows_data, current_user.id)
        return JSONResponse(
            content={"success": True, "message": f"Создано {len(rows_data)} записей", "data": result},
            status_code=201
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in create_rows_batch: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{table_name}/rows/{row_id}")
async def update_row(
    table_name: str,
    row_id: str,
    row_data: Dict[str, Any] = Body(..., description="Обновленные данные"),
    current_user: User = Depends(require_permission(Permission.EDIT_DATA)),
    db: Session = Depends(get_db)
):
    """Полное обновление записи"""
    try:
        print(f"\n{'='*60}")
        print(f"📤 PUT запрос на обновление")
        print(f"📋 Таблица: {table_name}")
        print(f"🆔 ID: {row_id}")
        print(f"📦 Данные: {row_data}")
        print(f"{'='*60}")
        
        has_permission = await crud_service.check_table_permission(
            db, current_user.id, table_name, "edit"
        )
        if not has_permission:
            raise HTTPException(
                status_code=403, 
                detail=f"Нет прав на редактирование таблицы {table_name}"
            )
        
        result = await crud_service.update_row(db, table_name, row_id, row_data, current_user.id)
        if not result:
            raise HTTPException(status_code=404, detail="Запись не найдена")
        
        return JSONResponse(
            content={"success": True, "message": "Запись обновлена", "data": result}
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error in update_row: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.patch("/{table_name}/rows/{row_id}")
async def patch_row(
    table_name: str,
    row_id: str,
    row_data: Dict[str, Any] = Body(..., description="Данные для частичного обновления"),
    current_user: User = Depends(require_permission(Permission.EDIT_DATA)),
    db: Session = Depends(get_db)
):
    """Частичное обновление записи (только указанные поля)"""
    try:
        has_permission = await crud_service.check_table_permission(
            db, current_user.id, table_name, "edit"
        )
        if not has_permission:
            raise HTTPException(
                status_code=403, 
                detail=f"Нет прав на редактирование таблицы {table_name}"
            )
        
        result = await crud_service.patch_row(db, table_name, row_id, row_data, current_user.id)
        if not result:
            raise HTTPException(status_code=404, detail="Запись не найдена")
        
        return JSONResponse(
            content={"success": True, "message": "Запись обновлена", "data": result}
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in patch_row: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{table_name}/rows/{row_id}")
async def delete_row(
    table_name: str,
    row_id: str,
    current_user: User = Depends(require_permission(Permission.DELETE_DATA)),
    db: Session = Depends(get_db)
):
    """Удаление записи"""
    try:
        has_permission = await crud_service.check_table_permission(
            db, current_user.id, table_name, "delete"
        )
        if not has_permission:
            raise HTTPException(
                status_code=403, 
                detail=f"Нет прав на удаление в таблице {table_name}"
            )
        
        result = await crud_service.delete_row(db, table_name, row_id, current_user.id)
        if not result:
            raise HTTPException(status_code=404, detail="Запись не найдена")
        
        return JSONResponse(
            content={"success": True, "message": "Запись удалена"}
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in delete_row: {e}")
        raise HTTPException(status_code=500, detail=str(e))