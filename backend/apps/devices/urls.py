# worktime/urls.py
from django.urls import path
from . import views



app_name = "devices"

urlpatterns = [
    
   
    path('api/bookings/', views.BookingListCreateAPI.as_view(), name='api_booking_list'),
    path('api/bookings/<int:pk>/', views.BookingDetailAPI.as_view(), name='api_booking_detail'), 
    path('api/quick-book/', views.quick_book, name='quick_book_api')] 