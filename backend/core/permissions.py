from rest_framework import permissions

class IsOwnerOrGroupReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        # 1. "God Mode": Admins/Staff can do everything
        if request.user.is_staff:
            return True

        # 2. Check group membership
        # Pro-Tip: .exists() is faster than fetching .all() and comparing
        is_in_group = request.user.groups.filter(id=obj.group.id).exists()

        # 3. Read Access
        if request.method in permissions.SAFE_METHODS:
            return is_in_group

        # 4. Write Access (DELETE, PUT, PATCH)
        # Note: I included PUT/PATCH so owners can edit notes too
        return obj.owner == request.user
    
    
class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Object-level permission to only allow owners of an object to edit it.
    Assumes the model instance has an `owner` or `user` attribute.
    """

    def has_object_permission(self, request, view, obj):
        # 1. Read-only permissions (GET, HEAD, OPTIONS) are always allowed
        if request.method in permissions.SAFE_METHODS:
            return True

        # 2. Staff/Superusers can always bypass for maintenance
        if request.user and request.user.is_staff:
            return True

        # 3. Dynamic attribute check (handles both 'user' and 'owner' fields)
        # This makes it work for both WorkEntry and Document models
        owner = getattr(obj, 'user', getattr(obj, 'owner', None))

        return owner == request.user