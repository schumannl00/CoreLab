from django.db import models
from django.contrib.auth.models import User
from django.conf import settings 


User = settings.AUTH_USER_MODEL

class WikiSection(models.Model):
    name = models.CharField(max_length=100)

    parent = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        related_name="children",
        on_delete=models.CASCADE
    )

    order = models.PositiveIntegerField(default=0)
    is_public = models.BooleanField(default=True)
    allowed_users = models.ManyToManyField(
        User,
        blank=True,
        related_name="wiki_sections"
    )
    inherit_permissions = models.BooleanField(
        default=True,
        help_text="If unchecked, this section does NOT grant access to its children."
    )

    class Meta:
        ordering = ["order", "name"]

    def __str__(self):
        if self.parent:
            return f"{self.parent} → {self.name}"
        return self.name



class WikiPage(models.Model):
    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)
    content = models.TextField()
    updated_at = models.DateTimeField(auto_now=True)
    section = models.ForeignKey(
        WikiSection,
        on_delete=models.PROTECT,
        related_name="pages", null = True, blank = True
    )

    order = models.PositiveIntegerField(default=0)

    def __str__(self):
        return self.title


    






