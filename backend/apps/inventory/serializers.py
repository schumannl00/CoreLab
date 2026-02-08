# Create this new file in your inventory app folder
from rest_framework import serializers
from .models import InventoryItem

class InventoryItemSerializer(serializers.ModelSerializer):
    is_manager = serializers.SerializerMethodField()
    check_status = serializers.ReadOnlyField()
    
    class Meta:
        model = InventoryItem
        fields = '__all__'

    def get_is_manager(self, obj):
        user = self.context['request'].user
        # This checks if the user has the permission via ANY group they are in
        return user.has_perm('inventory.can_edit_inventory_config')

    def validate(self, data):
        if self.instance and not self.get_is_manager(None):
            # The "Manager-only" list
            restricted = ['name', 'check_cycle', 'desired_stock', 'threshold']
            
            for field in restricted:
                if field in data and data[field] != getattr(self.instance, field):
                    raise serializers.ValidationError({
                        field: "You need Manager permissions to change this setting."
                    })
        return data
    
    def get_check_status(self, obj):
        try:
            return obj.check_status
        except Exception:
            # Fallback so React doesn't see "undefined"
            return {"is_overdue": False, "days_left": 0, "deadline": None}