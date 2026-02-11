from django.contrib import admin
from .models import InventoryItem



@admin.register(InventoryItem)
class InventoryItemAdmin(admin.ModelAdmin): 
    list_display = ("name", "quantity", "unit", "location", "check_cycle", "threshold", "last_updated", "created_at", "next_check_date")
    list_filter = ( "location", "check_cycle", "threshold" )
    ordering =  ("name", "quantity")