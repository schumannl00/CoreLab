# lab_tools/processing.py
import os, shutil, threading, docker, time
from pathlib import Path

VOLATILE_ROOT = os.path.join(Path.home(), 'lab_volatile')

# 1. DEFINE THIS FIRST
def cleanup_session(session_path):
    """Wait 10 minutes then wipe the folder for compliance."""
    # Using 600s (10m) to ensure 1000+ slice CT scans finish processing/downloading
    time.sleep(600) 
    if os.path.exists(session_path):
        shutil.rmtree(session_path)
        print(f"Compliance Clean: {session_path} removed.")

# 2. THEN DEFINE THE RUNNER
def run_conversion_task(session_id):
    client = docker.from_env()
    session_path = os.path.join(VOLATILE_ROOT, session_id)
    
    uid = os.getuid()
    gid = os.getgid()
    
    container_command = [
        "--input", "/data/input",
        "--output", "/data/output",
        "--all",
        "--workers", "4"
    ]

    try:
        
        client.containers.run(
            "schumannl/dicomtonifti:v.1.3",
            command=container_command,
            volumes={session_path: {'bind': '/data', 'mode': 'rw'}},
            user=f"{uid}:{gid}",
            remove=True
        )
        
        
        threading.Thread(target=cleanup_session, args=(session_path,)).start()
        return True
    except Exception as e:
        print(f"Docker SDK Error: {e}")
        return False