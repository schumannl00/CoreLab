from rest_framework import serializers
from django.db.models import Q
from .models import WikiPage, WikiSection

class WikiPageDetailSerializer(serializers.ModelSerializer):
    """Full detail for the Wiki Page view."""
    section_name = serializers.ReadOnlyField(source='section.name')

    class Meta:
        model = WikiPage
        fields = ['id', 'title', 'slug', 'content', 'updated_at', 'section_name']

class WikiPageSummarySerializer(serializers.ModelSerializer):
    """Lightweight version for the sidebar list."""
    class Meta:
        model = WikiPage
        fields = ['title', 'slug']

class WikiSectionSerializer(serializers.ModelSerializer):
    """Recursive serializer for the sidebar folders."""
    pages = serializers.SerializerMethodField()
    children = serializers.SerializerMethodField()

    class Meta:
        model = WikiSection
        fields = ['id', 'name', 'pages', 'children']

    def get_pages(self, obj):
        """Filter pages based on user permissions."""
        request = self.context.get('request')
        # If no request or user is anonymous, only show public sections
        if not request or not request.user or request.user.is_anonymous:
            pages = obj.pages.filter(section__is_public=True).distinct()
        else:
            pages = obj.pages.filter(
                Q(section__is_public=True) | Q(section__allowed_users=request.user)
            ).distinct()
            
        return WikiPageSummarySerializer(pages, many=True).data

    def get_children(self, obj):
        """Recursively serialize child sections with permission filtering."""
        request = self.context.get('request')
        
        # Determine accessible child sections
        if not request or not request.user or request.user.is_anonymous:
            children = obj.children.filter(is_public=True).distinct()
        else:
            children = obj.children.filter(
                Q(is_public=True) | Q(allowed_users=request.user)
            ).distinct()

        return WikiSectionSerializer(
            children, 
            many=True, 
            context=self.context
        ).data