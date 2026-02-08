from django import template
from datetime import timedelta
from django.utils import timezone 

register = template.Library()

@register.filter
def get_item(d, key):
    return d.get(key, [])

@register.filter
def booking_day_type(booking, day):
    start = booking.start_time.date()
    end = booking.end_time.date()

    if day == start and day == end:
        return "single"
    if day == start:
        return "start"
    if day == end:
        return "end"
    return "middle"

@register.simple_tag
def grid_position(start_time, end_time):
    """
    Calculates absolute position (top/height) in pixels.
    Matches the CSS grid-rows-[repeat(60,20px)].
    """
    # 1. Timezone Fix: Convert DB time (UTC) to User Time (e.g. CET)
    # If we don't do this, 09:00 might plot at 08:00 position
    start_local = timezone.localtime(start_time)
    end_local = timezone.localtime(end_time)
    
    # 2. Constants matching your Tailwind Grid
    CALENDAR_START_HOUR = 7
    ROW_HEIGHT_PX = 20  # Must match '20px' in your grid-rows class
    HEADER_OFFSET_PX = 20 # Offset for the first empty row
    
    # 3. Calculate Minutes from 07:00
    start_minutes = (start_local.hour - CALENDAR_START_HOUR) * 60 + start_local.minute
    duration_minutes = (end_local - start_local).total_seconds() / 60
    
    # 4. Convert to Pixels
    # (Minutes / 15) * 20px
    slots_from_top = start_minutes / 15
    duration_slots = duration_minutes / 15
    
    top_px = (slots_from_top * ROW_HEIGHT_PX) + HEADER_OFFSET_PX
    height_px = duration_slots * ROW_HEIGHT_PX
    
    # Safety: Ensure minimal height
    if height_px < 10: height_px = 20
    
    return f"top: {int(top_px)}px; height: {int(height_px)}px;"

@register.filter
def multiply(value, arg):
    return int(value) * int(arg)

@register.filter
def split_range(value):
    return range(int(value))