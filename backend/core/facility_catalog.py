"""Facility catalogue for the school form: grouped checkboxes (group names match models.FACILITY_GROUPS)."""
CATALOG = {
    'Infrastructure': ['Library', 'Auditorium', 'Cafeteria', 'Smart Classrooms', 'AC Classrooms', 'Wi-Fi Campus', 'Playground', 'Swimming Pool',
                       'Amphitheatre', 'Green Campus', 'Transport / Bus Service'],
    'Boarding': ['Hostel', 'AC Hostel', 'Hostel Mess / Dining Hall', 'Laundry Service', 'Pick and Drop (Railway / Airport)', 'Weekly Boarding'],
    'Lab': ['Science Lab', 'Computer Lab', 'Robotics Lab', 'Atal Tinkering Lab', 'Language Lab', 'Maths Lab'],
    'Sports and Fitness': ['Cricket', 'Football', 'Basketball', 'Badminton', 'Tennis', 'Swimming', 'Athletics Track', 'Gym', 'Yoga', 'Indoor Sports',
                           'Outdoor Sports', 'Horse Riding', 'Skating'],
    'Extra Curricular': ['Music', 'Dance', 'Art and Craft', 'Drama / Theatre', 'Debate and Public Speaking', 'Photography', 'Scouts and Guides', 'NCC'],
    'Safety and Security': ['CCTV Surveillance', 'Security Guards', 'Fire Safety', 'Sick Room', 'In-campus Medical Facility', 'GPS Tracked Buses',
                            'Female Attendants in Buses'],
    'Disabled Friendly': ['Ramps', 'Lifts', 'Accessible Washrooms', 'Special Educator'],
    'Class': ['Small Class Size', 'Smart Boards', 'Remedial Classes'],
    'Advanced Facilities': ['Career Counselling', 'Coding Classes', 'Olympiad Coaching', 'International Exchange'],
}


def choices():
    """Grouped choices for a MultipleChoiceField; the value is 'Group|Name'."""
    return [(g, [(f'{g}|{n}', n) for n in names]) for g, names in CATALOG.items()]


def all_keys() -> set:
    return {(g, n) for g, names in CATALOG.items() for n in names}
