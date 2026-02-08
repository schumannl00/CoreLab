from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'lab-notes', views.LabNoteViewSet, basename='labnote')

urlpatterns = [
    # This creates /api/lab-notes/ and /api/lab-notes/<pk>/
    path('api/', include(router.urls)),
]