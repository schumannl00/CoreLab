from rest_framework import serializers
from .models import LabNote

class LabNoteSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')
    is_owner = serializers.SerializerMethodField()
    display_name = serializers.SerializerMethodField()

    class Meta:
        model = LabNote
        fields = ['id', 'username', 'content', 'created_at', 'is_owner', 'display_name']
        read_only_fields = ['username', 'created_at']

    def get_is_owner(self, obj):
        return obj.user == self.context['request'].user
    
    def get_display_name(self, obj):
        # Concatenate first and last name
        full_name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        # Fallback to username if the proper name isn't set
        return full_name if full_name else obj.user.username