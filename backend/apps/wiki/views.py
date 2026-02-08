from rest_framework import viewsets, permissions
from django.db.models import Q
from .models import WikiPage, WikiSection
from .serializers import WikiPageDetailSerializer, WikiSectionSerializer

class WikiPageViewSet(viewsets.ReadOnlyModelViewSet):
    """API for viewing individual protocols by slug."""
    serializer_class = WikiPageDetailSerializer
    lookup_field = 'slug'

    def get_queryset(self):
        user = self.request.user
        # Filter pages based on whether the parent section is public or user is allowed
        return WikiPage.objects.filter(
            Q(section__is_public=True) | Q(section__allowed_users=user)
        ).distinct()

class WikiSidebarViewSet(viewsets.ReadOnlyModelViewSet):
    """API for the recursive sidebar structure."""
    serializer_class = WikiSectionSerializer

    def get_queryset(self):
        user = self.request.user
        # Get only root sections (parent=null) that the user can see
        return WikiSection.objects.filter(
            parent__isnull=True
        ).filter(
            Q(is_public=True) | Q(allowed_users=user)
        ).distinct()

