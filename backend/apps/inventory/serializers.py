# Create this new file in your inventory app folder
from rest_framework import serializers
from .models import InventoryItem


class InventoryItemSerializer(serializers.ModelSerializer):
    is_manager = serializers.SerializerMethodField()
    # ReadOnlyField is fine, but SerializerMethodField is safer for fallback logic
    check_status = serializers.SerializerMethodField()
    
    class Meta:
        model = InventoryItem
        fields = '__all__'

    def get_is_manager(self, obj):
        user = self.context['request'].user
        return user.has_perm('inventory.can_edit_inventory_config')

    def get_check_status(self, obj):
        # Ensures that even if the model property fails, the frontend stays alive
        data = getattr(obj, 'check_status', {})
        return {
            "is_overdue": data.get("is_overdue", False),
            "days_left": data.get("days_left", 0),
            "deadline": data.get("deadline", None)
        }

    def validate(self, data):
        # Only check restrictions if we are UPDATING an existing item
        if self.instance and not self.get_is_manager(None):
            restricted = ['name', 'check_cycle', 'desired_stock', 'threshold']
            
            # Check if the user is trying to change a forbidden field
            for field in restricted:
                if field in data and data[field] != getattr(self.instance, field):
                    raise serializers.ValidationError({
                        field: "Manager permissions required to edit this configuration."
                    })
        return data