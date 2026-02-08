# worktime/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import DocumentViewSet, UserListView, get_filter_options

# The router handles:
# GET /api/documents/         -> List all (Search/Filter works here)
# POST /api/documents/        -> Upload new
# DELETE /api/documents/123/  -> Delete specific
router = DefaultRouter()
router.register(r'documents', DocumentViewSet, basename='document')
app_name = 'filedrive'
urlpatterns = [
    # Include the auto-generated CRUD routes
    
    path('', include(router.urls)),
    # Simple endpoint for your "Owner" dropdown menu
    path('users/', UserListView.as_view(), name='user-list'),
    path('filter-options/', get_filter_options, name='filter-options'),
]