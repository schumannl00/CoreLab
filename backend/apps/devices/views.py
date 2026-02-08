
from .models import PCBooking
from .serializers import PCBookingSerializer
from django.utils import timezone 
from datetime import timedelta
from rest_framework import generics, permissions
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.core.exceptions import ValidationError as DjangoValidationError

# --- Custom Permissions ---
class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.user == request.user or request.user.is_superuser

# --- API Views ---

class BookingListCreateAPI(generics.ListCreateAPIView):
    serializer_class = PCBookingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = PCBooking.objects.all()
        
        # Filter by Date Range (passed by FullCalendar)
        start = self.request.query_params.get('start')
        end = self.request.query_params.get('end')
        
        if start and end:
            # Overlap logic: Event Start < View End AND Event End > View Start
            queryset = queryset.filter(start_time__lt=end, end_time__gt=start)
            
        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class BookingDetailAPI(generics.RetrieveUpdateDestroyAPIView):
    queryset = PCBooking.objects.all()
    serializer_class = PCBookingSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly]


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def quick_book(request):
    resource_id = request.data.get('resource')
    user = request.user
    
    now = timezone.now()
    end_time = now + timedelta(minutes=60)
    
    booking = PCBooking(
        resource=resource_id,
        user=user,
        start_time=now,
        end_time=end_time
    )

    try:
        booking.clean() # Run model validation (overlap check)
        booking.save()
        return Response({"status": "Successful booking", "id": booking.id})
    except DjangoValidationError as e:
        msg = e.messages[0] if hasattr(e, 'messages') else str(e)
        return Response({"error": msg}, status=400)
