from django.contrib import admin
from .models import WikiPage, WikiSection

@admin.register(WikiPage)
class WikiPageAdmin(admin.ModelAdmin):
    list_display = ("title", "section", "order", "updated_at")
    list_filter = ("section",)
    prepopulated_fields = {"slug": ("title",)} # Auto-types the URL as you type the Title
    ordering = ("section", "order", "title" )


    
    
@admin.register(WikiSection)
class WikiSectionAdmin(admin.ModelAdmin):
    list_display = ("name", "parent", "order", "is_public")
    list_filter = ("is_public", "parent")
    search_fields = ("name",)
    ordering = ("order", "name")