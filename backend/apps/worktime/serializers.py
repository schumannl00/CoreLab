
from rest_framework import serializers
from .models import WorkEntry, CalendarEvent, UnlockRequest
from django.utils import timezone
from datetime import date as python_date

from datetime import time
from django.db.models import Q

class WorkEntrySerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = WorkEntry
        fields = "__all__"

    def validate_hours(self, value):
        if value > 24:
            raise serializers.ValidationError("You cannot work more than 24 hours in a day.")
        return value

    def validate(self, data):
        request = self.context.get('request')
        if not request or not request.user:
            return data

        user = request.user
        date = data.get('date')
        start_time = data.get('start_time')
        end_time = data.get('end_time')
        today = timezone.now().date()

        # --- 1. OVERLAP & ALL-DAY (TRIP) LOGIC ---
        # Look for ANY entries on this day
        existing_on_day = WorkEntry.objects.filter(user=user, date=date)
        if self.instance:
            existing_on_day = existing_on_day.exclude(pk=self.instance.pk)

        for entry in existing_on_day:
            # Scenario A: One of the entries is an "All-Day" (Trip) block (start_time is None)
            if entry.start_time is None or start_time is None:
                raise serializers.ValidationError(
                    f"Conflict on {date}: An all-day entry (Trip or Holiday) already exists or you are trying to add one."
                )
            
            # Scenario B: Both have times, check for overlap
            # Logic: (StartA < EndB) AND (EndA > StartB)
            if start_time < entry.end_time and end_time > entry.start_time:
                raise serializers.ValidationError(
                    f"Time conflict: You already have a log for {entry.start_time.strftime('%H:%M')} - {entry.end_time.strftime('%H:%M')}."
                )

        # --- 2. THE VACATION BLOCK ---
        vacation_exists = CalendarEvent.objects.filter(
            user=user,
            event_type='VACATION',
            start_date__lte=date,
            end_date__gte=date
        ).exists()

        if vacation_exists:
            raise serializers.ValidationError(
                f"Cannot log time: {date} is marked as VACATION in your calendar."
            )
            
        # --- 3. LOCKING LOGIC ---
        is_past_month = date.year < today.year or (
            date.year == today.year and date.month < today.month)
        
        if is_past_month and not request.user.is_staff:
            has_permission = UnlockRequest.objects.filter(
                user=user,
                month=date.month,
                year=date.year,
                status='APPROVED'
            ).exists()
            
            if not has_permission: 
                raise serializers.ValidationError(f"Editing for {date.strftime('%B %Y')} is locked. "
                    "Please submit an Unlock Request.")

        return data
        
    
    
class CalendarEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = CalendarEvent
        fields = ['id', 'title', 'start_date', 'end_date', 'event_type', "start_time", "end_time"]
        
    def validate(self, data):
        if data['start_date'] > data['end_date']:
            raise serializers.ValidationError("End date must be after start date.")
        return data
    
    
class UnlockRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = UnlockRequest
        fields = ['id', 'month', 'year', 'reason', 'status', 'created_at']
        read_only_fields = ['status', 'created_at']