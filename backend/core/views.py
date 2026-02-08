import json
from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from backend.apps.wiki.models import WikiSection # Adjust this import to your actual app name
from backend.apps.wiki.serializers import WikiSectionSerializer
from django.db.models import Q


def get_wiki_hierarchy(sections):
    """
    Recursively converts WikiSections and Pages into a nested 
    JSON-friendly list for the React Sidebar.
    """
    hierarchy = []
    for s in sections:
        hierarchy.append({
            'id': s.id,
            'name': s.name,
            'pages': list(s.pages.all().values('id', 'title', 'slug')),
            'children': get_wiki_hierarchy(s.children.all())
        })
    return hierarchy

#@login_required
def spa_index(request):
    # Prepare the sidebar data using the serializer logic
    root_sections = WikiSection.objects.filter(
        parent__isnull=True
    ).filter(
        Q(is_public=True) | Q(allowed_users=request.user)
    ).distinct()
    
    serializer = WikiSectionSerializer(root_sections, many=True)
    
    context = {
        'wiki_sections_json': json.dumps(serializer.data),
    }
    return render(request, '/home/schum/lab_wiki/backend/templates/core/spa_base.html', context)



def index(request):
    user_data = {
        "is_logged_in": False,
        "full_name": "",
        "username": "",
        "email": ""
    }

    if request.user.is_authenticated:
        user_data = {
            "is_logged_in": True,
            "id": request.user.id,
            "full_name": request.user.get_full_name() or request.user.username,
            "username": request.user.username,
            "email": request.user.email,
        }

    return render(request, 'index.html', {
        'user_json': user_data  # Pass this to your template
    })

