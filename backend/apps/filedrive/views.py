from rest_framework import viewsets, filters
from django_filters.rest_framework import DjangoFilterBackend
from .models import Document, Publication
from .serializers import DocumentListSerializer, PublicationSerializer
from backend.core.permissions import IsOwnerOrGroupReadOnly
from django.shortcuts import render 
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.decorators import api_view 
from django.db.models.functions import ExtractYear

class DocumentViewSet(viewsets.ModelViewSet):
    queryset = Document.objects.all().order_by('-uploaded_at')
    serializer_class = DocumentListSerializer
    permission_classes = [IsOwnerOrGroupReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['owner']
    search_fields = ['title', 'content_index'] # Precise search inside files!
    parser_classes = (MultiPartParser, FormParser)
    
    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
        

class UserListView(APIView):
    def get(self, request):
        users = User.objects.all().values('id', 'username')
        return Response(users)
    
    
@api_view(['GET'])
def get_filter_options(request):
    uploaders_raw = Document.objects.select_related('owner').values(
        'owner__id', 'owner__first_name', 'owner__last_name', 'owner__username'
    ).distinct()
    
    uploaders = []
    for u in uploaders_raw:
        # Priority: "First Last" -> "Username"
        full_name = f"{u['owner__first_name']} {u['owner__last_name']}".strip()
        display_name = full_name if full_name else u['owner__username']
        uploaders.append({'id': u['owner__id'], 'name': display_name})

   
    years = Document.objects.dates('uploaded_at', 'year', order='DESC')
    year_list = [d.year for d in years]

    return Response({
        'uploaders': uploaders,
        'years': year_list
    })
    

class PublicationViewSet(DocumentViewSet): # Inherit from your base view
    queryset = Publication.objects.all().order_by('-pub_date')
    serializer_class = PublicationSerializer
    
    search_fields = DocumentViewSet.search_fields + [
        'authors', 'journal', 'doi', 'abstract'
    ]
    
    filterset_fields = DocumentViewSet.filterset_fields + ['journal']

    
    