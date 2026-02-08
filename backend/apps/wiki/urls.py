from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import WikiPageViewSet, WikiSidebarViewSet

router = DefaultRouter()
# This creates /wiki/api/pages/ and /wiki/api/pages/<slug>/
router.register(r'pages', WikiPageViewSet, basename='wikipage')
# This creates /wiki/api/sidebar/
router.register(r'sidebar', WikiSidebarViewSet, basename='wikisidebar')

urlpatterns = [
    path('', include(router.urls)), ] 


