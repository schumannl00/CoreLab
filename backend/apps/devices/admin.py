from django.contrib import admin
from .models import PCBooking

# Register your models here.
@admin.register(PCBooking)
class PCBookingAdmin(admin.ModelAdmin):
    list_display = ('user', 'start_time', 'end_time' )