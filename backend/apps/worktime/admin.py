
from django.contrib import admin
from .models import WorkEntry, CalendarEvent, UserProfile
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.models import User

@admin.register(WorkEntry)
class WorkEntryAdmin(admin.ModelAdmin):
    list_display = ("user", "date", "hours", "note", "event_link" )
    list_filter = ("user", "date", "event_link")
    search_fields = ("user__username",)

@admin.register(CalendarEvent)
class CalenderEventAdmin(admin.ModelAdmin): 
    list_display = ("user", "title", "start_date", "end_date", "event_type")
    list_filter = ("user", "title", "start_date", "end_date", "event_type")
    search_fields = ("user__username",)
    
    
# This allows you to edit the profile directly on the User page
class UserProfileInline(admin.StackedInline):
    model = UserProfile
    can_delete = False
    verbose_name_plural = 'Lab Wiki Profile'

class UserAdmin(BaseUserAdmin):
    inlines = (UserProfileInline,)

# Re-register UserAdmin
admin.site.unregister(User)
admin.site.register(User, UserAdmin)