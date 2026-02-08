from django.urls import path
from . import views
from .views import get_worktime_stats


app_name = "worktime"

urlpatterns = [
    # The Landiing Page
    path("worktime", views.overview, name="overview"),
    
    # The API Endpoints
    path("api/entries/", views.WorkEntryListCreateAPI.as_view(), name="api_entries"),
    path("api/entries/<int:pk>/", views.WorkEntryDetailAPI.as_view(), name="api_entry_detail"), 
    path("api/events/", views.CalendarListCreateAPI.as_view(), name="api_events"),
    path("api/events/<int:pk>/", views.CalendarEventDetailAPI.as_view()), 
    path("planner/", views.planner, name="planner"),
    path('api/user-target/', get_worktime_stats, name='user-target')
]