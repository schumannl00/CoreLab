
# worktime/views.py
from django.contrib.auth.decorators import login_required
from django.shortcuts import render
from .models import WorkEntry, CalendarEvent, UserProfile
from backend.apps.wiki.models import WikiPage
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from .serializers import WorkEntrySerializer, CalendarEventSerializer
from django.utils import timezone
from django.db.models import Sum
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver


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
        return CalendarEvent.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
        
# Add this new class
class CalendarEventDetailAPI(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CalendarEventSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return CalendarEvent.objects.filter(user=self.request.user)
    
    
@login_required
def overview(request):
    return render(request, "worktime/overview.html", {
        # We only pass data that React CANNOT fetch easily (like global sidebar nav)
        'wiki_pages': WikiPage.objects.all() 
    })
    
@login_required
def planner(request):
    return render(request, "worktime/planner.html", {
        'wiki_pages': WikiPage.objects.all()
    })
    
    
    
@login_required
@api_view(['GET'])
def get_worktime_stats(request):
    user = request.user
    now = timezone.now()
    
    # Calculate total hours logged this month
    total_logged = WorkEntry.objects.filter(
        user=user,
        date__month=now.month,
        date__year=now.year
    ).aggregate(total=Sum('hours'))['total'] or 0
    
    # Get target from profile (fallback to 160 if profile doesn't exist)
    target = getattr(user.profile, 'monthly_target_hours', 160)
    
    return Response({
        'logged': total_logged,
        'target': target,
        'remaining': max(0, float(target) - float(total_logged)),
        'percentage': (float(total_logged) / float(target)) * 100 if target > 0 else 0
    })
    
    


@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        UserProfile.objects.create(user=instance)