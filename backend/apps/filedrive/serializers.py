from .models import Document, Publication
from rest_framework import serializers

class DocumentListSerializer(serializers.ModelSerializer):
    owner_name = serializers.ReadOnlyField(source='owner.username')
    is_owner = serializers.SerializerMethodField()
    owner_display_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Document
        # content_index is EXCLUDED here to save bandwidth/memory
        fields = ['id', 'title', 'file', 'owner_display_name', 'uploaded_at', 'is_owner', 'owner_name']
    
    def get_owner_display_name(self, obj):
        # Get the full name, but strip whitespace just in case
        full_name = obj.owner.get_full_name().strip()
        # Fallback to username if first/last names are missing
        return full_name if full_name else obj.owner.username
    
    def get_is_owner(self, obj):
        return obj.owner == self.context['request'].user
    
    
class PublicationSerializer(DocumentListSerializer):
    class Meta(DocumentListSerializer.Meta): 
        model = Publication
        fields = DocumentListSerializer.Meta.fields + [
            'journal', 'publisher', 'doi', 'pub_date', 'authors', 'abstract'
        ]
        
        