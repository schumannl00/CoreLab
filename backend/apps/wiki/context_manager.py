
from .models import WikiSection

def wiki_sidebar(request):
    if not request.user.is_authenticated:
        return {}

    sections = WikiSection.objects.prefetch_related("pages", "children")

    return {"wiki_sections": sections}
