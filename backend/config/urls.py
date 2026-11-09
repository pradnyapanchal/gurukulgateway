# # # """API routing. Paths and verbs are identical to the Express routers so the Next.js frontend needs no change."""
# # # from django.contrib import admin
# # # from django.urls import path, re_path

# # # from core import views, views_admission as adm, views_admission_v2 as adm2, views_panel as p

# # # handler404 = 'core.views.not_found'
# # # handler500 = 'core.views.server_error'

# # # OPT = r'/?$'  # Express accepts an optional trailing slash

# # # urlpatterns = [
# # #     path('admin/', admin.site.urls),  # Django admin panel

# # #     re_path(r'^api/health' + OPT, views.health),

# # #     # --- auth ---
# # #     re_path(r'^api/auth/register' + OPT, views.auth_register),
# # #     re_path(r'^api/auth/email/send-me' + OPT, adm.email_send_me),
# # #     re_path(r'^api/auth/email/verify-me' + OPT, adm.email_verify_me),
# # #     re_path(r'^api/auth/email/send' + OPT, p.email_send),      # parent sign-up: code to a new email
# # #     re_path(r'^api/auth/email/verify' + OPT, p.email_verify),
# # #     re_path(r'^api/admissions/track/(?P<slug>[^/]+)' + OPT, adm2.admission_track),
# # #     re_path(r'^api/admissions/(?P<id>[^/]+)/files/(?P<fid>[^/]+)' + OPT, adm2.admission_file),
# # #     re_path(r'^api/admissions/(?P<id>[^/]+)/files' + OPT, adm2.admission_files),
# # #     re_path(r'^api/admissions/(?P<id>[^/]+)/pay' + OPT, adm2.admission_pay),
# # #     re_path(r'^api/media/(?P<id>[^/]+)' + OPT, adm2.media),
# # #     re_path(r'^api/admin/admissions' + OPT, adm2.admin_admissions),
# # #     re_path(r'^api/admissions/(?P<id>[^/]+)' + OPT, adm.admission_mine_one),
# # #     re_path(r'^api/admissions' + OPT, adm.admissions),
# # #     re_path(r'^api/owner/admissions/(?P<id>[^/]+)' + OPT, adm.owner_admission),
# # #     re_path(r'^api/owner/admissions' + OPT, adm.owner_admissions),
# # #     re_path(r'^api/auth/login' + OPT, views.auth_login),
# # #     re_path(r'^api/auth/refresh' + OPT, views.auth_refresh),
# # #     re_path(r'^api/auth/me' + OPT, views.auth_me),
# # #     re_path(r'^api/auth/logout' + OPT, views.auth_logout),

# # #     re_path(r'^api/auth/logout-all' + OPT, p.logout_all),

# # #     # --- owner sign-up (public) ---
# # #     re_path(r'^api/owner-signup/captcha' + OPT, p.captcha),
# # #     re_path(r'^api/owner-signup/check-email' + OPT, p.check_email),
# # #     re_path(r'^api/owner-signup/email/send' + OPT, p.email_send),
# # #     re_path(r'^api/owner-signup/email/verify' + OPT, p.email_verify),
# # #     re_path(r'^api/school-registrations/mine' + OPT, p.my_registrations),
# # #     re_path(r'^api/school-registrations' + OPT, p.school_registration_create),

# # #     # --- notifications ---
# # #     re_path(r'^api/notifications/read-all' + OPT, p.notifications_read_all),
# # #     re_path(r'^api/notifications/(?P<id>[^/]+)/read' + OPT, p.notification_read),
# # #     re_path(r'^api/notifications' + OPT, p.notifications),

# # #     # --- public helpers for the wizard / profile ---
# # #     re_path(r'^api/facility-catalog' + OPT, p.facility_catalog),
# # #     re_path(r'^api/schools/(?P<key>[^/]+)/enquiries' + OPT, p.school_enquiry_create),

# # #     # --- owner panel ---
# # #     re_path(r'^api/owner/dashboard' + OPT, p.owner_dashboard),
# # #     re_path(r'^api/owner/school' + OPT, p.owner_school),
# # #     re_path(r'^api/owner/institution' + OPT, p.owner_institution),
# # #     re_path(r'^api/owner/website/check' + OPT, p.owner_check_website),
# # #     re_path(r'^api/owner/enquiries/(?P<id>[^/]+)' + OPT, p.owner_enquiry),
# # #     re_path(r'^api/owner/enquiries' + OPT, p.owner_enquiries),
# # #     re_path(r'^api/owner/photos/(?P<photo_id>[^/]+)' + OPT, p.owner_photo),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/branch' + OPT, p.owner_branch),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/request' + OPT, p.owner_verify_request),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/confirm' + OPT, p.owner_verify_confirm),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/submit' + OPT, p.owner_submit),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/missing' + OPT, p.owner_missing),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/facilities' + OPT, p.owner_facilities),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/sections' + OPT, p.owner_sections),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/history' + OPT, p.owner_history),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/photos' + OPT, p.owner_school_photos),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)' + OPT, p.owner_school_detail),
# # #     re_path(r'^api/owner/schools' + OPT, p.owner_schools),

# # #     # --- admin API (used by the Next.js admin screens) ---
# # #     re_path(r'^api/admin/stats' + OPT, p.admin_stats),
# # #     re_path(r'^api/admin/users/(?P<id>[^/]+)/revoke-sessions' + OPT, p.admin_user_revoke),
# # #     re_path(r'^api/admin/users/(?P<id>[^/]+)' + OPT, p.admin_user),
# # #     re_path(r'^api/admin/users' + OPT, p.admin_users),
# # #     re_path(r'^api/admin/submissions' + OPT, p.admin_submissions),
# # #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/status' + OPT, p.admin_school_status),
# # #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/review' + OPT, p.admin_school_review),
# # #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/placement' + OPT, p.admin_school_placement),
# # #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/photos' + OPT, p.admin_school_photos),
# # #     re_path(r'^api/admin/schools/(?P<id>[^/]+)' + OPT, p.admin_school),
# # #     re_path(r'^api/admin/schools' + OPT, p.admin_schools),
# # #     re_path(r'^api/admin/photos/(?P<id>[^/]+)/review' + OPT, p.admin_photo_review),
# # #     re_path(r'^api/admin/photos/(?P<id>[^/]+)' + OPT, p.admin_photo),
# # #     re_path(r'^api/admin/photos' + OPT, p.admin_photos),
# # #     re_path(r'^api/admin/owners/(?P<id>[^/]+)' + OPT, p.admin_owner),
# # #     re_path(r'^api/admin/owners' + OPT, p.admin_owners),
# # #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/approve' + OPT, p.admin_registration_approve),
# # #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/reject' + OPT, p.admin_registration_reject),
# # #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/suspend' + OPT, p.admin_registration_suspend),
# # #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/request-info' + OPT, p.admin_registration_request_info),
# # #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/pending' + OPT, p.admin_registration_pending),
# # #     re_path(r'^api/admin/registrations' + OPT, p.admin_registrations),
# # #     re_path(r'^api/admin/audit-logs' + OPT, p.admin_audit_logs),
# # #     re_path(r'^api/admin/enquiries' + OPT, p.admin_enquiries),

# # #     # --- /api/schools/:idOrSlug/{profile,reviews,facilities,photos} must come before /api/schools/:idOrSlug ---
# # #     re_path(r'^api/schools/(?P<key>[^/]+)/profile' + OPT, views.school_profile),
# # #     re_path(r'^api/schools/(?P<key>[^/]+)/reviews' + OPT, views.school_reviews),
# # #     re_path(r'^api/schools/(?P<key>[^/]+)/facilities' + OPT, views.school_facilities),
# # #     re_path(r'^api/schools/(?P<key>[^/]+)/photos' + OPT, views.school_photos),
# # #     re_path(r'^api/schools' + OPT, views.schools_list),
# # #     re_path(r'^api/schools/(?P<key>[^/]+)' + OPT, views.school_detail),

# # #     # --- flat collections ---
# # #     re_path(r'^api/reviews' + OPT, views.reviews_list),
# # #     re_path(r'^api/reviews/(?P<pk>[^/]+)' + OPT, views.review_detail),
# # #     re_path(r'^api/facilities' + OPT, views.facilities_list),
# # #     re_path(r'^api/facilities/(?P<pk>[^/]+)' + OPT, views.facility_detail),
# # #     re_path(r'^api/photos' + OPT, views.photos_list),
# # #     re_path(r'^api/photos/(?P<pk>[^/]+)' + OPT, views.photo_detail),
# # # ]
















# # """API routing. Paths and verbs are identical to the Express routers so the Next.js frontend needs no change."""
# # from django.contrib import admin
# # from django.urls import path, re_path

# # # from core import views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p , views_seo 

# # from core import scope as vscope, views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p, views_seo, views_admin_seo as vseo



# # handler404 = 'core.views.not_found'
# # handler500 = 'core.views.server_error'

# # OPT = r'/?$'  # Express accepts an optional trailing slash

# # urlpatterns = [
# #     path('admin/', admin.site.urls),  # Django admin panel

# #     re_path(r'^api/health' + OPT, views.health),

# #     # --- auth ---
# #     re_path(r'^api/auth/register' + OPT, views.auth_register),
# #     re_path(r'^api/auth/email/send-me' + OPT, adm.email_send_me),
# #     re_path(r'^api/auth/email/verify-me' + OPT, adm.email_verify_me),
# #     re_path(r'^api/auth/email/send' + OPT, p.email_send),      # parent sign-up: code to a new email
# #     re_path(r'^api/auth/email/verify' + OPT, p.email_verify),
# #     re_path(r'^api/admissions/track/(?P<slug>[^/]+)' + OPT, adm2.admission_track),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)/files/(?P<fid>[^/]+)' + OPT, adm2.admission_file),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)/files' + OPT, adm2.admission_files),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)/pay' + OPT, adm2.admission_pay),
# #     re_path(r'^api/media/(?P<id>[^/]+)' + OPT, adm2.media),
# #     re_path(r'^api/admin/admissions' + OPT, adm2.admin_admissions),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)' + OPT, adm.admission_mine_one),
# #     re_path(r'^api/admissions' + OPT, adm.admissions),
# #     re_path(r'^api/owner/admissions/(?P<id>[^/]+)' + OPT, adm.owner_admission),
# #     re_path(r'^api/owner/admissions' + OPT, adm.owner_admissions),
# #     re_path(r'^api/auth/login' + OPT, views.auth_login),
# #     re_path(r'^api/auth/refresh' + OPT, views.auth_refresh),
# #     re_path(r'^api/auth/me' + OPT, views.auth_me),
# #     re_path(r'^api/auth/logout' + OPT, views.auth_logout),

# #     re_path(r'^api/auth/logout-all' + OPT, p.logout_all),

# #     # --- owner sign-up (public) ---
# #     re_path(r'^api/owner-signup/captcha' + OPT, p.captcha),
# #     re_path(r'^api/owner-signup/check-email' + OPT, p.check_email),
# #     re_path(r'^api/owner-signup/email/send' + OPT, p.email_send),
# #     re_path(r'^api/owner-signup/email/verify' + OPT, p.email_verify),
# #     re_path(r'^api/school-registrations/mine' + OPT, p.my_registrations),
# #     re_path(r'^api/school-registrations' + OPT, p.school_registration_create),

# #     # --- notifications ---
# #     re_path(r'^api/notifications/read-all' + OPT, p.notifications_read_all),
# #     re_path(r'^api/notifications/(?P<id>[^/]+)/read' + OPT, p.notification_read),
# #     re_path(r'^api/notifications' + OPT, p.notifications),

# #     # --- public helpers for the wizard / profile ---
# #     re_path(r'^api/facility-catalog' + OPT, p.facility_catalog),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/enquiries' + OPT, p.school_enquiry_create),

# #     # --- owner panel ---
# #     re_path(r'^api/owner/dashboard' + OPT, p.owner_dashboard),
# #     re_path(r'^api/owner/school' + OPT, p.owner_school),
# #     re_path(r'^api/owner/institution' + OPT, p.owner_institution),
# #     re_path(r'^api/owner/website/check' + OPT, p.owner_check_website),
# #     re_path(r'^api/owner/enquiries/(?P<id>[^/]+)' + OPT, p.owner_enquiry),
# #     re_path(r'^api/owner/enquiries' + OPT, p.owner_enquiries),
# #     re_path(r'^api/owner/photos/(?P<photo_id>[^/]+)' + OPT, p.owner_photo),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/branch' + OPT, p.owner_branch),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/request' + OPT, p.owner_verify_request),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/confirm' + OPT, p.owner_verify_confirm),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/submit' + OPT, p.owner_submit),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/missing' + OPT, p.owner_missing),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/facilities' + OPT, p.owner_facilities),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/sections' + OPT, p.owner_sections),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/history' + OPT, p.owner_history),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/photos' + OPT, p.owner_school_photos),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)' + OPT, p.owner_school_detail),
# #     re_path(r'^api/owner/schools' + OPT, p.owner_schools),

# #     # --- admin API (used by the Next.js admin screens) ---
# #     re_path(r'^api/admin/stats' + OPT, p.admin_stats),
# #     re_path(r'^api/admin/users/(?P<id>[^/]+)/revoke-sessions' + OPT, p.admin_user_revoke),
# #     re_path(r'^api/admin/users/(?P<id>[^/]+)' + OPT, p.admin_user),
# #     re_path(r'^api/admin/users' + OPT, p.admin_users),
# #     re_path(r'^api/admin/submissions' + OPT, p.admin_submissions),
    
# #     re_path(r'^api/admin/seo/meta' + OPT, vseo.seo_meta),
# #     re_path(r'^api/admin/seo/schools/(?P<id>[^/]+)/reset' + OPT, vseo.seo_school_reset),
# #     re_path(r'^api/admin/seo/schools/(?P<id>[^/]+)' + OPT, vseo.seo_school),
# #     re_path(r'^api/admin/seo/schools' + OPT, vseo.seo_schools),
# #     re_path(r'^api/admin/seo/default-template' + OPT, vseo.seo_default_template),
# #     re_path(r'^api/admin/seo/preview' + OPT, vseo.seo_preview),
# #     re_path(r'^api/admin/seo/bulk' + OPT, vseo.seo_bulk),

    
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/editor' + OPT, ved.admin_school_editor),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/status' + OPT, p.admin_school_status),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/review' + OPT, p.admin_school_review),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/placement' + OPT, p.admin_school_placement),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/photos' + OPT, p.admin_school_photos),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)' + OPT, p.admin_school),
# #     re_path(r'^api/admin/schools' + OPT, p.admin_schools),
# #     re_path(r'^api/admin/photos/(?P<id>[^/]+)/review' + OPT, p.admin_photo_review),
# #     re_path(r'^api/admin/photos/(?P<id>[^/]+)' + OPT, p.admin_photo),
# #     re_path(r'^api/admin/photos' + OPT, p.admin_photos),
# #     re_path(r'^api/admin/owners/(?P<id>[^/]+)' + OPT, p.admin_owner),
# #     re_path(r'^api/admin/owners' + OPT, p.admin_owners),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/approve' + OPT, p.admin_registration_approve),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/reject' + OPT, p.admin_registration_reject),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/suspend' + OPT, p.admin_registration_suspend),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/request-info' + OPT, p.admin_registration_request_info),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/pending' + OPT, p.admin_registration_pending),
# #     re_path(r'^api/admin/registrations' + OPT, p.admin_registrations),
# #     re_path(r'^api/admin/audit-logs' + OPT, p.admin_audit_logs),
# #     re_path(r'^api/admin/enquiries' + OPT, p.admin_enquiries),


# #     # --- /api/schools/:idOrSlug/{profile,reviews,facilities,photos} must come before /api/schools/:idOrSlug ---
# #     re_path(r'^api/schools/scope' + OPT, vscope.scope_view),   # MUST stay above api/schools/<key>
# #     re_path(r'^api/schools/(?P<key>[^/]+)/profile' + OPT, views.school_profile),
# #     re_path(r'^api/seo/sitemap' + OPT, views_seo.seo_sitemap),
# #     re_path(r'^api/seo/scopes' + OPT, vscope.seo_scopes_view),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/seo' + OPT, views_seo.school_seo),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/reviews' + OPT, views.school_reviews),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/facilities' + OPT, views.school_facilities),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/photos' + OPT, views.school_photos),
# #     re_path(r'^api/home-sections' + OPT, views.home_sections),
# #     re_path(r'^api/schools' + OPT, views.schools_list),
# #     re_path(r'^api/schools/(?P<key>[^/]+)' + OPT, views.school_detail),

# #     # --- flat collections ---
# #     re_path(r'^api/reviews' + OPT, views.reviews_list),
# #     re_path(r'^api/reviews/(?P<pk>[^/]+)' + OPT, views.review_detail),
# #     re_path(r'^api/facilities' + OPT, views.facilities_list),
# #     re_path(r'^api/facilities/(?P<pk>[^/]+)' + OPT, views.facility_detail),
# #     re_path(r'^api/photos' + OPT, views.photos_list),
# #     re_path(r'^api/photos/(?P<pk>[^/]+)' + OPT, views.photo_detail),

    
# # ]





















# # # """API routing. Paths and verbs are identical to the Express routers so the Next.js frontend needs no change."""
# # # from django.contrib import admin
# # # from django.urls import path, re_path

# # # from core import views, views_admission as adm, views_admission_v2 as adm2, views_panel as p

# # # handler404 = 'core.views.not_found'
# # # handler500 = 'core.views.server_error'

# # # OPT = r'/?$'  # Express accepts an optional trailing slash

# # # urlpatterns = [
# # #     path('admin/', admin.site.urls),  # Django admin panel

# # #     re_path(r'^api/health' + OPT, views.health),

# # #     # --- auth ---
# # #     re_path(r'^api/auth/register' + OPT, views.auth_register),
# # #     re_path(r'^api/auth/email/send-me' + OPT, adm.email_send_me),
# # #     re_path(r'^api/auth/email/verify-me' + OPT, adm.email_verify_me),
# # #     re_path(r'^api/auth/email/send' + OPT, p.email_send),      # parent sign-up: code to a new email
# # #     re_path(r'^api/auth/email/verify' + OPT, p.email_verify),
# # #     re_path(r'^api/admissions/track/(?P<slug>[^/]+)' + OPT, adm2.admission_track),
# # #     re_path(r'^api/admissions/(?P<id>[^/]+)/files/(?P<fid>[^/]+)' + OPT, adm2.admission_file),
# # #     re_path(r'^api/admissions/(?P<id>[^/]+)/files' + OPT, adm2.admission_files),
# # #     re_path(r'^api/admissions/(?P<id>[^/]+)/pay' + OPT, adm2.admission_pay),
# # #     re_path(r'^api/media/(?P<id>[^/]+)' + OPT, adm2.media),
# # #     re_path(r'^api/admin/admissions' + OPT, adm2.admin_admissions),
# # #     re_path(r'^api/admissions/(?P<id>[^/]+)' + OPT, adm.admission_mine_one),
# # #     re_path(r'^api/admissions' + OPT, adm.admissions),
# # #     re_path(r'^api/owner/admissions/(?P<id>[^/]+)' + OPT, adm.owner_admission),
# # #     re_path(r'^api/owner/admissions' + OPT, adm.owner_admissions),
# # #     re_path(r'^api/auth/login' + OPT, views.auth_login),
# # #     re_path(r'^api/auth/refresh' + OPT, views.auth_refresh),
# # #     re_path(r'^api/auth/me' + OPT, views.auth_me),
# # #     re_path(r'^api/auth/logout' + OPT, views.auth_logout),

# # #     re_path(r'^api/auth/logout-all' + OPT, p.logout_all),

# # #     # --- owner sign-up (public) ---
# # #     re_path(r'^api/owner-signup/captcha' + OPT, p.captcha),
# # #     re_path(r'^api/owner-signup/check-email' + OPT, p.check_email),
# # #     re_path(r'^api/owner-signup/email/send' + OPT, p.email_send),
# # #     re_path(r'^api/owner-signup/email/verify' + OPT, p.email_verify),
# # #     re_path(r'^api/school-registrations/mine' + OPT, p.my_registrations),
# # #     re_path(r'^api/school-registrations' + OPT, p.school_registration_create),

# # #     # --- notifications ---
# # #     re_path(r'^api/notifications/read-all' + OPT, p.notifications_read_all),
# # #     re_path(r'^api/notifications/(?P<id>[^/]+)/read' + OPT, p.notification_read),
# # #     re_path(r'^api/notifications' + OPT, p.notifications),

# # #     # --- public helpers for the wizard / profile ---
# # #     re_path(r'^api/facility-catalog' + OPT, p.facility_catalog),
# # #     re_path(r'^api/schools/(?P<key>[^/]+)/enquiries' + OPT, p.school_enquiry_create),

# # #     # --- owner panel ---
# # #     re_path(r'^api/owner/dashboard' + OPT, p.owner_dashboard),
# # #     re_path(r'^api/owner/school' + OPT, p.owner_school),
# # #     re_path(r'^api/owner/institution' + OPT, p.owner_institution),
# # #     re_path(r'^api/owner/website/check' + OPT, p.owner_check_website),
# # #     re_path(r'^api/owner/enquiries/(?P<id>[^/]+)' + OPT, p.owner_enquiry),
# # #     re_path(r'^api/owner/enquiries' + OPT, p.owner_enquiries),
# # #     re_path(r'^api/owner/photos/(?P<photo_id>[^/]+)' + OPT, p.owner_photo),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/branch' + OPT, p.owner_branch),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/request' + OPT, p.owner_verify_request),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/confirm' + OPT, p.owner_verify_confirm),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/submit' + OPT, p.owner_submit),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/missing' + OPT, p.owner_missing),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/facilities' + OPT, p.owner_facilities),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/sections' + OPT, p.owner_sections),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/history' + OPT, p.owner_history),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/photos' + OPT, p.owner_school_photos),
# # #     re_path(r'^api/owner/schools/(?P<id>[^/]+)' + OPT, p.owner_school_detail),
# # #     re_path(r'^api/owner/schools' + OPT, p.owner_schools),

# # #     # --- admin API (used by the Next.js admin screens) ---
# # #     re_path(r'^api/admin/stats' + OPT, p.admin_stats),
# # #     re_path(r'^api/admin/users/(?P<id>[^/]+)/revoke-sessions' + OPT, p.admin_user_revoke),
# # #     re_path(r'^api/admin/users/(?P<id>[^/]+)' + OPT, p.admin_user),
# # #     re_path(r'^api/admin/users' + OPT, p.admin_users),
# # #     re_path(r'^api/admin/submissions' + OPT, p.admin_submissions),
# # #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/status' + OPT, p.admin_school_status),
# # #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/review' + OPT, p.admin_school_review),
# # #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/placement' + OPT, p.admin_school_placement),
# # #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/photos' + OPT, p.admin_school_photos),
# # #     re_path(r'^api/admin/schools/(?P<id>[^/]+)' + OPT, p.admin_school),
# # #     re_path(r'^api/admin/schools' + OPT, p.admin_schools),
# # #     re_path(r'^api/admin/photos/(?P<id>[^/]+)/review' + OPT, p.admin_photo_review),
# # #     re_path(r'^api/admin/photos/(?P<id>[^/]+)' + OPT, p.admin_photo),
# # #     re_path(r'^api/admin/photos' + OPT, p.admin_photos),
# # #     re_path(r'^api/admin/owners/(?P<id>[^/]+)' + OPT, p.admin_owner),
# # #     re_path(r'^api/admin/owners' + OPT, p.admin_owners),
# # #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/approve' + OPT, p.admin_registration_approve),
# # #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/reject' + OPT, p.admin_registration_reject),
# # #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/suspend' + OPT, p.admin_registration_suspend),
# # #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/request-info' + OPT, p.admin_registration_request_info),
# # #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/pending' + OPT, p.admin_registration_pending),
# # #     re_path(r'^api/admin/registrations' + OPT, p.admin_registrations),
# # #     re_path(r'^api/admin/audit-logs' + OPT, p.admin_audit_logs),
# # #     re_path(r'^api/admin/enquiries' + OPT, p.admin_enquiries),

# # #     # --- /api/schools/:idOrSlug/{profile,reviews,facilities,photos} must come before /api/schools/:idOrSlug ---
# # #     re_path(r'^api/schools/(?P<key>[^/]+)/profile' + OPT, views.school_profile),
# # #     re_path(r'^api/schools/(?P<key>[^/]+)/reviews' + OPT, views.school_reviews),
# # #     re_path(r'^api/schools/(?P<key>[^/]+)/facilities' + OPT, views.school_facilities),
# # #     re_path(r'^api/schools/(?P<key>[^/]+)/photos' + OPT, views.school_photos),
# # #     re_path(r'^api/schools' + OPT, views.schools_list),
# # #     re_path(r'^api/schools/(?P<key>[^/]+)' + OPT, views.school_detail),

# # #     # --- flat collections ---
# # #     re_path(r'^api/reviews' + OPT, views.reviews_list),
# # #     re_path(r'^api/reviews/(?P<pk>[^/]+)' + OPT, views.review_detail),
# # #     re_path(r'^api/facilities' + OPT, views.facilities_list),
# # #     re_path(r'^api/facilities/(?P<pk>[^/]+)' + OPT, views.facility_detail),
# # #     re_path(r'^api/photos' + OPT, views.photos_list),
# # #     re_path(r'^api/photos/(?P<pk>[^/]+)' + OPT, views.photo_detail),
# # # ]
















# # """API routing. Paths and verbs are identical to the Express routers so the Next.js frontend needs no change."""
# # from django.contrib import admin
# # from django.urls import path, re_path

# # # from core import views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p , views_seo 

# # from core import scope as vscope, views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p, views_seo, views_admin_seo as vseo



# # handler404 = 'core.views.not_found'
# # handler500 = 'core.views.server_error'

# # OPT = r'/?$'  # Express accepts an optional trailing slash

# # urlpatterns = [
# #     path('admin/', admin.site.urls),  # Django admin panel

# #     re_path(r'^api/health' + OPT, views.health),

# #     # --- auth ---
# #     re_path(r'^api/auth/register' + OPT, views.auth_register),
# #     re_path(r'^api/auth/email/send-me' + OPT, adm.email_send_me),
# #     re_path(r'^api/auth/email/verify-me' + OPT, adm.email_verify_me),
# #     re_path(r'^api/auth/email/send' + OPT, p.email_send),      # parent sign-up: code to a new email
# #     re_path(r'^api/auth/email/verify' + OPT, p.email_verify),
# #     re_path(r'^api/admissions/track/(?P<slug>[^/]+)' + OPT, adm2.admission_track),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)/files/(?P<fid>[^/]+)' + OPT, adm2.admission_file),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)/files' + OPT, adm2.admission_files),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)/pay' + OPT, adm2.admission_pay),
# #     re_path(r'^api/media/(?P<id>[^/]+)' + OPT, adm2.media),
# #     re_path(r'^api/admin/admissions' + OPT, adm2.admin_admissions),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)' + OPT, adm.admission_mine_one),
# #     re_path(r'^api/admissions' + OPT, adm.admissions),
# #     re_path(r'^api/owner/admissions/(?P<id>[^/]+)' + OPT, adm.owner_admission),
# #     re_path(r'^api/owner/admissions' + OPT, adm.owner_admissions),
# #     re_path(r'^api/auth/login' + OPT, views.auth_login),
# #     re_path(r'^api/auth/refresh' + OPT, views.auth_refresh),
# #     re_path(r'^api/auth/me' + OPT, views.auth_me),
# #     re_path(r'^api/auth/logout' + OPT, views.auth_logout),

# #     re_path(r'^api/auth/logout-all' + OPT, p.logout_all),

# #     # --- owner sign-up (public) ---
# #     re_path(r'^api/owner-signup/captcha' + OPT, p.captcha),
# #     re_path(r'^api/owner-signup/check-email' + OPT, p.check_email),
# #     re_path(r'^api/owner-signup/email/send' + OPT, p.email_send),
# #     re_path(r'^api/owner-signup/email/verify' + OPT, p.email_verify),
# #     re_path(r'^api/school-registrations/mine' + OPT, p.my_registrations),
# #     re_path(r'^api/school-registrations' + OPT, p.school_registration_create),

# #     # --- notifications ---
# #     re_path(r'^api/notifications/read-all' + OPT, p.notifications_read_all),
# #     re_path(r'^api/notifications/(?P<id>[^/]+)/read' + OPT, p.notification_read),
# #     re_path(r'^api/notifications' + OPT, p.notifications),

# #     # --- public helpers for the wizard / profile ---
# #     re_path(r'^api/facility-catalog' + OPT, p.facility_catalog),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/enquiries' + OPT, p.school_enquiry_create),

# #     # --- owner panel ---
# #     re_path(r'^api/owner/dashboard' + OPT, p.owner_dashboard),
# #     re_path(r'^api/owner/school' + OPT, p.owner_school),
# #     re_path(r'^api/owner/institution' + OPT, p.owner_institution),
# #     re_path(r'^api/owner/website/check' + OPT, p.owner_check_website),
# #     re_path(r'^api/owner/enquiries/(?P<id>[^/]+)' + OPT, p.owner_enquiry),
# #     re_path(r'^api/owner/enquiries' + OPT, p.owner_enquiries),
# #     re_path(r'^api/owner/photos/(?P<photo_id>[^/]+)' + OPT, p.owner_photo),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/branch' + OPT, p.owner_branch),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/request' + OPT, p.owner_verify_request),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/confirm' + OPT, p.owner_verify_confirm),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/submit' + OPT, p.owner_submit),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/missing' + OPT, p.owner_missing),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/facilities' + OPT, p.owner_facilities),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/sections' + OPT, p.owner_sections),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/history' + OPT, p.owner_history),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/photos' + OPT, p.owner_school_photos),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)' + OPT, p.owner_school_detail),
# #     re_path(r'^api/owner/schools' + OPT, p.owner_schools),

# #     # --- admin API (used by the Next.js admin screens) ---
# #     re_path(r'^api/admin/stats' + OPT, p.admin_stats),
# #     re_path(r'^api/admin/users/(?P<id>[^/]+)/revoke-sessions' + OPT, p.admin_user_revoke),
# #     re_path(r'^api/admin/users/(?P<id>[^/]+)' + OPT, p.admin_user),
# #     re_path(r'^api/admin/users' + OPT, p.admin_users),
# #     re_path(r'^api/admin/submissions' + OPT, p.admin_submissions),
    
# #     re_path(r'^api/admin/seo/meta' + OPT, vseo.seo_meta),
# #     re_path(r'^api/admin/seo/schools/(?P<id>[^/]+)/reset' + OPT, vseo.seo_school_reset),
# #     re_path(r'^api/admin/seo/schools/(?P<id>[^/]+)' + OPT, vseo.seo_school),
# #     re_path(r'^api/admin/seo/schools' + OPT, vseo.seo_schools),
# #     re_path(r'^api/admin/seo/default-template' + OPT, vseo.seo_default_template),
# #     re_path(r'^api/admin/seo/preview' + OPT, vseo.seo_preview),
# #     re_path(r'^api/admin/seo/bulk' + OPT, vseo.seo_bulk),

    
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/editor' + OPT, ved.admin_school_editor),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/status' + OPT, p.admin_school_status),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/review' + OPT, p.admin_school_review),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/placement' + OPT, p.admin_school_placement),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/photos' + OPT, p.admin_school_photos),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)' + OPT, p.admin_school),
# #     re_path(r'^api/admin/schools' + OPT, p.admin_schools),
# #     re_path(r'^api/admin/photos/(?P<id>[^/]+)/review' + OPT, p.admin_photo_review),
# #     re_path(r'^api/admin/photos/(?P<id>[^/]+)' + OPT, p.admin_photo),
# #     re_path(r'^api/admin/photos' + OPT, p.admin_photos),
# #     re_path(r'^api/admin/owners/(?P<id>[^/]+)' + OPT, p.admin_owner),
# #     re_path(r'^api/admin/owners' + OPT, p.admin_owners),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/approve' + OPT, p.admin_registration_approve),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/reject' + OPT, p.admin_registration_reject),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/suspend' + OPT, p.admin_registration_suspend),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/request-info' + OPT, p.admin_registration_request_info),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/pending' + OPT, p.admin_registration_pending),
# #     re_path(r'^api/admin/registrations' + OPT, p.admin_registrations),
# #     re_path(r'^api/admin/audit-logs' + OPT, p.admin_audit_logs),
# #     re_path(r'^api/admin/enquiries' + OPT, p.admin_enquiries),


# #     # --- /api/schools/:idOrSlug/{profile,reviews,facilities,photos} must come before /api/schools/:idOrSlug ---
# #     re_path(r'^api/schools/scope' + OPT, vscope.scope_view),   # MUST stay above api/schools/<key>
# #     re_path(r'^api/schools/(?P<key>[^/]+)/profile' + OPT, views.school_profile),
# #     re_path(r'^api/seo/sitemap' + OPT, views_seo.seo_sitemap),
# #     re_path(r'^api/seo/scopes' + OPT, vscope.seo_scopes_view),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/seo' + OPT, views_seo.school_seo),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/reviews' + OPT, views.school_reviews),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/facilities' + OPT, views.school_facilities),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/photos' + OPT, views.school_photos),
# #     re_path(r'^api/home-sections' + OPT, views.home_sections),
# #     re_path(r'^api/schools' + OPT, views.schools_list),
# #     re_path(r'^api/schools/(?P<key>[^/]+)' + OPT, views.school_detail),

# #     # --- flat collections ---
# #     re_path(r'^api/reviews' + OPT, views.reviews_list),
# #     re_path(r'^api/reviews/(?P<pk>[^/]+)' + OPT, views.review_detail),
# #     re_path(r'^api/facilities' + OPT, views.facilities_list),
# #     re_path(r'^api/facilities/(?P<pk>[^/]+)' + OPT, views.facility_detail),
# #     re_path(r'^api/photos' + OPT, views.photos_list),
# #     re_path(r'^api/photos/(?P<pk>[^/]+)' + OPT, views.photo_detail),

    
# # ]





































# # """API routing. Paths and verbs are identical to the Express routers so the Next.js frontend needs no change."""
# # from django.contrib import admin
# # from django.urls import path, re_path

# # from core import views, views_admission as adm, views_admission_v2 as adm2, views_panel as p

# # handler404 = 'core.views.not_found'
# # handler500 = 'core.views.server_error'

# # OPT = r'/?$'  # Express accepts an optional trailing slash

# # urlpatterns = [
# #     path('admin/', admin.site.urls),  # Django admin panel

# #     re_path(r'^api/health' + OPT, views.health),

# #     # --- auth ---
# #     re_path(r'^api/auth/register' + OPT, views.auth_register),
# #     re_path(r'^api/auth/email/send-me' + OPT, adm.email_send_me),
# #     re_path(r'^api/auth/email/verify-me' + OPT, adm.email_verify_me),
# #     re_path(r'^api/auth/email/send' + OPT, p.email_send),      # parent sign-up: code to a new email
# #     re_path(r'^api/auth/email/verify' + OPT, p.email_verify),
# #     re_path(r'^api/admissions/track/(?P<slug>[^/]+)' + OPT, adm2.admission_track),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)/files/(?P<fid>[^/]+)' + OPT, adm2.admission_file),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)/files' + OPT, adm2.admission_files),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)/pay' + OPT, adm2.admission_pay),
# #     re_path(r'^api/media/(?P<id>[^/]+)' + OPT, adm2.media),
# #     re_path(r'^api/admin/admissions' + OPT, adm2.admin_admissions),
# #     re_path(r'^api/admissions/(?P<id>[^/]+)' + OPT, adm.admission_mine_one),
# #     re_path(r'^api/admissions' + OPT, adm.admissions),
# #     re_path(r'^api/owner/admissions/(?P<id>[^/]+)' + OPT, adm.owner_admission),
# #     re_path(r'^api/owner/admissions' + OPT, adm.owner_admissions),
# #     re_path(r'^api/auth/login' + OPT, views.auth_login),
# #     re_path(r'^api/auth/refresh' + OPT, views.auth_refresh),
# #     re_path(r'^api/auth/me' + OPT, views.auth_me),
# #     re_path(r'^api/auth/logout' + OPT, views.auth_logout),

# #     re_path(r'^api/auth/logout-all' + OPT, p.logout_all),

# #     # --- owner sign-up (public) ---
# #     re_path(r'^api/owner-signup/captcha' + OPT, p.captcha),
# #     re_path(r'^api/owner-signup/check-email' + OPT, p.check_email),
# #     re_path(r'^api/owner-signup/email/send' + OPT, p.email_send),
# #     re_path(r'^api/owner-signup/email/verify' + OPT, p.email_verify),
# #     re_path(r'^api/school-registrations/mine' + OPT, p.my_registrations),
# #     re_path(r'^api/school-registrations' + OPT, p.school_registration_create),

# #     # --- notifications ---
# #     re_path(r'^api/notifications/read-all' + OPT, p.notifications_read_all),
# #     re_path(r'^api/notifications/(?P<id>[^/]+)/read' + OPT, p.notification_read),
# #     re_path(r'^api/notifications' + OPT, p.notifications),

# #     # --- public helpers for the wizard / profile ---
# #     re_path(r'^api/facility-catalog' + OPT, p.facility_catalog),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/enquiries' + OPT, p.school_enquiry_create),

# #     # --- owner panel ---
# #     re_path(r'^api/owner/dashboard' + OPT, p.owner_dashboard),
# #     re_path(r'^api/owner/school' + OPT, p.owner_school),
# #     re_path(r'^api/owner/institution' + OPT, p.owner_institution),
# #     re_path(r'^api/owner/website/check' + OPT, p.owner_check_website),
# #     re_path(r'^api/owner/enquiries/(?P<id>[^/]+)' + OPT, p.owner_enquiry),
# #     re_path(r'^api/owner/enquiries' + OPT, p.owner_enquiries),
# #     re_path(r'^api/owner/photos/(?P<photo_id>[^/]+)' + OPT, p.owner_photo),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/branch' + OPT, p.owner_branch),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/request' + OPT, p.owner_verify_request),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/confirm' + OPT, p.owner_verify_confirm),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/submit' + OPT, p.owner_submit),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/missing' + OPT, p.owner_missing),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/facilities' + OPT, p.owner_facilities),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/sections' + OPT, p.owner_sections),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/history' + OPT, p.owner_history),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)/photos' + OPT, p.owner_school_photos),
# #     re_path(r'^api/owner/schools/(?P<id>[^/]+)' + OPT, p.owner_school_detail),
# #     re_path(r'^api/owner/schools' + OPT, p.owner_schools),

# #     # --- admin API (used by the Next.js admin screens) ---
# #     re_path(r'^api/admin/stats' + OPT, p.admin_stats),
# #     re_path(r'^api/admin/users/(?P<id>[^/]+)/revoke-sessions' + OPT, p.admin_user_revoke),
# #     re_path(r'^api/admin/users/(?P<id>[^/]+)' + OPT, p.admin_user),
# #     re_path(r'^api/admin/users' + OPT, p.admin_users),
# #     re_path(r'^api/admin/submissions' + OPT, p.admin_submissions),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/status' + OPT, p.admin_school_status),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/review' + OPT, p.admin_school_review),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/placement' + OPT, p.admin_school_placement),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)/photos' + OPT, p.admin_school_photos),
# #     re_path(r'^api/admin/schools/(?P<id>[^/]+)' + OPT, p.admin_school),
# #     re_path(r'^api/admin/schools' + OPT, p.admin_schools),
# #     re_path(r'^api/admin/photos/(?P<id>[^/]+)/review' + OPT, p.admin_photo_review),
# #     re_path(r'^api/admin/photos/(?P<id>[^/]+)' + OPT, p.admin_photo),
# #     re_path(r'^api/admin/photos' + OPT, p.admin_photos),
# #     re_path(r'^api/admin/owners/(?P<id>[^/]+)' + OPT, p.admin_owner),
# #     re_path(r'^api/admin/owners' + OPT, p.admin_owners),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/approve' + OPT, p.admin_registration_approve),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/reject' + OPT, p.admin_registration_reject),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/suspend' + OPT, p.admin_registration_suspend),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/request-info' + OPT, p.admin_registration_request_info),
# #     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/pending' + OPT, p.admin_registration_pending),
# #     re_path(r'^api/admin/registrations' + OPT, p.admin_registrations),
# #     re_path(r'^api/admin/audit-logs' + OPT, p.admin_audit_logs),
# #     re_path(r'^api/admin/enquiries' + OPT, p.admin_enquiries),

# #     # --- /api/schools/:idOrSlug/{profile,reviews,facilities,photos} must come before /api/schools/:idOrSlug ---
# #     re_path(r'^api/schools/(?P<key>[^/]+)/profile' + OPT, views.school_profile),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/reviews' + OPT, views.school_reviews),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/facilities' + OPT, views.school_facilities),
# #     re_path(r'^api/schools/(?P<key>[^/]+)/photos' + OPT, views.school_photos),
# #     re_path(r'^api/schools' + OPT, views.schools_list),
# #     re_path(r'^api/schools/(?P<key>[^/]+)' + OPT, views.school_detail),

# #     # --- flat collections ---
# #     re_path(r'^api/reviews' + OPT, views.reviews_list),
# #     re_path(r'^api/reviews/(?P<pk>[^/]+)' + OPT, views.review_detail),
# #     re_path(r'^api/facilities' + OPT, views.facilities_list),
# #     re_path(r'^api/facilities/(?P<pk>[^/]+)' + OPT, views.facility_detail),
# #     re_path(r'^api/photos' + OPT, views.photos_list),
# #     re_path(r'^api/photos/(?P<pk>[^/]+)' + OPT, views.photo_detail),
# # ]
















# """API routing. Paths and verbs are identical to the Express routers so the Next.js frontend needs no change."""
# from django.contrib import admin
# from django.urls import path, re_path

# # from core import views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p , views_seo 

# # from core import views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p, views_seo, views_admin_seo as vseo, views_search


# from core import scope as vscope, views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p, views_seo, views_admin_seo as vseo, views_search

# handler404 = 'core.views.not_found'
# handler500 = 'core.views.server_error'

# OPT = r'/?$'  # Express accepts an optional trailing slash

# urlpatterns = [
#     path('admin/', admin.site.urls),  # Django admin panel

#     re_path(r'^api/health' + OPT, views.health),

#     # --- auth ---
#     re_path(r'^api/auth/register' + OPT, views.auth_register),
#     re_path(r'^api/auth/email/send-me' + OPT, adm.email_send_me),
#     re_path(r'^api/auth/email/verify-me' + OPT, adm.email_verify_me),
#     re_path(r'^api/auth/email/send' + OPT, p.email_send),      # parent sign-up: code to a new email
#     re_path(r'^api/auth/email/verify' + OPT, p.email_verify),
#     re_path(r'^api/admissions/track/(?P<slug>[^/]+)' + OPT, adm2.admission_track),
#     re_path(r'^api/admissions/(?P<id>[^/]+)/files/(?P<fid>[^/]+)' + OPT, adm2.admission_file),
#     re_path(r'^api/admissions/(?P<id>[^/]+)/files' + OPT, adm2.admission_files),
#     re_path(r'^api/admissions/(?P<id>[^/]+)/pay' + OPT, adm2.admission_pay),
#     re_path(r'^api/media/(?P<id>[^/]+)' + OPT, adm2.media),
#     re_path(r'^api/admin/admissions' + OPT, adm2.admin_admissions),
#     re_path(r'^api/admissions/(?P<id>[^/]+)' + OPT, adm.admission_mine_one),
#     re_path(r'^api/admissions' + OPT, adm.admissions),
#     re_path(r'^api/owner/admissions/(?P<id>[^/]+)' + OPT, adm.owner_admission),
#     re_path(r'^api/owner/admissions' + OPT, adm.owner_admissions),
#     re_path(r'^api/auth/login' + OPT, views.auth_login),
#     re_path(r'^api/auth/refresh' + OPT, views.auth_refresh),
#     re_path(r'^api/auth/me' + OPT, views.auth_me),
#     re_path(r'^api/auth/logout' + OPT, views.auth_logout),

#     re_path(r'^api/auth/logout-all' + OPT, p.logout_all),

#     # --- owner sign-up (public) ---
#     re_path(r'^api/owner-signup/captcha' + OPT, p.captcha),
#     re_path(r'^api/owner-signup/check-email' + OPT, p.check_email),
#     re_path(r'^api/owner-signup/email/send' + OPT, p.email_send),
#     re_path(r'^api/owner-signup/email/verify' + OPT, p.email_verify),
#     re_path(r'^api/school-registrations/mine' + OPT, p.my_registrations),
#     re_path(r'^api/school-registrations' + OPT, p.school_registration_create),

#     # --- notifications ---
#     re_path(r'^api/notifications/read-all' + OPT, p.notifications_read_all),
#     re_path(r'^api/notifications/(?P<id>[^/]+)/read' + OPT, p.notification_read),
#     re_path(r'^api/notifications' + OPT, p.notifications),

#     # --- public helpers for the wizard / profile ---
#     re_path(r'^api/facility-catalog' + OPT, p.facility_catalog),
#     re_path(r'^api/schools/(?P<key>[^/]+)/enquiries' + OPT, p.school_enquiry_create),

#     # --- owner panel ---
#     re_path(r'^api/owner/dashboard' + OPT, p.owner_dashboard),
#     re_path(r'^api/owner/school' + OPT, p.owner_school),
#     re_path(r'^api/owner/institution' + OPT, p.owner_institution),
#     re_path(r'^api/owner/website/check' + OPT, p.owner_check_website),
#     re_path(r'^api/owner/enquiries/(?P<id>[^/]+)' + OPT, p.owner_enquiry),
#     re_path(r'^api/owner/enquiries' + OPT, p.owner_enquiries),
#     re_path(r'^api/owner/photos/(?P<photo_id>[^/]+)' + OPT, p.owner_photo),
#     re_path(r'^api/owner/schools/(?P<id>[^/]+)/branch' + OPT, p.owner_branch),
#     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/request' + OPT, p.owner_verify_request),
#     re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/confirm' + OPT, p.owner_verify_confirm),
#     re_path(r'^api/owner/schools/(?P<id>[^/]+)/submit' + OPT, p.owner_submit),
#     re_path(r'^api/owner/schools/(?P<id>[^/]+)/missing' + OPT, p.owner_missing),
#     re_path(r'^api/owner/schools/(?P<id>[^/]+)/facilities' + OPT, p.owner_facilities),
#     re_path(r'^api/owner/schools/(?P<id>[^/]+)/sections' + OPT, p.owner_sections),
#     re_path(r'^api/owner/schools/(?P<id>[^/]+)/history' + OPT, p.owner_history),
#     re_path(r'^api/owner/schools/(?P<id>[^/]+)/photos' + OPT, p.owner_school_photos),
#     re_path(r'^api/owner/schools/(?P<id>[^/]+)' + OPT, p.owner_school_detail),
#     re_path(r'^api/owner/schools' + OPT, p.owner_schools),

#     # --- admin API (used by the Next.js admin screens) ---
#     re_path(r'^api/admin/stats' + OPT, p.admin_stats),
#     re_path(r'^api/admin/users/(?P<id>[^/]+)/revoke-sessions' + OPT, p.admin_user_revoke),
#     re_path(r'^api/admin/users/(?P<id>[^/]+)' + OPT, p.admin_user),
#     re_path(r'^api/admin/users' + OPT, p.admin_users),
#     re_path(r'^api/admin/submissions' + OPT, p.admin_submissions),
    
#     re_path(r'^api/admin/seo/meta' + OPT, vseo.seo_meta),
#     re_path(r'^api/admin/seo/schools/(?P<id>[^/]+)/reset' + OPT, vseo.seo_school_reset),
#     re_path(r'^api/admin/seo/schools/(?P<id>[^/]+)' + OPT, vseo.seo_school),
#     re_path(r'^api/admin/seo/schools' + OPT, vseo.seo_schools),
#     re_path(r'^api/admin/seo/default-template' + OPT, vseo.seo_default_template),
#     re_path(r'^api/admin/seo/preview' + OPT, vseo.seo_preview),
#     re_path(r'^api/admin/seo/bulk' + OPT, vseo.seo_bulk),

    
#     re_path(r'^api/admin/schools/(?P<id>[^/]+)/editor' + OPT, ved.admin_school_editor),
#     re_path(r'^api/admin/schools/(?P<id>[^/]+)/status' + OPT, p.admin_school_status),
#     re_path(r'^api/admin/schools/(?P<id>[^/]+)/review' + OPT, p.admin_school_review),
#     re_path(r'^api/admin/schools/(?P<id>[^/]+)/placement' + OPT, p.admin_school_placement),
#     re_path(r'^api/admin/schools/(?P<id>[^/]+)/photos' + OPT, p.admin_school_photos),
#     re_path(r'^api/admin/schools/(?P<id>[^/]+)' + OPT, p.admin_school),
#     re_path(r'^api/admin/schools' + OPT, p.admin_schools),
#     re_path(r'^api/admin/photos/(?P<id>[^/]+)/review' + OPT, p.admin_photo_review),
#     re_path(r'^api/admin/photos/(?P<id>[^/]+)' + OPT, p.admin_photo),
#     re_path(r'^api/admin/photos' + OPT, p.admin_photos),
#     re_path(r'^api/admin/owners/(?P<id>[^/]+)' + OPT, p.admin_owner),
#     re_path(r'^api/admin/owners' + OPT, p.admin_owners),
#     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/approve' + OPT, p.admin_registration_approve),
#     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/reject' + OPT, p.admin_registration_reject),
#     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/suspend' + OPT, p.admin_registration_suspend),
#     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/request-info' + OPT, p.admin_registration_request_info),
#     re_path(r'^api/admin/registrations/(?P<id>[^/]+)/pending' + OPT, p.admin_registration_pending),
#     re_path(r'^api/admin/registrations' + OPT, p.admin_registrations),
#     re_path(r'^api/admin/audit-logs' + OPT, p.admin_audit_logs),
#     re_path(r'^api/admin/enquiries' + OPT, p.admin_enquiries),

#     # --- /api/schools/:idOrSlug/{profile,reviews,facilities,photos} must come before /api/schools/:idOrSlug ---
#     re_path(r'^api/schools/scope' + OPT, vscope.scope_view),   # MUST stay above api/schools/<key>
#     re_path(r'^api/schools/(?P<key>[^/]+)/profile' + OPT, views.school_profile),
#     re_path(r'^api/seo/sitemap' + OPT, views_seo.seo_sitemap),
#     re_path(r'^api/seo/scopes' + OPT, vscope.seo_scopes_view),
#     re_path(r'^api/search/suggest' + OPT, views_search.suggest),      # smart search box
#     re_path(r'^api/schools/browse' + OPT, views_search.browse),       # paginated listing (MUST stay above api/schools/<key>)
#     re_path(r'^api/schools/(?P<key>[^/]+)/seo' + OPT, views_seo.school_seo),
#     re_path(r'^api/schools/(?P<key>[^/]+)/reviews' + OPT, views.school_reviews),
#     re_path(r'^api/schools/(?P<key>[^/]+)/facilities' + OPT, views.school_facilities),
#     re_path(r'^api/schools/(?P<key>[^/]+)/photos' + OPT, views.school_photos),
#     re_path(r'^api/home-sections' + OPT, views.home_sections),
#     re_path(r'^api/schools' + OPT, views.schools_list),
#     re_path(r'^api/schools/(?P<key>[^/]+)' + OPT, views.school_detail),

#     # --- flat collections ---
#     re_path(r'^api/reviews' + OPT, views.reviews_list),
#     re_path(r'^api/reviews/(?P<pk>[^/]+)' + OPT, views.review_detail),
#     re_path(r'^api/facilities' + OPT, views.facilities_list),
#     re_path(r'^api/facilities/(?P<pk>[^/]+)' + OPT, views.facility_detail),
#     re_path(r'^api/photos' + OPT, views.photos_list),
#     re_path(r'^api/photos/(?P<pk>[^/]+)' + OPT, views.photo_detail),

    
# ]











































"""API routing. Paths and verbs are identical to the Express routers so the Next.js frontend needs no change."""
from django.urls import path, re_path

# from core import views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p , views_seo 

# from core import views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p, views_seo, views_admin_seo as vseo, views_search


from core import views_superadmin as sa, scope as vscope, views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p, views_seo, views_admin_seo as vseo, views_search

handler404 = 'core.views.not_found'
handler500 = 'core.views.server_error'

OPT = r'/?$'  # Express accepts an optional trailing slash

urlpatterns = [


    # ---- super-admin (Next.js panel at /super-admin) ----
    re_path(r'^api/super-admin/config' + OPT, sa.sa_config),
    re_path(r'^api/super-admin/captcha' + OPT, sa.sa_captcha),
    re_path(r'^api/super-admin/login/verify' + OPT, sa.sa_login_verify),
    re_path(r'^api/super-admin/login/resend' + OPT, sa.sa_login_resend),
    re_path(r'^api/super-admin/login' + OPT, sa.sa_login),
    re_path(r'^api/super-admin/logout' + OPT, sa.sa_logout),
    re_path(r'^api/super-admin/me' + OPT, sa.sa_me),
    re_path(r'^api/super-admin/account/settings' + OPT, sa.sa_account_settings),
    re_path(r'^api/super-admin/account/password' + OPT, sa.sa_change_password),
    re_path(r'^api/super-admin/account/email/request' + OPT, sa.sa_email_request),
    re_path(r'^api/super-admin/account/email/confirm' + OPT, sa.sa_email_confirm),
    re_path(r'^api/super-admin/sessions/revoke-all' + OPT, sa.sa_sessions_revoke_all),
    re_path(r'^api/super-admin/sessions/(?P<id>[^/]+)' + OPT, sa.sa_session_one),
    re_path(r'^api/super-admin/sessions' + OPT, sa.sa_sessions),
    re_path(r'^api/super-admin/security' + OPT, sa.sa_security),
    re_path(r'^api/super-admin/audit' + OPT, sa.sa_audit),
    re_path(r'^api/super-admin/overview' + OPT, sa.sa_overview),
    re_path(r'^api/super-admin/schools/(?P<id>[^/]+)/archive' + OPT, sa.sa_school_archive),
    re_path(r'^api/super-admin/schools/(?P<id>[^/]+)/restore' + OPT, sa.sa_school_restore),
    re_path(r'^api/super-admin/settings' + OPT, sa.sa_settings),
    re_path(r'^api/super-admin/home-sections/(?P<id>[^/]+)/items' + OPT, sa.sa_home_section_items),
    re_path(r'^api/super-admin/home-sections/(?P<id>[^/]+)' + OPT, sa.sa_home_section),
    re_path(r'^api/super-admin/home-sections' + OPT, sa.sa_home_sections),
    re_path(r'^api/super-admin/import' + OPT, sa.sa_import),
    re_path(r'^api/health' + OPT, views.health),

    # --- auth ---
    re_path(r'^api/auth/register' + OPT, views.auth_register),
    re_path(r'^api/auth/email/send-me' + OPT, adm.email_send_me),
    re_path(r'^api/auth/email/verify-me' + OPT, adm.email_verify_me),
    re_path(r'^api/auth/email/send' + OPT, p.email_send),      # parent sign-up: code to a new email
    re_path(r'^api/auth/email/verify' + OPT, p.email_verify),
    re_path(r'^api/admissions/track/(?P<slug>[^/]+)' + OPT, adm2.admission_track),
    re_path(r'^api/admissions/(?P<id>[^/]+)/files/(?P<fid>[^/]+)' + OPT, adm2.admission_file),
    re_path(r'^api/admissions/(?P<id>[^/]+)/files' + OPT, adm2.admission_files),
    re_path(r'^api/admissions/(?P<id>[^/]+)/pay' + OPT, adm2.admission_pay),
    re_path(r'^api/media/(?P<id>[^/]+)' + OPT, adm2.media),
    re_path(r'^api/admin/admissions' + OPT, adm2.admin_admissions),
    re_path(r'^api/admissions/(?P<id>[^/]+)' + OPT, adm.admission_mine_one),
    re_path(r'^api/admissions' + OPT, adm.admissions),
    re_path(r'^api/owner/admissions/(?P<id>[^/]+)' + OPT, adm.owner_admission),
    re_path(r'^api/owner/admissions' + OPT, adm.owner_admissions),
    re_path(r'^api/auth/login' + OPT, views.auth_login),
    re_path(r'^api/auth/refresh' + OPT, views.auth_refresh),
    re_path(r'^api/auth/me' + OPT, views.auth_me),
    re_path(r'^api/auth/logout' + OPT, views.auth_logout),

    re_path(r'^api/auth/logout-all' + OPT, p.logout_all),

    # --- owner sign-up (public) ---
    re_path(r'^api/owner-signup/captcha' + OPT, p.captcha),
    re_path(r'^api/owner-signup/check-email' + OPT, p.check_email),
    re_path(r'^api/owner-signup/email/send' + OPT, p.email_send),
    re_path(r'^api/owner-signup/email/verify' + OPT, p.email_verify),
    re_path(r'^api/school-registrations/mine' + OPT, p.my_registrations),
    re_path(r'^api/school-registrations' + OPT, p.school_registration_create),

    # --- notifications ---
    re_path(r'^api/notifications/read-all' + OPT, p.notifications_read_all),
    re_path(r'^api/notifications/(?P<id>[^/]+)/read' + OPT, p.notification_read),
    re_path(r'^api/notifications' + OPT, p.notifications),

    # --- public helpers for the wizard / profile ---
    re_path(r'^api/facility-catalog' + OPT, p.facility_catalog),
    re_path(r'^api/schools/(?P<key>[^/]+)/enquiries' + OPT, p.school_enquiry_create),

    # --- owner panel ---
    re_path(r'^api/owner/dashboard' + OPT, p.owner_dashboard),
    re_path(r'^api/owner/school' + OPT, p.owner_school),
    re_path(r'^api/owner/institution' + OPT, p.owner_institution),
    re_path(r'^api/owner/website/check' + OPT, p.owner_check_website),
    re_path(r'^api/owner/enquiries/(?P<id>[^/]+)' + OPT, p.owner_enquiry),
    re_path(r'^api/owner/enquiries' + OPT, p.owner_enquiries),
    re_path(r'^api/owner/photos/(?P<photo_id>[^/]+)' + OPT, p.owner_photo),
    re_path(r'^api/owner/schools/(?P<id>[^/]+)/branch' + OPT, p.owner_branch),
    re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/request' + OPT, p.owner_verify_request),
    re_path(r'^api/owner/schools/(?P<id>[^/]+)/verify/confirm' + OPT, p.owner_verify_confirm),
    re_path(r'^api/owner/schools/(?P<id>[^/]+)/submit' + OPT, p.owner_submit),
    re_path(r'^api/owner/schools/(?P<id>[^/]+)/missing' + OPT, p.owner_missing),
    re_path(r'^api/owner/schools/(?P<id>[^/]+)/facilities' + OPT, p.owner_facilities),
    re_path(r'^api/owner/schools/(?P<id>[^/]+)/sections' + OPT, p.owner_sections),
    re_path(r'^api/owner/schools/(?P<id>[^/]+)/history' + OPT, p.owner_history),
    re_path(r'^api/owner/schools/(?P<id>[^/]+)/photos' + OPT, p.owner_school_photos),
    re_path(r'^api/owner/schools/(?P<id>[^/]+)' + OPT, p.owner_school_detail),
    re_path(r'^api/owner/schools' + OPT, p.owner_schools),

    # --- admin API (used by the Next.js admin screens) ---
    re_path(r'^api/admin/stats' + OPT, p.admin_stats),
    re_path(r'^api/admin/users/(?P<id>[^/]+)/revoke-sessions' + OPT, p.admin_user_revoke),
    re_path(r'^api/admin/users/(?P<id>[^/]+)' + OPT, p.admin_user),
    re_path(r'^api/admin/users' + OPT, p.admin_users),
    re_path(r'^api/admin/submissions' + OPT, p.admin_submissions),
    
    re_path(r'^api/admin/seo/meta' + OPT, vseo.seo_meta),
    re_path(r'^api/admin/seo/schools/(?P<id>[^/]+)/reset' + OPT, vseo.seo_school_reset),
    re_path(r'^api/admin/seo/schools/(?P<id>[^/]+)' + OPT, vseo.seo_school),
    re_path(r'^api/admin/seo/schools' + OPT, vseo.seo_schools),
    re_path(r'^api/admin/seo/default-template' + OPT, vseo.seo_default_template),
    re_path(r'^api/admin/seo/preview' + OPT, vseo.seo_preview),
    re_path(r'^api/admin/seo/bulk' + OPT, vseo.seo_bulk),

    
    re_path(r'^api/admin/schools/(?P<id>[^/]+)/editor' + OPT, ved.admin_school_editor),
    re_path(r'^api/admin/schools/(?P<id>[^/]+)/status' + OPT, p.admin_school_status),
    re_path(r'^api/admin/schools/(?P<id>[^/]+)/review' + OPT, p.admin_school_review),
    re_path(r'^api/admin/schools/(?P<id>[^/]+)/placement' + OPT, p.admin_school_placement),
    re_path(r'^api/admin/schools/(?P<id>[^/]+)/photos' + OPT, p.admin_school_photos),
    re_path(r'^api/admin/schools/(?P<id>[^/]+)' + OPT, p.admin_school),
    re_path(r'^api/admin/schools' + OPT, p.admin_schools),
    re_path(r'^api/admin/photos/(?P<id>[^/]+)/review' + OPT, p.admin_photo_review),
    re_path(r'^api/admin/photos/(?P<id>[^/]+)' + OPT, p.admin_photo),
    re_path(r'^api/admin/photos' + OPT, p.admin_photos),
    re_path(r'^api/admin/owners/(?P<id>[^/]+)' + OPT, p.admin_owner),
    re_path(r'^api/admin/owners' + OPT, p.admin_owners),
    re_path(r'^api/admin/registrations/(?P<id>[^/]+)/approve' + OPT, p.admin_registration_approve),
    re_path(r'^api/admin/registrations/(?P<id>[^/]+)/reject' + OPT, p.admin_registration_reject),
    re_path(r'^api/admin/registrations/(?P<id>[^/]+)/suspend' + OPT, p.admin_registration_suspend),
    re_path(r'^api/admin/registrations/(?P<id>[^/]+)/request-info' + OPT, p.admin_registration_request_info),
    re_path(r'^api/admin/registrations/(?P<id>[^/]+)/pending' + OPT, p.admin_registration_pending),
    re_path(r'^api/admin/registrations' + OPT, p.admin_registrations),
    re_path(r'^api/admin/audit-logs' + OPT, p.admin_audit_logs),
    re_path(r'^api/admin/enquiries' + OPT, p.admin_enquiries),

    # --- /api/schools/:idOrSlug/{profile,reviews,facilities,photos} must come before /api/schools/:idOrSlug ---
    re_path(r'^api/schools/scope' + OPT, vscope.scope_view),   # MUST stay above api/schools/<key>
    re_path(r'^api/schools/(?P<key>[^/]+)/profile' + OPT, views.school_profile),
    re_path(r'^api/seo/sitemap' + OPT, views_seo.seo_sitemap),
    re_path(r'^api/seo/scopes' + OPT, vscope.seo_scopes_view),
    re_path(r'^api/search/suggest' + OPT, views_search.suggest),      # smart search box
    re_path(r'^api/schools/browse' + OPT, views_search.browse),       # paginated listing (MUST stay above api/schools/<key>)
    re_path(r'^api/schools/(?P<key>[^/]+)/seo' + OPT, views_seo.school_seo),
    re_path(r'^api/schools/(?P<key>[^/]+)/reviews' + OPT, views.school_reviews),
    re_path(r'^api/schools/(?P<key>[^/]+)/facilities' + OPT, views.school_facilities),
    re_path(r'^api/schools/(?P<key>[^/]+)/photos' + OPT, views.school_photos),
    re_path(r'^api/home-sections' + OPT, views.home_sections),
    re_path(r'^api/schools' + OPT, views.schools_list),
    re_path(r'^api/schools/(?P<key>[^/]+)' + OPT, views.school_detail),

    # --- flat collections ---
    re_path(r'^api/reviews' + OPT, views.reviews_list),
    re_path(r'^api/reviews/(?P<pk>[^/]+)' + OPT, views.review_detail),
    re_path(r'^api/facilities' + OPT, views.facilities_list),
    re_path(r'^api/facilities/(?P<pk>[^/]+)' + OPT, views.facility_detail),
    re_path(r'^api/photos' + OPT, views.photos_list),
    re_path(r'^api/photos/(?P<pk>[^/]+)' + OPT, views.photo_detail),

    
]
