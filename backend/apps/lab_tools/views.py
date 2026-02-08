import os, uuid
from django.http import JsonResponse, FileResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from .processing import run_conversion_task, VOLATILE_ROOT

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_medical(request):
    session_id = str(uuid.uuid4())
    session_path = os.path.join(VOLATILE_ROOT, session_id)
    input_base = os.path.join(session_path, 'input')
    
    os.makedirs(input_base, exist_ok=True)
    os.makedirs(os.path.join(session_path, 'output'), exist_ok=True)

    files = request.FILES.getlist('files')
    
    for f in files:
        # f.name often contains "folder/subfolder/file.dcm" 
        # We need to ensure the subfolders exist in WSL
        file_relative_path = f.name
        full_dest_path = os.path.join(input_base, file_relative_path)
        
        # Create sub-directories if they exist in the upload
        os.makedirs(os.path.dirname(full_dest_path), exist_ok=True)

        with open(full_dest_path, 'wb+') as dest:
            for chunk in f.chunks():
                dest.write(chunk)

    # Now run your container with the exact flags you provided
    if run_conversion_task(session_id):
        output_dir = os.path.join(session_path, 'output')
        
        # New: Recursive list of all NIfTI files
        generated_files = []
        for root, dirs, files in os.walk(output_dir):
            for f in files:
                if f.endswith('.nii.gz'):
                    generated_files.append(f)
        
        return JsonResponse({
            'session_id': session_id,
            'files': generated_files
        })
    
    return JsonResponse({'error': 'Conversion failed'}, status=500)


@api_view(['GET'])
def download_specific_file(request, session_id, filename):
    # Convert the UUID object to a string for os.path.join
    str_session_id = str(session_id)
    
    # Security: Sanitization
    clean_name = os.path.basename(filename)
    
    # Use the string version of the ID here
    output_base = os.path.join(VOLATILE_ROOT, str_session_id, 'output')

    # Recursive search (the rest of your logic remains the same)
    target_file_path = None
    if os.path.exists(output_base):
        for root, dirs, files in os.walk(output_base):
            if clean_name in files:
                target_file_path = os.path.join(root, clean_name)
                break

    if target_file_path and os.path.exists(target_file_path):
        return FileResponse(open(target_file_path, 'rb'), as_attachment=True)
    
    return JsonResponse({'error': 'File not found.'}, status=404)

from django.shortcuts import render
from django.contrib.auth.decorators import login_required

@login_required
def medical_dashboard(request):
    # This renders the basic HTML container that React will mount into
    return render(request, "lab_tools/medical_main.html")