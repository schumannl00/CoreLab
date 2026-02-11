from rest_framework import serializers
from .models import PCBooking
from django.core.exceptions import ValidationError as DjangoValidationError


class PCBookingSerializer(serializers.ModelSerializer):
    # 'resource_name' should be a property on your PCBooking model
    title = serializers.CharField(source='resource_name', read_only=True)
    user_name = serializers.CharField(source='user.username', read_only=True)
    display_name = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()

    class Meta:
        model = PCBooking
        fields = ['id', 'start_time', 'end_time', 'resource', 'title', 'user_name', 'can_delete', "display_name"]
        read_only_fields = ['id', 'user']

    def get_display_name(self, obj):
        # Concatenate first and last name
        full_name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        # Fallback to username if the proper name isn't set
        return full_name if full_name else obj.user.username

    def get_can_delete(self, obj):
        user = self.context['request'].user
        # Staff/Superusers can moderate, owners can delete their own
        return obj.user == user or user.is_staff
    
    def validate(self, data):
        # Ensure we don't allow end_time before start_time
        start = data.get('start_time', self.instance.start_time if self.instance else None)
        end = data.get('end_time', self.instance.end_time if self.instance else None)

        if start and end and start >= end:
            raise serializers.ValidationError("Booking must end after it starts.")

        # Logic for Overlap Prevention
        # We check the database directly for any booking of the SAME resource
        # that overlaps with these times, excluding the current booking if updating.
        resource = data.get('resource', self.instance.resource if self.instance else None)
        
        overlaps = PCBooking.objects.filter(
            resource=resource,
            start_time__lt=end,
            end_time__gt=start
        )
        
        if self.instance:
            overlaps = overlaps.exclude(pk=self.instance.pk)
            
        if overlaps.exists():
            raise serializers.ValidationError("This device is already booked for this time slot.")
            
        return data

