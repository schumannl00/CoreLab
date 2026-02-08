from django import forms
from .models import InventoryItem

class InventoryItemForm(forms.ModelForm):
    class Meta:
        model = InventoryItem
        fields = ['name', 'quantity', 'unit', 'threshold', 'location', 'check_cycle',  'desired_stock']
        # We can add Tailwind classes directly here
        widgets = {
            'name': forms.TextInput(attrs={'class': 'w-full p-2 border rounded-lg'}),
            'quantity': forms.NumberInput(attrs={'class': 'w-full p-2 border rounded-lg'}),
            'unit': forms.TextInput(attrs={'class': 'w-full p-2 border rounded-lg'}),
            'threshold': forms.NumberInput(attrs={'class': 'w-full p-2 border rounded-lg'}),
            'location': forms.TextInput(attrs={'class': 'w-full p-2 border rounded-lg'}),
            'check_cycle' : forms.NumberInput(attrs={'class': 'w-full p-2 border rounded-lg'}),
            'desired_stock' : forms.NumberInput(attrs={'class': 'w-full p-2 border rounded-lg'})
        }