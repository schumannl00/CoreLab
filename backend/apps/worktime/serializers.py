
from rest_framework import serializers
from .models import WorkEntry, CalendarEvent, UnlockRequest
from django.utils import timezone
from datetime import date as python_date

class WorkEntrySerializer(serializers.ModelSerializer):
    # Keep this as read_only
    user = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = WorkEntry
        fields = "__all__"
        # REMOVED UniqueTogetherValidator from here because it causes the "Required" error 
        # when the user field is read_only.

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
        
        duplicate_query = WorkEntry.objects.filter(
            user=user, 
            date=date, 
            start_time=start_time, 
            end_time=end_time
        )
        
        # If updating an existing entry, ignore the current entry itself
        if self.instance:
            duplicate_query = duplicate_query.exclude(pk=self.instance.pk)
            
        if duplicate_query.exists():
            raise serializers.ValidationError("You already have a work entry for this exact time range.")

        # 2. THE VACATION BLOCK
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
            
        # only directly allow edit for the current month: 
        is_past_month = date.year < today.year or (
            date.year == today.year and date.month < today.month)
        
        if is_past_month and not request.user.is_staff:
        # Check if an approved "UnlockRequest" exists for this user/month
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