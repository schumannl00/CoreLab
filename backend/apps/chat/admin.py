from django.contrib import admin
from .models import LabNote

@admin.register(LabNote)
class LabNoteAdmin(admin.ModelAdmin):
    list_display = ('user', 'content', 'created_at')

# Register your models here.
