from rest_framework import viewsets
from .models import InventoryItem
from .serializers import InventoryItemSerializer
from rest_framework.response import Response

class InventoryItemViewSet(viewsets.ModelViewSet):
    queryset = InventoryItem.objects.all()
    serializer_class = InventoryItemSerializer

    # This ensures the 'request' is passed to the serializer context
    # so we can check permissions inside the serializer logic.
    def get_serializer_context(self):
        context = super().get_serializer_context()
        context.update({"request": self.request})
        return context
    
    def list(self, request, *args, **kwargs):
        # 1. Get the standard queryset
        queryset = self.get_queryset()
        
        # 2. Sort the data for the LIST view specifically
        # We sort by the calculated deadline property (earliest first)
        sorted_data = sorted(
            queryset, 
            key=lambda x: x.check_status['deadline']
        )
        
        # 3. Serialize and return
        serializer = self.get_serializer(sorted_data, many=True)
        return Response(serializer.data)