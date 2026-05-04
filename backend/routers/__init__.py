from .data import router as data_router
from .crud import router as crud_router
from .stats import router as stats_router
from .search import router as search_router
from .export import router as export_router

__all__ = [
    'data_router',
    'crud_router',
    'stats_router',
    'search_router',
    'export_router'
]