from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import InventoryItemViewSet

app_name = 'inventory_api'

router = DefaultRouter()
router.register(r'items', InventoryItemViewSet, basename='inventoryitem')

urlpatterns = [
    path('api/', include(router.urls)),
]