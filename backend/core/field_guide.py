# """WHERE each admin input appears on the public school profile / listing. Shown as a coloured tag next to every field
# in the Add / Edit school form, and in the "Field guide" panel. Edit this one file to change the wording."""

# # field name -> (profile section, exact place)
# GUIDE = {
#     'vendor': ('Admin only (not on the website)', 'Private owner / vendor details. Never shown on the listing or profile pages'),
#     'name': ('Hero (top of profile) + listing card', 'Big school title, browser tab title, every card'),
#     'branch_name': ('Hero', 'Small line under the school title'),
#     'is_main_campus': ('Hero', 'Decides "Main campus" label'),
#     'type': ('Hero + Overview + Filters', 'Type chip (Day / Boarding / Play), listing filter, fee headline (boarding = per year)'),
#     'gender': ('Overview + Filters + FAQs', '"Co-ed / Boys / Girls" chip, FAQ "Is the school co-ed?"'),
#     'classes': ('Hero + Fee Structure + Admissions', 'Class range chip; builds the class rows when no class-fee table exists'),
#     'boards': ('Hero + Overview + FAQs + Filters', 'Board chips (CBSE, ICSE ...), FAQ "Which board?", Academic Resources link'),
#     'medium': ('Overview', 'Medium of instruction in the quick-facts box'),
#     'session': ('Overview + FAQs', 'Admission session shown in headings and FAQ answers'),
#     'academic_session': ('Overview', 'Academic session text in the quick-facts box'),
#     'categories': ('Listing', 'Category tags used by listing filters'),
#     'founded': ('Hero + Highlights', '"Since 1999" and "N years of teaching"'),
#     'hostel': ('Facilities + FAQs + Filters', 'Hostel tile, FAQ "Does it have a hostel?", hostel filter'),
#     'boarding_type': ('Facilities (Boarding)', 'Boarding type text (Full / Weekly)'),
#     'admissions_open': ('Admissions + Hero', '"Admissions open" badge and the Apply button state'),
#     'international': ('Highlights', '"International curriculum" highlight'),
#     'status': ('Visibility', 'Only "approved" schools are visible to visitors'),
#     'state': ('Hero + Address + Filters', 'Location line, city / state filters'),
#     'city': ('Hero + Address + Filters', 'Location line, city filter, "similar schools" matching'),
#     'area': ('Address', 'Locality in the address line and the URL slug'),
#     'address': ('Contact & Map', 'Full address text and the Google Map pin'),
#     'lat': ('Contact & Map', 'Exact map pin (with longitude)'),
#     'lng': ('Contact & Map', 'Exact map pin (with latitude)'),
#     'phone': ('Contact box + Call button', 'Phone number and the Call / WhatsApp buttons'),
#     'email': ('Contact box', 'Email address'),
#     'website': ('Contact box', '"Visit website" link'),
#     'facility_picks': ('Facilities, Activities & Safety', 'One tile per ticked item, grouped (Sports, Lab, Boarding ...)'),
#     'extra_facilities': ('Facilities, Activities & Safety', 'Extra tiles for items not in the list'),
#     'description': ('About / Overview', 'The "About the school" paragraph'),
#     'highlights': ('Highlights strip', 'One bullet per line in the top highlights'),
#     'awards': ('Overview', 'Awards & recognition list'),
#     'languages': ('Languages taught', 'Coloured language chips'),
#     'student_teacher_ratio': ('Overview + FAQs', 'Quick-facts box and FAQ "What is the student-teacher ratio?"'),
#     'campus_size': ('Overview', 'Campus size in the quick-facts box'),
#     'fee_min': ('Listing card + Fee headline', 'Lowest yearly fee. Filled automatically from the class-fee table'),
#     'fee_max': ('Listing card + Fee headline', 'Highest yearly fee. Filled automatically from the class-fee table'),
#     'application_fee': ('Admissions', '"Application fee" box'),
#     'logo_file': ('Hero + listing card', 'Round school logo'),
#     'cover_file': ('Hero + listing card', 'Big cover picture'),
#     'gallery_files': ('Photos section', 'Photo gallery grid'),
#     'videos': ('Photos & Videos', 'Video cards (also see the Videos table below)'),
#     'alumni': ('Alumni & Top Achievers', 'One card per row: name, batch, rank, "went on to"'),
#     'results': ('School Results', 'Board result table (also see the Results table below)'),
#     'rating_parameters': ('Reviews', 'Rating bars (Academics, Sports ...)'),
#     'faqs': ('FAQs', 'Your own questions and answers; shown above the automatic FAQs'),
#     'documents_required': ('Admissions > Documents', 'Required documents list (default list is used when empty)'),
#     'documents_optional': ('Admissions > Documents', 'Optional documents list'),
#     'admission_steps': ('Admissions > How to apply', 'Numbered steps (default steps are used when empty)'),
#     'partner': ('Home page', 'Shows the school in "Featured"'),
#     'pin_recommended': ('Home page', 'Pins the school first in "Recommended"'),
#     'verified': ('Hero', '"Verified" badge'),
#     'rating': ('Hero + Reviews', 'Star rating (normally calculated from reviews)'),
#     'reviews': ('Hero + Reviews', 'Review count'),
#     'parent_rating': ('Reviews', 'Parent rating figure'),
#     'views': ('Hero', 'Profile views counter'),
#     'slug': ('Web address', '/schools/<slug>. Leave empty'),
#     'id': ('Internal', 'Leave empty'),
# }

# # inline tables (the formset prefix) -> where they show
# INLINE_GUIDE = {
#     'class_fees': ('Admissions table + Fee Structure table + Age criteria table', 'class, session, apply-by date, open/closed, yearly fee, monthly fee, minimum age'),
#     'result_rows': ('School Results', 'year / board / class / pass % / distinction % / top score'),
#     'video_rows': ('Photos & Videos > Videos', 'one video card per row'),
#     'resources': ('Academic Resources card', 'one link per row (syllabus, prospectus ...)'),
#     'facility_set': ('Facilities, Activities & Safety', 'one tile per row'),
#     'photo_set': ('Photos', 'uploaded pictures'),
#     'review_set': ('Reviews', 'parent reviews'),
# }

# # the child tables for which the "Preview profile" button builds a mock
# PREVIEW_TABS = ['Hero', 'Admissions', 'Fee Structure', 'Facilities', 'Results', 'Videos', 'Alumni', 'FAQs', 'Contact']












"""WHERE each admin input appears on the public school profile / listing. Shown as a coloured tag next to every field
in the Add / Edit school form, and in the "Field guide" panel. Edit this one file to change the wording."""

# field name -> (profile section, exact place)
GUIDE = {
    'name': ('Hero (top of profile) + listing card', 'Big school title, browser tab title, every card'),
    'branch_name': ('Hero', 'Small line under the school title'),
    'is_main_campus': ('Hero', 'Decides "Main campus" label'),
    'type': ('Hero + Overview + Filters', 'Type chip (Day / Boarding / Play), listing filter, fee headline (boarding = per year)'),
    'gender': ('Overview + Filters + FAQs', '"Co-ed / Boys / Girls" chip, FAQ "Is the school co-ed?"'),
    'classes': ('Hero + Fee Structure + Admissions', 'Class range chip; builds the class rows when no class-fee table exists'),
    'boards': ('Hero + Overview + FAQs + Filters', 'Board chips (CBSE, ICSE ...), FAQ "Which board?", Academic Resources link'),
    'medium': ('Overview', 'Medium of instruction in the quick-facts box'),
    'session': ('Overview + FAQs', 'Admission session shown in headings and FAQ answers'),
    'academic_session': ('Overview', 'Academic session text in the quick-facts box'),
    'categories': ('Listing', 'Category tags used by listing filters'),
    'founded': ('Hero + Highlights', '"Since 1999" and "N years of teaching"'),
    'hostel': ('Facilities + FAQs + Filters', 'Hostel tile, FAQ "Does it have a hostel?", hostel filter'),
    'boarding_type': ('Facilities (Boarding)', 'Boarding type text (Full / Weekly)'),
    'admissions_open': ('Admissions + Hero', '"Admissions open" badge and the Apply button state'),
    'international': ('Highlights', '"International curriculum" highlight'),
    'status': ('Visibility', 'Only "approved" schools are visible to visitors'),
    'state': ('Hero + Address + Filters', 'Location line, city / state filters'),
    'city': ('Hero + Address + Filters', 'Location line, city filter, "similar schools" matching'),
    'area': ('Address', 'Locality in the address line and the URL slug'),
    'address': ('Contact & Map', 'Full address text and the Google Map pin'),
    'lat': ('Contact & Map', 'Exact map pin (with longitude)'),
    'lng': ('Contact & Map', 'Exact map pin (with latitude)'),
    'phone': ('Contact box + Call button', 'Phone number and the Call / WhatsApp buttons'),
    'email': ('Contact box', 'Email address'),
    'website': ('Contact box', '"Visit website" link'),
    'facility_picks': ('Facilities, Activities & Safety', 'One tile per ticked item, grouped (Sports, Lab, Boarding ...)'),
    'extra_facilities': ('Facilities, Activities & Safety', 'Extra tiles for items not in the list'),
    'description': ('About / Overview', 'The "About the school" paragraph'),
    'highlights': ('Highlights strip', 'One bullet per line in the top highlights'),
    'awards': ('Overview', 'Awards & recognition list'),
    'languages': ('Languages taught', 'Coloured language chips'),
    'student_teacher_ratio': ('Overview + FAQs', 'Quick-facts box and FAQ "What is the student-teacher ratio?"'),
    'campus_size': ('Overview', 'Campus size in the quick-facts box'),
    'fee_min': ('Listing card + Fee headline', 'Lowest yearly fee. Filled automatically from the class-fee table'),
    'fee_max': ('Listing card + Fee headline', 'Highest yearly fee. Filled automatically from the class-fee table'),
    'application_fee': ('Admissions', '"Application fee" box'),
    'logo_file': ('Hero + listing card', 'Round school logo'),
    'cover_file': ('Hero + listing card', 'Big cover picture'),
    'gallery_files': ('Photos section', 'Photo gallery grid'),
    'videos': ('Photos & Videos', 'Video cards (also see the Videos table below)'),
    'alumni': ('Alumni & Top Achievers', 'One card per row: name, batch, rank, "went on to"'),
    'results': ('School Results', 'Board result table (also see the Results table below)'),
    'rating_parameters': ('Reviews', 'Rating bars (Academics, Sports ...)'),
    'faqs': ('FAQs', 'Your own questions and answers; shown above the automatic FAQs'),
    'documents_required': ('Admissions > Documents', 'Required documents list (default list is used when empty)'),
    'documents_optional': ('Admissions > Documents', 'Optional documents list'),
    'admission_steps': ('Admissions > How to apply', 'Numbered steps (default steps are used when empty)'),
    'partner': ('Home page', 'Shows the school in "Featured"'),
    'pin_recommended': ('Home page', 'Pins the school first in "Recommended"'),
    'verified': ('Hero', '"Verified" badge'),
    'rating': ('Hero + Reviews', 'Star rating (normally calculated from reviews)'),
    'reviews': ('Hero + Reviews', 'Review count'),
    'parent_rating': ('Reviews', 'Parent rating figure'),
    'views': ('Hero', 'Profile views counter'),
    'slug': ('Web address', '/schools/<slug>. Leave empty'),
    'id': ('Internal', 'Leave empty'),
}

# inline tables (the formset prefix) -> where they show
INLINE_GUIDE = {
    'class_fees': ('Admissions table + Fee Structure table + Age criteria table', 'class, session, apply-by date, open/closed, yearly fee, monthly fee, minimum age'),
    'result_rows': ('School Results', 'year / board / class / pass % / distinction % / top score'),
    'video_rows': ('Photos & Videos > Videos', 'one video card per row'),
    'resources': ('Academic Resources card', 'one link per row (syllabus, prospectus ...)'),
    'facility_set': ('Facilities, Activities & Safety', 'one tile per row'),
    'photo_set': ('Photos', 'uploaded pictures'),
    'review_set': ('Reviews', 'parent reviews'),
}

# the child tables for which the "Preview profile" button builds a mock
PREVIEW_TABS = ['Hero', 'Admissions', 'Fee Structure', 'Facilities', 'Results', 'Videos', 'Alumni', 'FAQs', 'Contact']