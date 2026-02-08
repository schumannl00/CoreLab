from django.contrib import admin
from .models import Document

@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    # What you see in the table list
    list_display = ('title', 'owner', 'get_group', 'uploaded_at', 'has_content')
    
    # Sidebar filters for quick drilling down
    list_filter = ('uploaded_at', 'owner', 'owner__groups')
    
    # Search box in the admin (searches title and uploader)
    search_fields = ('title', 'owner__username', 'owner__first_name', 'owner__last_name')
    
    # Automatically set the owner to the current admin user if creating via admin
    def save_model(self, request, obj, form, change):
        if not obj.owner:
            obj.owner = request.user
        super().save_model(request, obj, form, change)

    # Helper to show the group in the list
    def get_group(self, obj):
        return ", ".join([g.name for g in obj.owner.groups.all()])
    get_group.short_description = 'User Groups'

    # Helper to see if the background text extraction worked, e.g. scanned pdfs can be spotted that way
    def has_content(self, obj):
        return bool(obj.content_index and obj.content_index.strip())
    has_content.boolean = True
    has_content.short_description = 'Indexed?'