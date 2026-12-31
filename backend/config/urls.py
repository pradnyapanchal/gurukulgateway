




"""API routing. Paths and verbs are identical to the Express routers so the Next.js frontend needs no change."""
from django.urls import path, re_path

# from core import views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p , views_seo 

# from core import views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p, views_seo, views_admin_seo as vseo, views_search


from core import email_infra_views as eiv, field_approvals as fa, otp_approvals as otpa, unified_payment_views as upv, views_superadmin as sa, views_superadmin_extra as sa_ext, parity_extra_views as px, scope as vscope, views, views_admission as adm, views_admission_v2 as adm2, views_admin_editor as ved, views_panel as p, views_panel_persistence as vpp, views_seo, views_admin_seo as vseo, views_search, views_watermark as vwm, views_parent as vp, views_leads as vl, views_billing as vb, views_landing_cms as vcms, views_blogs as vblog, views_site_extras as vext, views_owner_insights as voi, views_support as vsupp, views_broadcast as vbc

handler404 = 'core.views.not_found'
handler500 = 'core.views.server_error'

OPT = r'/?$'  # Express accepts an optional trailing slash

urlpatterns = [
    path('', views.health),
    # ---- super-admin billing, plans & subscriptions ----
    re_path(r'^(?:api/)?plans' + OPT, vb.public_plans),
    re_path(r'^(?:api/)?owner/plans' + OPT, vb.public_plans),
    re_path(r'^(?:api/)?super-admin/plans/(?P<id_or_code>[^/]+)' + OPT, vb.sa_plan_detail),
    re_path(r'^(?:api/)?super-admin/plans' + OPT, vb.sa_plans),
    re_path(r'^(?:api/)?super-admin/subscriptions/(?P<school_id>[0-9]+)/change-plan' + OPT, vb.sa_subscription_change_plan),
    re_path(r'^(?:api/)?super-admin/subscriptions/(?P<school_id>[0-9]+)/extend' + OPT, vb.sa_subscription_extend),
    re_path(r'^(?:api/)?super-admin/subscriptions/(?P<school_id>[0-9]+)/trial' + OPT, vb.sa_subscription_trial),
    re_path(r'^(?:api/)?super-admin/subscriptions/(?P<school_id>[0-9]+)/cancel' + OPT, vb.sa_subscription_cancel),
    re_path(r'^(?:api/)?super-admin/subscriptions/(?P<school_id>[0-9]+)' + OPT, vb.sa_subscription_detail),
    re_path(r'^(?:api/)?super-admin/subscriptions' + OPT, vb.sa_subscriptions),
    re_path(r'^(?:api/)?super-admin/payments/(?P<id>[^/]+)/approve-upi' + OPT, upv.sa_approve_manual_upi),
    re_path(r'^(?:api/)?super-admin/payments/(?P<id>[a-f0-9]{24})/refund' + OPT, vb.sa_payment_refund),
    re_path(r'^(?:api/)?payments/active-gateways' + OPT, upv.active_gateways_public),
    re_path(r'^(?:api/)?payments/create-checkout' + OPT, upv.create_unified_checkout),
    re_path(r'^(?:api/)?payments/verify' + OPT, upv.verify_unified_payment),
    re_path(r'^(?:api/)?payments/status' + OPT, upv.payment_status_public),
    re_path(r'^(?:api/)?payments/webhook/(?P<provider>[^/]+)' + OPT, upv.gateway_webhook),
    re_path(r'^(?:api/)?super-admin/payments' + OPT, vb.sa_payments),
    re_path(r'^(?:api/)?super-admin/invoices/(?P<id>[^/]+)' + OPT, vb.sa_invoice_detail),
    re_path(r'^(?:api/)?super-admin/invoices' + OPT, vb.sa_invoices),
    re_path(r'^(?:api/)?super-admin/plan-settings' + OPT, vb.sa_plan_settings),

    # ---- owner billing & subscriptions ----
    re_path(r'^(?:api/)?owner/billing/activate' + OPT, vb.owner_billing_activate),
    re_path(r'^(?:api/)?seo/redirect-map' + OPT, vseo.seo_redirect_map),
    re_path(r'^(?:api/)?seo/redirects/bulk-import' + OPT, vseo.seo_redirects_bulk_import),
    re_path(r'^(?:api/)?owner/razorpay/create-order' + OPT, vb.owner_razorpay_create_order),
    re_path(r'^(?:api/)?owner/razorpay/verify' + OPT, vb.owner_razorpay_verify),
    re_path(r'^(?:api/)?owner/billing/deactivate' + OPT, vb.owner_billing_deactivate),
    re_path(r'^(?:api/)?owner/billing/invoices' + OPT, vb.owner_invoices),
    re_path(r'^(?:api/)?owner/billing/payments' + OPT, vb.owner_payments),
    re_path(r'^(?:api/)?owner/billing' + OPT, vb.owner_billing),

    # ---- public leads submission ----
    re_path(r'^(?:api/)?leads/submit' + OPT, vl.public_lead_submit),
    re_path(r'^leads/submit' + OPT, vl.public_lead_submit),

    # ---- super-admin (Next.js panel at /super-admin) ----
    re_path(r'^(?:api/)?super-admin/leads/reports' + OPT, vl.sa_leads_reports),
    re_path(r'^(?:api/)?super-admin/leads/templates/(?P<id>[a-f0-9]{24})' + OPT, vl.sa_leads_template_delete),
    re_path(r'^(?:api/)?super-admin/leads/templates' + OPT, vl.sa_leads_templates),
    re_path(r'^(?:api/)?super-admin/leads/stages' + OPT, vl.sa_leads_stages),
    re_path(r'^(?:api/)?super-admin/leads/bulk' + OPT, vl.sa_leads_bulk),
    re_path(r'^(?:api/)?super-admin/broadcasts/settings' + OPT, vbc.sa_broadcast_settings),
    re_path(r'^(?:api/)?super-admin/broadcasts/campaigns' + OPT, vbc.sa_broadcast_campaigns),
    re_path(r'^(?:api/)?super-admin/leads/(?P<id>[a-f0-9]{24})/restore' + OPT, vl.sa_lead_restore),
    re_path(r'^(?:api/)?super-admin/leads/(?P<id>[a-f0-9]{24})/revert-admission' + OPT, vl.sa_lead_revert_admission),
    re_path(r'^(?:api/)?super-admin/leads/(?P<id>[a-f0-9]{24})/merge' + OPT, vl.sa_lead_merge),
    re_path(r'^(?:api/)?super-admin/leads/(?P<id>[a-f0-9]{24})' + OPT, vl.sa_lead_detail),
    re_path(r'^(?:api/)?super-admin/leads' + OPT, vl.sa_leads),
    re_path(r'^(?:api/)?super-admin/config' + OPT, sa.sa_config),
    re_path(r'^(?:api/)?super-admin/captcha' + OPT, sa.sa_captcha),
    re_path(r'^(?:api/)?super-admin/login/verify' + OPT, sa.sa_login_verify),
    re_path(r'^(?:api/)?super-admin/login/resend' + OPT, sa.sa_login_resend),
    re_path(r'^(?:api/)?super-admin/login' + OPT, sa.sa_login),
    re_path(r'^(?:api/)?super-admin/logout' + OPT, sa.sa_logout),
    re_path(r'^(?:api/)?super-admin/me' + OPT, sa.sa_me),
    re_path(r'^(?:api/)?super-admin/account/preferences' + OPT, sa.sa_preferences),
    re_path(r'^(?:api/)?super-admin/daily-stats' + OPT, sa.sa_daily_stats),
    re_path(r'^(?:api/)?super-admin/account/settings' + OPT, sa.sa_account_settings),
    re_path(r'^(?:api/)?super-admin/account/password' + OPT, sa.sa_change_password),
    re_path(r'^(?:api/)?super-admin/account/email/request' + OPT, sa.sa_email_request),
    re_path(r'^(?:api/)?super-admin/account/email/confirm' + OPT, sa.sa_email_confirm),
    re_path(r'^(?:api/)?super-admin/sessions/revoke-all' + OPT, sa.sa_sessions_revoke_all),
    re_path(r'^(?:api/)?super-admin/sessions/(?P<id>[^/]+)' + OPT, sa.sa_session_one),
    re_path(r'^(?:api/)?super-admin/sessions' + OPT, sa.sa_sessions),
    re_path(r'^(?:api/)?super-admin/security' + OPT, sa.sa_security),
    re_path(r'^(?:api/)?super-admin/audit' + OPT, sa.sa_audit),
    re_path(r'^(?:api/)?super-admin/overview' + OPT, sa.sa_overview),
    re_path(r'^(?:api/)?super-admin/schools/(?P<id>[^/]+)/archive' + OPT, sa.sa_school_archive),
    re_path(r'^(?:api/)?super-admin/schools/(?P<id>[^/]+)/restore' + OPT, sa.sa_school_restore),
    re_path(r'^(?:api/)?admin/schools/(?P<id>[^/]+)/archive' + OPT, sa.sa_school_archive),
    re_path(r'^(?:api/)?admin/schools/(?P<id>[^/]+)/restore' + OPT, sa.sa_school_restore),
    re_path(r'^(?:api/)?super-admin/schools/(?P<id>[^/]+)' + OPT, p.admin_school),
    re_path(r'^(?:api/)?super-admin/schools' + OPT, p.admin_schools),
    re_path(r'^(?:api/)?super-admin/portal-store/(?P<key>[^/]+)' + OPT, px.sa_portal_store),
    re_path(r'^(?:api/)?portal-store/(?P<key>[^/]+)' + OPT, px.sa_portal_store),
    re_path(r'^(?:api/)?super-admin/duplicates' + OPT, px.sa_duplicates_view),
    re_path(r'^(?:api/)?owner/announcements' + OPT, px.owner_announcements),
    re_path(r'^(?:api/)?super-admin/settings' + OPT, sa.sa_settings),
    re_path(r'^(?:api/)?super-admin/view-settings' + OPT, sa.sa_view_settings),
    re_path(r'^(?:api/)?super-admin/home-sections/(?P<id>[^/]+)/items' + OPT, sa.sa_home_section_items),
    re_path(r'^(?:api/)?super-admin/home-sections/(?P<id>[^/]+)' + OPT, sa.sa_home_section),
    re_path(r'^(?:api/)?super-admin/home-sections' + OPT, sa.sa_home_sections),
    re_path(r'^(?:api/)?super-admin/import' + OPT, sa.sa_import),
    re_path(r'^(?:api/)?health' + OPT, views.health),
    re_path(r'^(?:api/)?seed-database' + OPT, views.seed_database_view),

    # --- student & parent panel ---
    re_path(r'^(?:api/)?auth/otp/send' + OPT, vp.auth_otp_send),
    re_path(r'^(?:api/)?auth/otp/login' + OPT, vp.auth_otp_login),
    re_path(r'^(?:api/)?auth/guest-enquiry' + OPT, vp.auth_guest_enquiry),

    re_path(r'^(?:api/)?parent/overview' + OPT, vp.parent_overview),
    re_path(r'^(?:api/)?schools/important-dates' + OPT, vp.important_dates_feed),
    re_path(r'^(?:api/)?parent/important-dates' + OPT, vp.important_dates_feed),
    re_path(r'^(?:api/)?parent/children/(?P<id>[^/]+)' + OPT, vp.parent_child_detail),
    re_path(r'^(?:api/)?parent/children' + OPT, vp.parent_children),
    re_path(r'^(?:api/)?parent/active-child' + OPT, vp.parent_active_child),

    re_path(r'^(?:api/)?parent/basket/clear' + OPT, vp.parent_basket_clear),
    re_path(r'^(?:api/)?parent/basket/(?P<id>[^/]+)' + OPT, vp.parent_basket_item),
    re_path(r'^(?:api/)?parent/basket' + OPT, vp.parent_basket),

    re_path(r'^(?:api/)?parent/applications/batch' + OPT, vp.parent_batch_submit),
    re_path(r'^(?:api/)?parent/applications/(?P<id>[^/]+)/withdraw' + OPT, vp.parent_application_withdraw),
    re_path(r'^(?:api/)?parent/applications' + OPT, vp.parent_applications),

    re_path(r'^(?:api/)?parent/offers/(?P<id>[^/]+)/decide' + OPT, vp.parent_offer_decide),
    re_path(r'^(?:api/)?parent/offers' + OPT, vp.parent_offers),

    re_path(r'^(?:api/)?parent/enquiries/(?P<id>[^/]+)/follow-up' + OPT, vp.parent_enquiry_followup),
    re_path(r'^(?:api/)?parent/enquiries' + OPT, vp.parent_enquiries),

    re_path(r'^(?:api/)?parent/visits/(?P<id>[^/]+)' + OPT, vp.parent_visit_detail),
    re_path(r'^(?:api/)?parent/visits' + OPT, vp.parent_visits),

    re_path(r'^(?:api/)?parent/tests/(?P<id>[^/]+)/decide' + OPT, vp.parent_test_decide),
    re_path(r'^(?:api/)?parent/tests' + OPT, vp.parent_tests),

    re_path(r'^(?:api/)?parent/counselling/apply-recommended' + OPT, vp.parent_counselling_apply_all),
    re_path(r'^(?:api/)?parent/counselling' + OPT, vp.parent_counselling),

    re_path(r'^(?:api/)?parent/saved/(?P<id>[^/]+)' + OPT, vp.parent_saved_item),
    re_path(r'^(?:api/)?parent/saved' + OPT, vp.parent_saved),

    re_path(r'^(?:api/)?parent/reviews' + OPT, vp.parent_reviews),
    re_path(r'^(?:api/)?parent/profile' + OPT, vp.parent_profile),
    re_path(r'^(?:api/)?parent/privacy/download' + OPT, vp.parent_privacy_download),

    # --- auth ---
    re_path(r'^(?:api/)?auth/register' + OPT, views.auth_register),
    re_path(r'^(?:api/)?auth/email/send-me' + OPT, adm.email_send_me),
    re_path(r'^(?:api/)?auth/email/verify-me' + OPT, adm.email_verify_me),
    re_path(r'^(?:api/)?auth/email/send' + OPT, p.email_send),      # parent sign-up: code to a new email
    re_path(r'^(?:api/)?auth/email/verify' + OPT, p.email_verify),
    re_path(r'^(?:api/)?admissions/track/(?P<slug>[^/]+)' + OPT, adm2.admission_track),
    re_path(r'^(?:api/)?admissions/(?P<id>[^/]+)/files/(?P<fid>[^/]+)' + OPT, adm2.admission_file),
    re_path(r'^(?:api/)?admissions/(?P<id>[^/]+)/files' + OPT, adm2.admission_files),
    re_path(r'^(?:api/)?admissions/(?P<id>[^/]+)/pay' + OPT, adm2.admission_pay),
    re_path(r'^(?:api/)?media/(?P<id>[^/]+)' + OPT, adm2.media),
    re_path(r'^(?:api/)?admin/admissions' + OPT, adm2.admin_admissions),
    re_path(r'^(?:api/)?admissions/(?P<id>[^/]+)' + OPT, adm.admission_mine_one),
    re_path(r'^(?:api/)?admissions' + OPT, adm.admissions),
    re_path(r'^(?:api/)?owner/admissions/(?P<id>[^/]+)' + OPT, adm.owner_admission),
    re_path(r'^(?:api/)?owner/admissions' + OPT, adm.owner_admissions),
    re_path(r'^(?:api/)?auth/login' + OPT, views.auth_login),
    re_path(r'^(?:api/)?auth/forgot-password' + OPT, views.auth_forgot_password),
    re_path(r'^(?:api/)?auth/reset-password' + OPT, views.auth_reset_password),
    re_path(r'^(?:api/)?auth/captcha' + OPT, p.captcha),
    re_path(r'^(?:api/)?auth/refresh' + OPT, views.auth_refresh),
    re_path(r'^(?:api/)?auth/me' + OPT, views.auth_me),
    re_path(r'^(?:api/)?auth/logout' + OPT, views.auth_logout),

    re_path(r'^(?:api/)?auth/logout-all' + OPT, p.logout_all),

    # --- owner sign-up (public) ---
    re_path(r'^(?:api/)?owner-signup/captcha' + OPT, p.captcha),
    re_path(r'^(?:api/)?owner-signup/check-email' + OPT, p.check_email),
    re_path(r'^(?:api/)?owner-signup/email/send' + OPT, p.email_send),
    re_path(r'^(?:api/)?owner-signup/email/verify' + OPT, p.email_verify),
    re_path(r'^(?:api/)?school-registrations/mine' + OPT, p.my_registrations),
    re_path(r'^(?:api/)?school-registrations' + OPT, p.school_registration_create),

    # --- notifications ---
    re_path(r'^(?:api/)?notifications/read-all' + OPT, p.notifications_read_all),
    re_path(r'^(?:api/)?notifications/(?P<id>[^/]+)/read' + OPT, p.notification_read),
    re_path(r'^(?:api/)?notifications' + OPT, p.notifications),

    # --- public helpers for the wizard / profile ---
    re_path(r'^(?:api/)?facility-catalog' + OPT, p.facility_catalog),
    re_path(r'^(?:api/)?schools/(?P<key>[^/]+)/claim-info' + OPT, p.school_claim_info),
    re_path(r'^(?:api/)?schools/(?P<key>[^/]+)/enquir(y|ies)' + OPT, p.school_enquiry_create),

    # --- support tickets ---
    re_path(r'^(?:api/)?super-admin/support/tickets' + OPT, vsupp.sa_support_tickets),
    re_path(r'^(?:api/)?owner/support/tickets' + OPT, vsupp.owner_support_tickets),

    # --- parent leads ---
    re_path(r'^(?:api/)?leads/mine' + OPT, vl.handle_parent_my_leads),

    # --- owner leads ---
    re_path(r'^(?:api/)?owner/leads/reports' + OPT, vl.owner_leads_reports),
    re_path(r'^(?:api/)?owner/leads/templates/(?P<id>[a-f0-9]{24})' + OPT, vl.owner_leads_template_delete),
    re_path(r'^(?:api/)?owner/leads/templates' + OPT, vl.owner_leads_templates),
    re_path(r'^(?:api/)?owner/leads/bulk' + OPT, vl.owner_leads_bulk),
    re_path(r'^(?:api/)?owner/leads/(?P<id>[a-f0-9]{24})/unlock' + OPT, vl.owner_lead_unlock),
    re_path(r'^(?:api/)?owner/leads/(?P<id>[a-f0-9]{24})/restore' + OPT, vl.owner_lead_restore),
    re_path(r'^(?:api/)?owner/leads/(?P<id>[a-f0-9]{24})/revert-admission' + OPT, vl.owner_lead_revert_admission),
    re_path(r'^(?:api/)?owner/leads/(?P<id>[a-f0-9]{24})/merge' + OPT, vl.owner_lead_merge),
    re_path(r'^(?:api/)?owner/leads/(?P<id>[a-f0-9]{24})' + OPT, vl.owner_lead_detail),
    re_path(r'^(?:api/)?owner/leads' + OPT, vl.owner_leads),
    re_path(r'^(?:api/)?owner/team/(?P<id>[^/]+)' + OPT, vpp.owner_team_view),
    re_path(r'^(?:api/)?owner/team' + OPT, vpp.owner_team_view),
    re_path(r'^(?:api/)?owner/results' + OPT, vpp.owner_results_view),
    re_path(r'^(?:api/)?owner/media-extras' + OPT, vpp.owner_media_extras_view),
    re_path(r'^(?:api/)?owner/selection' + OPT, vpp.owner_selection_view),

    # --- owner field-level approvals ---
    re_path(r'^(?:api/)?owner/field-approvals/(?P<id>[a-f0-9]{24})/resubmit' + OPT, fa.owner_field_approval_resubmit),
    re_path(r'^(?:api/)?owner/field-approvals' + OPT, fa.owner_field_approvals),
    re_path(r'^(?:api/)?owner/approvals' + OPT, fa.owner_field_approvals),

    # --- owner panel ---
    re_path(r'^(?:api/)?owner/dashboard' + OPT, p.owner_dashboard),
    re_path(r'^(?:api/)?owner/school' + OPT, p.owner_school),
    re_path(r'^(?:api/)?owner/institution' + OPT, p.owner_institution),
    re_path(r'^(?:api/)?owner/website/check' + OPT, p.owner_check_website),
    re_path(r'^(?:api/)?owner/visits/(?P<id>[^/]+)' + OPT, p.owner_visit_detail),
    re_path(r'^(?:api/)?owner/visits' + OPT, p.owner_visits),
    re_path(r'^(?:api/)?owner/enquiries/(?P<id>[^/]+)' + OPT, p.owner_enquiry),
    re_path(r'^(?:api/)?owner/enquiries' + OPT, p.owner_enquiries),
    re_path(r'^(?:api/)?owner/photos/bulk-watermark' + OPT, vwm.owner_bulk_watermark),

    re_path(r'^(?:api/)?owner/photos/bulk-restore-original' + OPT, vwm.owner_bulk_restore),

    re_path(r'^(?:api/)?owner/photos/(?P<photo_id>[^/]+)/watermark' + OPT, vwm.owner_watermark_photo),

    re_path(r'^(?:api/)?owner/photos/(?P<photo_id>[^/]+)/restore-original' + OPT, vwm.owner_restore_photo),

    re_path(r'^(?:api/)?owner/photos/(?P<photo_id>[^/]+)' + OPT, p.owner_photo),
    re_path(r'^(?:api/)?owner/schools/(?P<id>[^/]+)/branch' + OPT, p.owner_branch),
    re_path(r'^(?:api/)?owner/schools/(?P<id>[^/]+)/verify/request' + OPT, p.owner_verify_request),
    re_path(r'^(?:api/)?owner/schools/(?P<id>[^/]+)/verify/confirm' + OPT, p.owner_verify_confirm),
    re_path(r'^(?:api/)?owner/schools/(?P<id>[^/]+)/submit' + OPT, p.owner_submit),
    re_path(r'^(?:api/)?owner/schools/(?P<id>[^/]+)/missing' + OPT, p.owner_missing),
    re_path(r'^(?:api/)?owner/schools/(?P<id>[^/]+)/facilities' + OPT, p.owner_facilities),
    re_path(r'^(?:api/)?owner/schools/(?P<id>[^/]+)/sections' + OPT, p.owner_sections),
    re_path(r'^(?:api/)?owner/schools/(?P<id>[^/]+)/history' + OPT, p.owner_history),
    re_path(r'^(?:api/)?owner/schools/(?P<id>[^/]+)/photos' + OPT, p.owner_school_photos),
    re_path(r'^(?:api/)?owner/schools/(?P<id>[^/]+)' + OPT, p.owner_school_detail),
    re_path(r'^(?:api/)?owner/schools' + OPT, p.owner_schools),
    re_path(r'^(?:api/)?owner/reviews/(?P<id>[^/]+)/reply' + OPT, voi.owner_review_reply),
    re_path(r'^(?:api/)?owner/reviews/(?P<id>[^/]+)/report' + OPT, voi.owner_review_report),
    re_path(r'^(?:api/)?owner/reviews' + OPT, voi.owner_reviews),
    re_path(r'^(?:api/)?owner/analytics' + OPT, voi.owner_analytics),

    # --- admin API (used by the Next.js admin screens) ---
    re_path(r'^(?:api/)?admin/stats' + OPT, p.admin_stats),
    re_path(r'^(?:api/)?admin/users/(?P<id>[^/]+)/revoke-sessions' + OPT, p.admin_user_revoke),
    re_path(r'^(?:api/)?admin/users/(?P<id>[^/]+)' + OPT, p.admin_user),
    re_path(r'^(?:api/)?admin/users' + OPT, p.admin_users),
    re_path(r'^(?:api/)?admin/submissions/(?P<id>[^/]+)/decide' + OPT, vpp.admin_submission_decide),
    re_path(r'^(?:api/)?admin/submissions' + OPT, p.admin_submissions),
    re_path(r'^(?:api/)?super-admin/field-approvals/decide' + OPT, fa.sa_field_approvals_decide),
    re_path(r'^(?:api/)?super-admin/field-approvals' + OPT, fa.sa_field_approvals),
    re_path(r'^(?:api/)?admin/field-approvals/decide' + OPT, fa.sa_field_approvals_decide),
    re_path(r'^(?:api/)?admin/field-approvals' + OPT, fa.sa_field_approvals),
    re_path(r'^(?:api/)?admin/pending-edits/(?P<id>[^/]+)/decide' + OPT, p.admin_decide_school_edits),
    re_path(r'^(?:api/)?admin/pending-edits' + OPT, p.admin_pending_edits),
    
    re_path(r'^(?:api/)?admin/seo/meta' + OPT, vseo.seo_meta),
    re_path(r'^(?:api/)?admin/seo/schools/(?P<id>[^/]+)/reset' + OPT, vseo.seo_school_reset),
    re_path(r'^(?:api/)?admin/seo/schools/(?P<id>[^/]+)' + OPT, vseo.seo_school),
    re_path(r'^(?:api/)?admin/seo/schools' + OPT, vseo.seo_schools),
    re_path(r'^(?:api/)?admin/seo/default-template' + OPT, vseo.seo_default_template),
    re_path(r'^(?:api/)?admin/seo/preview' + OPT, vseo.seo_preview),
    re_path(r'^(?:api/)?admin/seo/bulk' + OPT, vseo.seo_bulk),

    
    re_path(r'^(?:api/)?admin/schools/(?P<id>[^/]+)/editor' + OPT, ved.admin_school_editor),
    re_path(r'^(?:api/)?admin/schools/(?P<id>[^/]+)/status' + OPT, p.admin_school_status),
    re_path(r'^(?:api/)?admin/schools/(?P<id>[^/]+)/review' + OPT, p.admin_school_review),
    re_path(r'^(?:api/)?admin/schools/(?P<id>[^/]+)/placement' + OPT, p.admin_school_placement),
    re_path(r'^(?:api/)?admin/schools/(?P<id>[^/]+)/image' + OPT, p.admin_school_image),
    re_path(r'^(?:api/)?super-admin/schools/(?P<id>[^/]+)/image' + OPT, p.admin_school_image),
    re_path(r'^(?:api/)?admin/schools/(?P<id>[^/]+)/photos' + OPT, p.admin_school_photos),
    re_path(r'^(?:api/)?admin/schools/(?P<id>[^/]+)' + OPT, p.admin_school),
    re_path(r'^(?:api/)?admin/schools' + OPT, p.admin_schools),
    re_path(r'^(?:api/)?watermark/config' + OPT, vwm.watermark_get_config),
    re_path(r'^(?:api/)?admin/watermark/config' + OPT, vwm.admin_save_watermark_config),
    re_path(r'^(?:api/)?watermark/preview' + OPT, vwm.watermark_preview),

    re_path(r'^(?:api/)?admin/photos/bulk-watermark' + OPT, vwm.admin_bulk_watermark),

    re_path(r'^(?:api/)?admin/photos/bulk-restore-original' + OPT, vwm.admin_bulk_restore),

    re_path(r'^(?:api/)?admin/photos/(?P<id>[^/]+)/watermark' + OPT, vwm.admin_watermark_photo),

    re_path(r'^(?:api/)?admin/photos/(?P<id>[^/]+)/restore-original' + OPT, vwm.admin_restore_photo),

    re_path(r'^(?:api/)?admin/photos/(?P<id>[^/]+)/review' + OPT, p.admin_photo_review),
    re_path(r'^(?:api/)?admin/photos/(?P<id>[^/]+)' + OPT, p.admin_photo),
    re_path(r'^(?:api/)?admin/photos' + OPT, p.admin_photos),
    re_path(r'^(?:api/)?admin/owners/(?P<id>[^/]+)' + OPT, p.admin_owner),
    re_path(r'^(?:api/)?admin/owners' + OPT, p.admin_owners),
    re_path(r'^(?:api/)?admin/registrations/(?P<id>[^/]+)/approve' + OPT, p.admin_registration_approve),
    re_path(r'^(?:api/)?admin/registrations/(?P<id>[^/]+)/reject' + OPT, p.admin_registration_reject),
    re_path(r'^(?:api/)?admin/registrations/(?P<id>[^/]+)/suspend' + OPT, p.admin_registration_suspend),
    re_path(r'^(?:api/)?admin/registrations/(?P<id>[^/]+)/request-info' + OPT, p.admin_registration_request_info),
    re_path(r'^(?:api/)?admin/registrations/(?P<id>[^/]+)/pending' + OPT, p.admin_registration_pending),
    re_path(r'^(?:api/)?admin/registrations' + OPT, p.admin_registrations),
    re_path(r'^(?:api/)?admin/audit-logs' + OPT, p.admin_audit_logs),
    re_path(r'^(?:api/)?admin/enquiries/(?P<id>[^/]+)' + OPT, vpp.admin_enquiry_detail),
    re_path(r'^(?:api/)?admin/enquiries' + OPT, p.admin_enquiries),
    re_path(r'^(?:api/)?super-admin/impersonate/exit' + OPT, vpp.sa_impersonate_exit),
    re_path(r'^(?:api/)?super-admin/impersonate' + OPT, vpp.sa_impersonate_candidates),
    re_path(r'^(?:api/)?super-admin/videos' + OPT, vpp.sa_videos_view),
    re_path(r'^(?:api/)?super-admin/admission-dates' + OPT, vpp.sa_admission_dates_view),
    re_path(r'^(?:api/)?super-admin/results' + OPT, vpp.owner_results_view),
    re_path(r'^(?:api/)?super-admin/media-extras' + OPT, vpp.owner_media_extras_view),

    # --- Dynamic Landing Pages CMS (DB-backed via SiteSetting) ---
    re_path(r'^(?:api/)?landing-pages/resolve' + OPT, vcms.resolve_landing_page),
    re_path(r'^(?:api/)?landing-pages/by-url' + OPT, vcms.resolve_landing_page),
    re_path(r'^(?:api/)?landing-pages/shared-below' + OPT, vcms.shared_below_public),
    re_path(r'^(?:api/)?admin/landing-pages/shared-below' + OPT, vcms.admin_shared_below),
    re_path(r'^(?:api/)?admin/landing-pages/faqs' + OPT, vcms.admin_landing_faqs),
    re_path(r'^(?:api/)?admin/landing-pages/schools-picker' + OPT, vcms.admin_schools_picker),
    re_path(r'^(?:api/)?admin/landing-pages/blogs-picker' + OPT, vcms.admin_blogs_picker),
    re_path(r'^(?:api/)?admin/landing-pages/filter-preview' + OPT, vcms.admin_filter_preview),
    re_path(r'^(?:api/)?admin/landing-pages/templates/apply' + OPT, vcms.admin_apply_template),
    re_path(r'^(?:api/)?admin/landing-pages/templates/(?P<tpl_id>[^/]+)' + OPT, vcms.admin_template_detail),
    re_path(r'^(?:api/)?admin/landing-pages/templates' + OPT, vcms.admin_templates),
    re_path(r'^(?:api/)?admin/landing-pages/groups/(?P<group_id>[^/]+)' + OPT, vcms.admin_group_detail),
    re_path(r'^(?:api/)?admin/landing-pages/groups' + OPT, vcms.admin_groups),
    re_path(r'^(?:api/)?admin/landing-pages/restore-version' + OPT, vcms.admin_restore_version),
    re_path(r'^(?:api/)?admin/landing-pages/(?P<page_id>[^/]+)' + OPT, vcms.admin_landing_page_detail),
    re_path(r'^(?:api/)?admin/landing-pages' + OPT, vcms.admin_landing_pages),

    # --- Super Admin Blog System (Chunks 107-113 + Public Read-Only Blog API) ---
    re_path(r'^(?:api/)?blogs/(?P<slug>[^/]+)' + OPT, vblog.public_blog_detail),
    re_path(r'^(?:api/)?blogs' + OPT, vblog.public_blogs_list),
    re_path(r'^(?:api/)?admin/blogs/bulk' + OPT, vblog.admin_blogs_bulk),
    re_path(r'^(?:api/)?admin/blogs/undo-bulk' + OPT, vblog.admin_blogs_undo_bulk),
    re_path(r'^(?:api/)?admin/blogs/import' + OPT, vblog.admin_blogs_import),
    re_path(r'^(?:api/)?admin/blogs/taxonomies' + OPT, vblog.admin_blog_taxonomies),
    re_path(r'^(?:api/)?admin/blogs/run-scheduler' + OPT, vblog.admin_blogs_run_scheduler),
    re_path(r'^(?:api/)?admin/blogs/revisions/purge' + OPT, vblog.admin_blog_revisions_purge),
    re_path(r'^(?:api/)?admin/blogs/revisions/(?P<rev_id>[^/]+)/restore' + OPT, vblog.admin_blog_revision_restore),
    re_path(r'^(?:api/)?admin/blogs/images/(?P<img_id>[^/]+)' + OPT, vblog.admin_blog_image_detail),
    re_path(r'^(?:api/)?admin/blogs/images' + OPT, vblog.admin_blog_images),
    re_path(r'^(?:api/)?admin/blogs/(?P<post_id>[^/]+)/(?P<action>duplicate|trash|restore|dates)' + OPT, vblog.admin_blog_action),
    re_path(r'^(?:api/)?admin/blogs/(?P<post_id>[^/]+)' + OPT, vblog.admin_blog_detail),
    re_path(r'^(?:api/)?admin/blogs' + OPT, vblog.admin_blogs),

    # --- Site Extras: Home FAQs, Configurable Review Categories & Custom 6 Related Schools ---
    re_path(r'^(?:api/)?site/faqs' + OPT, vext.public_site_faqs),
    re_path(r'^(?:api/)?admin/site/faqs' + OPT, vext.admin_site_faqs),
    re_path(r'^(?:api/)?site/review-categories' + OPT, vext.public_review_categories),
    re_path(r'^(?:api/)?admin/site/review-categories' + OPT, vext.admin_review_categories),
    re_path(r'^(?:api/)?site/media' + OPT, vext.public_site_media),
    re_path(r'^(?:api/)?admin/site/media' + OPT, vext.admin_site_media),
    re_path(r'^(?:api/)?site/careers' + OPT, vext.public_site_careers),
    re_path(r'^(?:api/)?admin/site/careers' + OPT, vext.admin_site_careers),
    re_path(r'^(?:api/)?careers/apply' + OPT, vext.public_careers_apply),
    re_path(r'^(?:api/)?admin/schools/(?P<school_id>[^/]+)/related-picks' + OPT, vext.admin_school_related_picks),
    re_path(r'^(?:api/)?schools/(?P<school_id>[^/]+)/related-picks' + OPT, vext.public_school_related_picks),

    # --- /api/schools/:idOrSlug/{profile,reviews,facilities,photos} must come before /api/schools/:idOrSlug ---
    re_path(r'^(?:api/)?schools/scope' + OPT, vscope.scope_view),   # MUST stay above api/schools/<key>
    re_path(r'^(?:api/)?schools/(?P<key>[^/]+)/view' + OPT, views.school_view),
    re_path(r'^(?:api/)?schools/(?P<key>[^/]+)/profile' + OPT, views.school_profile),
    re_path(r'^(?:api/)?seo/sitemap' + OPT, views_seo.seo_sitemap),
    re_path(r'^(?:api/)?seo/scopes' + OPT, vscope.seo_scopes_view),
    re_path(r'^(?:api/)?search/suggest' + OPT, views_search.suggest),      # smart search box
    re_path(r'^(?:api/)?schools/seo-digest' + OPT, views_search.seo_digest),  # live SEO tables, highlights & scoped reviews
    re_path(r'^(?:api/)?schools/location-facets' + OPT, views_search.location_facets),
    re_path(r'^(?:api/)?schools/home-showcase' + OPT, views.schools_home_showcase),
    re_path(r'^(?:api/)?schools/browse' + OPT, views_search.browse),       # paginated listing (MUST stay above api/schools/<key>)
    re_path(r'^(?:api/)?boarding-schools/affiliated-summary' + OPT, views_search.affiliated_summary),
    re_path(r'^(?:api/)?schools/affiliated-summary' + OPT, views_search.affiliated_summary),
    re_path(r'^(?:api/)?schools/(?P<key>[^/]+)/seo' + OPT, views_seo.school_seo),
    re_path(r'^(?:api/)?schools/(?P<key>[^/]+)/reviews' + OPT, views.school_reviews),
    re_path(r'^(?:api/)?schools/(?P<key>[^/]+)/facilities' + OPT, views.school_facilities),
    re_path(r'^(?:api/)?schools/(?P<key>[^/]+)/photos' + OPT, views.school_photos),
    re_path(r'^(?:api/)?home-sections' + OPT, views.home_sections),
    re_path(r'^(?:api/)?schools' + OPT, views.schools_list),
    re_path(r'^(?:api/)?schools/(?P<key>[^/]+)' + OPT, views.school_detail),

    # --- flat collections ---
    re_path(r'^(?:api/)?reviews' + OPT, views.reviews_list),
    re_path(r'^(?:api/)?reviews/(?P<pk>[^/]+)' + OPT, views.review_detail),
    re_path(r'^(?:api/)?facilities' + OPT, views.facilities_list),
    re_path(r'^(?:api/)?facilities/(?P<pk>[^/]+)' + OPT, views.facility_detail),
    re_path(r'^(?:api/)?photos' + OPT, views.photos_list),
    re_path(r'^(?:api/)?photos/(?P<pk>[^/]+)' + OPT, views.photo_detail),

    # ---- extended super-admin parity modules (Boarding / Day / Play) ----
    re_path(r'^(?:api/)?super-admin/staff/(?P<id>[^/]+)' + OPT, sa_ext.sa_staff_detail),
    re_path(r'^(?:api/)?super-admin/staff' + OPT, sa_ext.sa_staff_list),
    re_path(r'^(?:api/)?super-admin/bdm-leads/(?P<id>[^/]+)' + OPT, sa_ext.sa_bdm_lead_detail),
    re_path(r'^(?:api/)?super-admin/bdm-leads' + OPT, sa_ext.sa_bdm_leads),
    re_path(r'^(?:api/)?super-admin/counsellor-leads/(?P<id>[^/]+)' + OPT, sa_ext.sa_counsellor_lead_detail),
    re_path(r'^(?:api/)?super-admin/counsellor-leads' + OPT, sa_ext.sa_counsellor_leads),
    re_path(r'^(?:api/)?super-admin/rank-schools' + OPT, sa_ext.sa_rank_schools),
    re_path(r'^(?:api/)?super-admin/schools-all/(?P<id>[0-9]+)/action' + OPT, sa_ext.sa_school_all_action),
    re_path(r'^(?:api/)?super-admin/schools-all' + OPT, sa_ext.sa_schools_all),
    re_path(r'^(?:api/)?super-admin/review-queue' + OPT, sa_ext.sa_review_queue),
    re_path(r'^(?:api/)?admin/schools/(?P<id>[0-9]+)/revert-edits' + OPT, sa_ext.sa_revert_school_edits),
    re_path(r'^(?:api/)?super-admin/notifications-all/(?P<id>[^/]+)' + OPT, sa_ext.sa_notification_detail),
    re_path(r'^(?:api/)?super-admin/notifications-all' + OPT, sa_ext.sa_notifications_all),
    re_path(r'^(?:api/)?notifications/test-bell' + OPT, sa_ext.test_bell_notification),
    re_path(r'^(?:api/)?super-admin/seo-health' + OPT, sa_ext.sa_seo_health),
    re_path(r'^(?:api/)?super-admin/export-sql' + OPT, sa_ext.sa_export_sql),
    re_path(r'^(?:api/)?super-admin/audit/clear' + OPT, sa_ext.sa_audit_clear),
    re_path(r'^(?:api/)?super-admin/email-templates/bulk-action' + OPT, sa_ext.sa_email_template_bulk_action),
    re_path(r'^(?:api/)?super-admin/email-templates/audience-preview' + OPT, sa_ext.sa_email_audience_preview),
    re_path(r'^(?:api/)?super-admin/email-templates/(?P<id>[^/]+)/bulk-send' + OPT, sa_ext.sa_email_template_bulk_send),
    re_path(r'^(?:api/)?super-admin/email-controls' + OPT, sa_ext.sa_email_controls),
    re_path(r'^(?:api/)?super-admin/email-smtp/test' + OPT, sa_ext.sa_email_smtp_test),
    re_path(r'^(?:api/)?super-admin/email-dns-check' + OPT, eiv.sa_email_dns_check),
    re_path(r'^(?:api/)?super-admin/email-direct-send' + OPT, eiv.sa_email_direct_send),
    re_path(r'^(?:api/)?super-admin/email-inbox-preview' + OPT, eiv.sa_email_inbox_preview),
    re_path(r'^(?:api/)?super-admin/email-db-cleanup' + OPT, eiv.sa_email_db_cleanup),
    re_path(r'^(?:api/)?super-admin/email-channels/test' + OPT, eiv.sa_email_channel_test),
    re_path(r'^(?:api/)?super-admin/email-channels' + OPT, eiv.sa_email_channels),
    re_path(r'^(?:api/)?super-admin/email-templates/(?P<id>[^/]+)/(?P<action>duplicate|archive|restore|test-send|toggle)' + OPT, sa_ext.sa_email_template_action),
    re_path(r'^(?:api/)?super-admin/email-templates/(?P<id>[^/]+)' + OPT, sa_ext.sa_email_template_detail),
    re_path(r'^(?:api/)?super-admin/email-templates' + OPT, sa_ext.sa_email_templates),
    re_path(r'^(?:api/)?super-admin/email-logs/(?P<id>[A-Za-z0-9_-]+)/retry' + OPT, sa_ext.sa_email_log_retry),
    re_path(r'^(?:api/)?super-admin/email-logs' + OPT, sa_ext.sa_email_logs),
    re_path(r'^(?:api/)?super-admin/site-brand' + OPT, sa_ext.sa_site_brand),
    re_path(r'^(?:api/)?site-brand' + OPT, sa_ext.public_site_brand),
    re_path(r'^(?:api/)?super-admin/listing-guide-config' + OPT, sa_ext.sa_listing_guide_config),
    re_path(r'^(?:api/)?listing-guide-config' + OPT, sa_ext.public_listing_guide_config),
    re_path(r'^(?:api/)?super-admin/homepage-editorial' + OPT, sa_ext.sa_homepage_editorial),
    re_path(r'^(?:api/)?site/homepage-editorial' + OPT, sa_ext.public_homepage_editorial),
    re_path(r'^(?:api/)?contact' + OPT, sa_ext.public_category_contact),
    re_path(r'^(?:api/)?admin/category-contacts/(?P<id>[^/]+)/visibility' + OPT, sa_ext.admin_category_contact_visibility),
    re_path(r'^(?:api/)?admin/category-contacts/(?P<id>[^/]+)' + OPT, sa_ext.admin_category_contact_detail),
    re_path(r'^(?:api/)?admin/category-contacts' + OPT, sa_ext.admin_category_contacts),
    re_path(r'^(?:api/)?admin/settings/contacts' + OPT, sa_ext.admin_settings_contacts),
    re_path(r'^(?:api/)?super-admin/legal-pages' + OPT, sa_ext.sa_legal_pages),
    re_path(r'^(?:api/)?super-admin/display-counts' + OPT, sa_ext.sa_display_counts),
    re_path(r'^(?:api/)?super-admin/top-schools' + OPT, sa_ext.sa_top_schools_lists),
    re_path(r'^(?:api/)?top-schools' + OPT, sa_ext.public_top_schools_lists),
    re_path(r'^(?:api/)?super-admin/ranking-system' + OPT, sa_ext.sa_ranking_system),
    re_path(r'^(?:api/)?ranking-system' + OPT, sa_ext.public_ranking_system),
    re_path(r'^(?:api/)?super-admin/fee-tiers' + OPT, sa_ext.sa_fee_tiers),
    re_path(r'^(?:api/)?super-admin/notification-settings' + OPT, otpa.sa_notification_settings),
    re_path(r'^(?:api/)?otp-change-requests/(?P<id>[0-9]+)/verify-otp' + OPT, otpa.otp_change_verify),
    re_path(r'^(?:api/)?otp-change-requests/(?P<id>[0-9]+)/resend-otp' + OPT, otpa.otp_change_resend),
    re_path(r'^(?:api/)?otp-change-requests/(?P<id>[0-9]+)/decide' + OPT, otpa.otp_change_decide),
    re_path(r'^(?:api/)?otp-change-requests' + OPT, otpa.otp_change_requests),
    re_path(r'^(?:api/)?page-config/(?P<page>[^/]+)' + OPT, sa_ext.public_page_config),
    re_path(r'^(?:api/)?page-config' + OPT, sa_ext.public_page_config),
    re_path(r'^(?:api/)?legal-pages' + OPT, sa_ext.public_legal_pages),
    re_path(r'^(?:api/)?super-admin/change-history/(?P<id>[A-Za-z0-9_-]+)/revert' + OPT, px.sa_change_history_revert),
    re_path(r'^(?:api/)?super-admin/change-history' + OPT, px.sa_change_history),
    re_path(r'^(?:api/)?(?:super-admin/|owner/)?payment-gateways/checkout-mode' + OPT, px.payment_gateway_checkout_mode),
    re_path(r'^(?:api/)?(?:super-admin/|owner/)?payment-gateways/(?P<id>[A-Za-z0-9_-]+)/set-default' + OPT, px.payment_gateway_set_default),
    re_path(r'^(?:api/)?(?:super-admin/|owner/)?payment-gateways/(?P<id>[A-Za-z0-9_-]+)/toggle' + OPT, px.payment_gateway_toggle),
    re_path(r'^(?:api/)?(?:super-admin/|owner/)?payment-gateways/(?P<id>[A-Za-z0-9_-]+)/validate' + OPT, px.payment_gateway_validate),
    re_path(r'^(?:api/)?(?:super-admin/|owner/)?payment-gateways/(?P<id>[A-Za-z0-9_-]+)' + OPT, px.payment_gateway_detail),
    re_path(r'^(?:api/)?(?:super-admin/|owner/)?payment-gateways' + OPT, px.payment_gateways),
]

from django.conf import settings as _dj_settings
from django.views.static import serve as _static_serve
urlpatterns += [
    re_path(r'^media/schools_extracted/(?P<path>.*)$', _static_serve, {'document_root': str(_dj_settings.MEDIA_ROOT / 'schools_extracted')}),
    re_path(r'^media/schools/(?P<path>.*)$', _static_serve, {'document_root': str(_dj_settings.MEDIA_ROOT / 'schools')}),
    re_path(r'^media/blogs/(?P<path>.*)$', _static_serve, {'document_root': str(_dj_settings.MEDIA_ROOT / 'blogs')}),
    re_path(r'^media/uploads/(?P<path>.*)$', _static_serve, {'document_root': str(_dj_settings.MEDIA_ROOT / 'uploads')}),
]
