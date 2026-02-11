
# worktime/views.py
from django.contrib.auth.decorators import login_required
from django.shortcuts import render
from urllib3 import request
from .models import WorkEntry, CalendarEvent, UserProfile, UnlockRequest
from backend.apps.wiki.models import WikiPage
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated, BasePermission
from .serializers import WorkEntrySerializer, CalendarEventSerializer, UnlockRequestSerializer
from django.utils import timezone
from django.db.models import Sum
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.db.models import Q


class IsOwnerOrAdmin(BasePermission):
    """
    Custom permission to only allow owners of an object or admins to edit/view it.
    """
    def has_object_permission(self, request, view, obj):
        return obj.user == request.user or request.user.is_staff
    
class WorkEntryListCreateAPI(generics.ListCreateAPIView):
    serializer_class = WorkEntrySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return WorkEntry.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class WorkEntryDetailAPI(generics.RetrieveUpdateDestroyAPIView):
    """
    Handles GET, PUT, PATCH, and DELETE for a single WorkEntry.
    """
    serializer_class = WorkEntrySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Ensure users can only edit/delete their OWN entries
        return WorkEntry.objects.filter(user=self.request.user)
    
    def perform_update(self, serializer):
        # Integrity: Automatically attach the current user
        serializer.save(user=self.request.user)

class CalendarListCreateAPI(generics.ListCreateAPIView):
    serializer_class = CalendarEventSerializer
    permission_classes = [IsAuthenticated]

   
    def get_queryset(self):
        queryset = CalendarEvent.objects.filter(user=self.request.user)
        target_date = self.request.query_params.get('date')
        
        if target_date:
            
            queryset = queryset.filter(
                Q(start_date__lte=target_date) & Q(end_date__gte=target_date)
            )
        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
        

class CalendarEventDetailAPI(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CalendarEventSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        return CalendarEvent.objects.filter(user=self.request.user)
    
    
@api_view(['GET'])
@permission_classes([IsAuthenticated]) 
def get_worktime_stats(request):
    user = request.user
    now = timezone.now()
    
    # Calculate total hours
    total_logged = WorkEntry.objects.filter(
        user=user,
        date__month=now.month,
        date__year=now.year
    ).aggregate(total=Sum('hours'))['total'] or 0
    
    # Use .get() or try/except to prevent 500 errors on missing profiles
    try:
        profile = user.profile
        target = float(profile.monthly_target_hours)
    except (AttributeError, UserProfile.DoesNotExist):
        target = 160.0
    
    return Response({
        'logged': float(total_logged),
        'target': target,
        'remaining': max(0, target - float(total_logged)),
        'percentage': (float(total_logged) / target) * 100 if target > 0 else 0
    })
    
    


@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        UserProfile.objects.create(user=instance)
        
        


class UnlockRequestListCreateView(generics.ListCreateAPIView):
    serializer_class = UnlockRequestSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return UnlockRequest.objects.all()
        return UnlockRequest.objects.filter(user=user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user, status='PENDING')
