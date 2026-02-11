# views.py
from rest_framework import viewsets, permissions
from .models import LabNote
from .serializers import LabNoteSerializer
from backend.core.permissions import IsOwnerOrReadOnly



class LabNoteViewSet(viewsets.ModelViewSet):
    serializer_class = LabNoteSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrReadOnly]
    
    # Must be a full queryset for the 'Detail' views (PUT/DELETE) to work
    queryset = LabNote.objects.all().order_by('created_at')

    def get_queryset(self):
        qs = LabNote.objects.all().order_by('created_at')
        # Only slice for the list view, not for detail lookups
        if self.action == 'list':
            return qs[:50]
        return qs
    
    def perform_create(self, serializer):
        
        serializer.save(user=self.request.user)

    def perform_update(self, serializer):
        serializer.save(user=self.request.user)