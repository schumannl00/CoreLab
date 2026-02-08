from rest_framework import serializers
from .models import PCBooking
from django.core.exceptions import ValidationError as DjangoValidationError

class PCBookingSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source='resource_name', read_only=True)
    user_name = serializers.CharField(source='user.username', read_only=True)
    display_name = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()

    class Meta:
        model = PCBooking
        fields = ['id', 'start_time', 'end_time', 'resource', 'title', 'user_name', 'can_delete', "display_name"]
        read_only_fields = ['id', 'user']

    def get_can_delete(self, obj):
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            return obj.user == request.user or request.user.is_superuser
        return False
    
    def validate(self, data):
        """
        Trigger the model's clean() method to catch overlaps
        before the serializer attempts to save.
        """
        # Create an instance to run validation
        instance = PCBooking(**data)
        
        # If we are updating, set the PK and User from the existing instance
        if self.instance:
            instance.pk = self.instance.pk
            instance.user = self.instance.user 
        else:
            # For new bookings, assign the user from the request context
            instance.user = self.context['request'].user

        try:
            instance.clean()
        except DjangoValidationError as e:
            # e.messages is a list of strings provided by Django
            error_msg = e.messages[0] if hasattr(e, 'messages') else str(e)
            raise serializers.ValidationError(error_msg)
            
        return data
    
    def get_display_name(self, obj):
        full_name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full_name if full_name else obj.user.username