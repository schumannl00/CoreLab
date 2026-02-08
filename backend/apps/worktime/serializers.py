
from rest_framework import serializers
from .models import WorkEntry, CalendarEvent
from django.db.models import Q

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

        # 1. MANUALLY CHECK UNIQUENESS (Replacing the validator we removed)
        # This prevents the "This field is required" bug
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

        return data
        
    
    
class CalendarEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = CalendarEvent
        fields = ['id', 'title', 'start_date', 'end_date', 'event_type', "start_time", "end_time"]
        
    def validate(self, data):
        if data['start_date'] > data['end_date']:
            raise serializers.ValidationError("End date must be after start date.")
        return data