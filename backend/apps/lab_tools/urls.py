# lab_tools/urls.py
from django.urls import path
from . import views

app_name = 'lab_tools'
 
urlpatterns = [
   path('dashboard/', views.medical_dashboard, name='medical-dashboard'),
    path('api/convert/', views.upload_medical, name='medical-convert'),
    path('api/download/<uuid:session_id>/<str:filename>/', views.download_specific_file, name='medical-download'),
]




