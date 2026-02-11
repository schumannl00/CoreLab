from django.db import models
from django.utils import timezone
from datetime import timedelta

class InventoryItem(models.Model):
    name = models.CharField(max_length=200)
    quantity = models.IntegerField(default=0)
    unit = models.CharField(max_length=20, default="pcs") # ml, mg, boxes, etc.
    location = models.CharField(max_length=100)
    check_cycle = models.IntegerField()
    threshold = models.IntegerField(default=5)
    last_updated = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)
    next_check_date = models.DateField(blank=True, db_index=True)

    def __str__(self):
        return self.name
    
    
    class Meta:
        permissions = [
            ("can_edit_inventory_config", "Can edit restricted inventory fields"),
        ]
        
    @property
    def check_status(self):
        # Keep this for your React Serializer, but it now uses the DB field
        today = timezone.now().date()
        days_left = (self.next_check_date - today).days
        return {
            "is_overdue": days_left < 0,
            "days_left": days_left,
            "deadline": self.next_check_date
        }
    def save(self, *args, **kwargs):
        # Automatically calculate the deadline so the DB can sort it
        self.next_check_date = timezone.now().date() + timedelta(days=self.check_cycle)
        super().save(*args, **kwargs)