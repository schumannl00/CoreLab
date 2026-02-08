from rest_framework import permissions

class IsOwnerOrGroupReadOnly(permissions.BasePermission):
    """
    - Group members can see the file.
    - Only the owner can delete it.
    """
    def has_object_permission(self, request, view, obj):
        # 1. Check if user is in the correct group for viewing
        user_groups = request.user.groups.all()
        is_in_group = obj.group in user_groups

        # Allow viewing (GET, HEAD, OPTIONS) for group members
        if request.method in permissions.SAFE_METHODS:
            return is_in_group

        # 2. Only allow deletion (DELETE) if they are the owner
        if request.method == 'DELETE':
            return obj.owner == request.user

        return False