
from django.contrib import admin
from .models import WorkEntry, CalendarEvent, UserProfile, UnlockRequest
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

@admin.register(UnlockRequest)
class UnlockRequestAdmin(admin.ModelAdmin):
    # What you see in the list view
    list_display = ('user', 'month', 'year', 'status', 'created_at')
    list_filter = ('status', 'year', 'month')
    search_fields = ('user__username', 'reason')
    readonly_fields = ('created_at',)
    
    # The modern way to add bulk actions
    actions = ['approve_requests', 'deny_requests']

    @admin.display(description="Mark selected requests as Approved")
    def approve_requests(self, request, queryset):
        updated = queryset.update(status='APPROVED')
        self.message_user(request, f"{updated} requests were successfully approved.")

    @admin.display(description="Mark selected requests as Denied")
    def deny_requests(self, request, queryset):
        updated = queryset.update(status='DENIED')
        self.message_user(request, f"{updated} requests were denied.")