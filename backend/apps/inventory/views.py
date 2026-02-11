from rest_framework import viewsets
from .models import InventoryItem
from .serializers import InventoryItemSerializer
from rest_framework.response import Response
from datetime import timedelta
from django.utils import timezone
from django.db.models import F

class InventoryItemViewSet(viewsets.ModelViewSet):
    serializer_class = InventoryItemSerializer

    def get_queryset(self):
        return InventoryItem.objects.all()

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        
        # Sort in memory since 'deadline' is a property, not a DB field
        # We use .get() to avoid KeyErrors if the property returns an empty dict
        sorted_data = sorted(
            queryset, 
            key=lambda x: x.check_status.get('deadline', '9999-12-31') 
        )
        
        # Check for the widget's filter
        urgent_days = request.query_params.get('urgent_days')
        if urgent_days:
            # Filter the already sorted list
            sorted_data = [
                item for item in sorted_data 
                if item.check_status.get('days_left', 99) <= int(urgent_days)
            ]

        serializer = self.get_serializer(sorted_data, many=True)
        return Response(serializer.data)