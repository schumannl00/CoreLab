from django.db import models
from django.utils import timezone
from datetime import timedelta

class InventoryItem(models.Model):
    name = models.CharField(max_length=200)
    quantity = models.IntegerField(default=0)
    unit = models.CharField(max_length=20, default="pcs") # ml, mg, boxes, etc.
    location = models.CharField(max_length=100)
    last_updated = models.DateTimeField(auto_now=True)
    check_cycle = models.IntegerField()
    desired_stock = models.IntegerField(default=10)
    threshold = models.IntegerField(default=5)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
    
    
    class Meta:
        permissions = [
            ("can_edit_inventory_config", "Can edit restricted inventory fields"),
        ]
        
    @property
    def check_status(self):
        now = timezone.now()
        # Ensure we calculate the deadline exactly
        deadline = self.last_updated + timedelta(days=self.check_cycle)
        
        
        diff_seconds = (deadline - now).total_seconds()
        is_overdue = diff_seconds < 0

        
        #print(f"DEBUG: Item={self.name} | Now={now} | Deadline={deadline} | Diff={diff_seconds} | Overdue={is_overdue}")

        return {
            "is_overdue": is_overdue,
            "days_left": int(diff_seconds // 86400), # 86400 seconds in a day
            "deadline": deadline,
        }