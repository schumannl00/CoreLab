def user_can_access_section(user, section):
    if not user.is_authenticated:
        return False

    if user.is_superuser:
        return True

    # direct permission
    if section.allowed_users.filter(id=user.id).exists():
        return True

    # walk parents, but only those that pass permissions down
    parent = section.parent
    while parent is not None:
        if parent.inherit_permissions:
            if parent.allowed_users.filter(id=user.id).exists():
                return True
        parent = parent.parent

    # public only applies to the section itself
    return section.is_public
