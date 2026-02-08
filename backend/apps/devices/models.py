from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError
from django.utils import timezone

class PCBooking(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    
    RESOURCE_CHOICES = [
        ('Mi', 'Mimics'),
        ('3DP', '3D Printer'),
        ('3DSc', '3D Scanner'),
        ('KI', 'KI PC'),
    ]
    resource = models.CharField(max_length=10, choices=RESOURCE_CHOICES, default='Mi')

    def clean(self):
        # Basic sanity checks
        if self.start_time and self.end_time:
            if self.start_time >= self.end_time:
                raise ValidationError("End time must be after start time.")
            
            # Optional: prevent booking in the past
            # if self.start_time < timezone.now():
            #      pass 

        # The Conflict Check
        # Find events that overlap with the requested time for the same resource
        conflicts = PCBooking.objects.filter(
            resource=self.resource,
            start_time__lt=self.end_time, # Existing starts before new ends
            end_time__gt=self.start_time  # Existing ends after new starts
        )
        
        # If updating, exclude self from conflict check
        if self.pk:
            conflicts = conflicts.exclude(pk=self.pk)

        if conflicts.exists():
            c = conflicts.first()
            # Format time for readability
            conflict_end = c.end_time.strftime('%H:%M')
            raise ValidationError(
                f"Conflict! {self.resource_name} is already taken by "
                f"{c.user.username} until {conflict_end}."
            )
    
    @property
    def css_classes(self):
        colors = {
            'Mi': 'bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-200',
            '3DP': 'bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200',
            '3DSc': 'bg-indigo-100 text-indigo-800 border-indigo-200 hover:bg-indigo-200',
            'KI': 'bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200',
        }
        return colors.get(self.resource, 'bg-slate-100')
    
    @property
    def resource_name(self):
        return dict(self.RESOURCE_CHOICES).get(self.resource, self.resource)