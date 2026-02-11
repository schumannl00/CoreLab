# worktime/models.py
from django.conf import settings
from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from django.dispatch import receiver
from datetime import timedelta
from django.db.models.signals import post_save
from django.contrib.auth.models import User

User = settings.AUTH_USER_MODEL

EVENT_TYPES = [
    ('TRIP', 'Work Trip'),
    ('VACATION', 'Vacation'),
    ('MEETING', 'Meeting/Other'),
]

class CalendarEvent(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    title = models.CharField(max_length=200) # Renamed from 'description'
    start_date = models.DateField()
    end_date = models.DateField()
    start_time = models.TimeField(null = True, blank = True)
    end_time = models.TimeField(null = True, blank = True)
    event_type = models.CharField(max_length=20, choices=EVENT_TYPES, default='MEETING')
    
    # Optional: Add a 'color' field if you want users to pick custom colors later on, might not be needed 
    

    def __str__(self):
        return f"{self.title} ({self.event_type})"
    
    
class WorkEntry(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="work_entries")
    date = models.DateField(db_index=True)
    hours = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        validators=[
            MinValueValidator(0),
            MaxValueValidator(24)
        ]
    ) 
    start_time = models.TimeField(null=True, blank=True)
    end_time = models.TimeField(null=True, blank=True) 
    note = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    event_link = models.ForeignKey(CalendarEvent, null=True, blank=True, on_delete=models.CASCADE)
    
    
    class Meta:
        ordering = ["-date"]
        unique_together = ("user", "date", "start_time", "end_time")  #  prevents double entry per day

    def __str__(self):
        return f"{self.user} - {self.date} - {self.hours}h"


    
@receiver(post_save, sender=CalendarEvent)
def handle_calendar_event(sender, instance, created, **kwargs):
    """
    Decide what to do based on the Event Type.
    """
    # 1. Clean up old linked entries (if editing dates/types)
    WorkEntry.objects.filter(event_link=instance).delete()

    # 2. LOGIC SWITCH
    if instance.event_type == 'TRIP':
        # WORK TRIP: Auto-fill 8 hours
        current_date = instance.start_date
        while current_date <= instance.end_date:
            WorkEntry.objects.create(
                user=instance.user,
                date=current_date,
                hours=8.0,
                note=f"Trip: {instance.title}",
                event_link=instance
            )
            current_date += timedelta(days=1)


    elif instance.event_type == 'MEETING':
        # MEETING: Just visual. Maybe send an email alert in the future.
        pass
    
    
class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    monthly_target_hours = models.DecimalField(max_digits=5, decimal_places=2, default=160.00)

    def __str__(self):
        return f"{self.user.username}'s Profile"
    
@receiver(post_save, sender=User)
def handle_user_profile(sender, instance, created, **kwargs):
    if created:
        # This only runs when a user is BRAND NEW
        UserProfile.objects.create(user=instance)
    else:
        # This ensures the profile is saved if the user is updated
        if hasattr(instance, 'profile'):
            instance.profile.save()
            
            
class UnlockRequest(models.Model):
    STATUS_CHOICES = [('PENDING', 'Pending'), ('APPROVED', 'Approved'), ('DENIED', 'Denied')]
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    month = models.IntegerField()
    year = models.IntegerField()
    reason = models.TextField()
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='PENDING')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'month', 'year')
        
    def __str__(self):
        return f"Unlock {self.month}/{self.year} for {self.user.username}"