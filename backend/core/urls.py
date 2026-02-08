"""
URL configuration for core project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include, re_path
from django.contrib.auth import views as auth_views
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import TemplateView
from .views import spa_index
from django.views.static import serve



urlpatterns = [
    path('admin/', admin.site.urls),

    path('wiki/api/', include('backend.apps.wiki.urls')),
    path('filedrive/api/', include('backend.apps.filedrive.urls')),

    path('login/', auth_views.LoginView.as_view(
        template_name='registration/login.html'
    ), name='login'),
    path('logout/', auth_views.LogoutView.as_view(), name='logout'),

    path("worktime/", include("backend.apps.worktime.urls")),
    path('devices/', include('backend.apps.devices.urls')),
    path('inventory/', include('backend.apps.inventory.urls')),
    path('lab-tools/', include('backend.apps.lab_tools.urls')),
    path('chat/', include('backend.apps.chat.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)


urlpatterns += [
    re_path(r'^.*$', TemplateView.as_view(template_name='/home/schum/lab_wiki/backend/templates/core/spa_base.html')),
]
