import pypdf
import docx
from django.db import models
from django.contrib.auth.models import User, Group

def get_searchable_text(file_field, max_chars=200000):
    """
    Extracts text from PDF or DOCX up to a hard character limit.
    """
    ext = file_field.name.split('.')[-1].lower()
    text_out = []
    current_count = 0

    try:
        # Handle PDF
        if ext == 'pdf':
            reader = pypdf.PdfReader(file_field.open('rb'))
            for page in reader.pages:
                page_text = page.extract_text() or ""
                text_out.append(page_text)
                current_count += len(page_text)
                if current_count >= max_chars:
                    break

        # Handle DOCX
        elif ext == 'docx':
            doc = docx.Document(file_field.open('rb'))
            for para in doc.paragraphs:
                text_out.append(para.text)
                current_count += len(para.text)
                if current_count >= max_chars:
                    break
        
        # Handle TXT
        elif ext == 'txt':
            text_out.append(file_field.read().decode('utf-8', errors='ignore'))

    except Exception as e:
        return f"Extraction Error: {str(e)}"

    return " ".join(text_out)[:max_chars]


class Document(models.Model):
    title = models.CharField(max_length=255)
    file = models.FileField(upload_to='docs/%Y/%m/')
    owner = models.ForeignKey(User, on_delete=models.CASCADE)
    group = models.ForeignKey(Group, on_delete=models.SET_NULL, null=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    
    # Hidden field for the search engine
    content_index = models.TextField(blank=True, editable=False)

    def save(self, *args, **kwargs):
        # Only run extraction if it's a new file
        if not self.pk:
            self.content_index = get_searchable_text(self.file)
        super().save(*args, **kwargs)
        
        
class Publication(Document):
    journal = models.CharField(max_length=255, blank=True)
    publisher = models.CharField(max_length=255, blank=True)
    doi = models.CharField(max_length=100, unique=True, blank=True, null=True)
    pub_date = models.DateField(null=True,)
    authors = models.TextField()
    abstract = models.CharField()