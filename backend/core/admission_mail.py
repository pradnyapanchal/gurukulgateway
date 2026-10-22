"""Admission e-mails with ALL the details: one to the parent/student, one to the school (owner + school address), one to the site admins.
Plus in-app notifications. Nothing here raises: a mail outage never undoes an application or a payment."""
from . import conf
from .notify import admin_emails, label, notify, notify_admins, owner_recipients, try_send

FE = conf.FRONTEND_URL.rstrip('/')
FOOT = '\n\n- GurukulGateway'


def _docs(a) -> str:
    kinds = [f.kind.replace('_', ' ') for f in a.files.all()]
    return ', '.join(kinds) if kinds else 'none uploaded yet'


def admission_details(a) -> str:
    s = a.school
    return (f'Reference: {a.reference}\n'
            f'School: {label(s)}, {s.state}\n'
            f'Class applying for: {a.class_applying} (session {a.session or "-"})\n'
            f'Application status: {a.status.replace("_", " ")}\n'
            f'\nSTUDENT\nName: {a.student_name}\nDate of birth: {a.dob:%d %b %Y}\nGender: {a.gender}\nPrevious school: {a.previous_school or "-"}\n'
            f'\nPARENT / GUARDIAN\nName: {a.guardian_name} ({a.relation})\nPhone: {a.phone}\nEmail: {a.email}\nAddress: {a.address}\n'
            f'\nMessage to the school: {a.message or "-"}\n'
            f'Documents: {_docs(a)}\n'
            f'\nApplication fee: Rs {a.fee_amount}  |  Payment: {a.payment_status.replace("_", " ")}'
            + (f' on {a.paid_at:%d %b %Y %H:%M}' if a.paid_at else '')
            + f'\nApplied on: {a.created_at:%d %b %Y %H:%M}')


def payment_details(a, p) -> str:
    return (f'PAYMENT RECEIPT\nReceipt no: {p.receipt_no}\nTransaction id: {p.transaction_id}\nAmount paid: Rs {p.amount}\nMethod: {p.method.upper()}\n'
            f'Status: {p.status}\nPaid on: {p.paid_at:%d %b %Y %H:%M}\nPaid for: admission application fee')


def _recipients(a) -> tuple[list[str], list[str], list[str]]:
    parent = [a.email] if a.email else []
    if a.applicant.email and a.applicant.email not in parent:
        parent.append(a.applicant.email)
    return parent, owner_recipients(a.school), admin_emails()


def send_application_mails(a) -> None:
    """After a parent submits an application."""
    parent, school, admins = _recipients(a)
    body = admission_details(a)
    track = f'{FE}/admissions/track/{a.slug}'
    for to in parent:
        try_send(to, f'Application received: {a.student_name} ({a.reference})',
                 f'Hello {a.guardian_name},\n\nWe received the admission application for {a.student_name}. Keep this email: it has everything you submitted.\n\n{body}'
                 f'\n\nNext: upload the required documents and pay the application fee, then the school reviews it and we email you the decision.\n'
                 f'Track it any time: {track}{FOOT}')
    for to in school:
        try_send(to, f'New admission application: {a.student_name} ({a.class_applying}) - {a.reference}',
                 f'A parent applied to {label(a.school)}.\n\n{body}\n\nReview it in your owner panel: {FE}/owner/admissions{FOOT}')
    for to in admins:
        try_send(to, f'[Admin] New admission: {a.student_name} -> {a.school.name} ({a.reference})',
                 f'A new admission application was submitted.\n\n{body}\n\nParent account: {a.applicant.first_name} {a.applicant.last_name} <{a.applicant.email}>\n'
                 f'See all admissions: http://localhost:8000/admin/core/admission/{FOOT}')
    notify(a.applicant_id, 'admission.submitted', 'Application submitted', f'{a.student_name} · {label(a.school)} · {a.reference}', '/account/applications')
    if a.school.owner_id:
        notify(a.school.owner_id, 'admission.new', 'New admission application', f'{a.student_name} · class {a.class_applying} · {a.reference}', '/owner/admissions')
    notify_admins('admission.new', 'New admission application', f'{a.student_name} → {a.school.name} · {a.reference}', '/admin/core/admission/')


def send_payment_mails(a, p) -> None:
    """After the application fee is paid: receipt + the full admission details to parent, school and admins."""
    parent, school, admins = _recipients(a)
    receipt, body = payment_details(a, p), admission_details(a)
    track = f'{FE}/admissions/track/{a.slug}'
    for to in parent:
        try_send(to, f'Payment received: Rs {p.amount} - receipt {p.receipt_no} ({a.reference})',
                 f'Hello {a.guardian_name},\n\nThank you. We received the application fee for {a.student_name}.\n\n{receipt}\n\n--- YOUR APPLICATION ---\n{body}\n\n'
                 f'Track it: {track}{FOOT}')
    for to in school:
        try_send(to, f'Application fee paid: {a.student_name} ({a.reference})',
                 f'The application fee was paid.\n\n{receipt}\n\n--- APPLICATION ---\n{body}\n\nOwner panel: {FE}/owner/admissions{FOOT}')
    for to in admins:
        try_send(to, f'[Admin] Payment received Rs {p.amount}: {a.student_name} -> {a.school.name} ({p.receipt_no})',
                 f'{receipt}\n\n--- APPLICATION ---\n{body}\n\nPayer: {a.applicant.first_name} {a.applicant.last_name} <{a.applicant.email}>{FOOT}')
    notify(a.applicant_id, 'admission.paid', 'Payment successful', f'Rs {p.amount} · {a.student_name} · receipt {p.receipt_no}', '/account/applications')
    if a.school.owner_id:
        notify(a.school.owner_id, 'admission.paid', 'Application fee paid', f'{a.student_name} · {a.reference} · Rs {p.amount}', '/owner/admissions')
    notify_admins('admission.paid', 'Admission fee paid', f'Rs {p.amount} · {a.student_name} → {a.school.name} · {p.receipt_no}', '/admin/core/payment/')


def send_decision_mails(a) -> None:
    """After the school accepts / rejects / reviews: parent gets the decision, admins get a copy."""
    words = {'under_review': 'is now under review', 'accepted': 'was ACCEPTED', 'rejected': 'was not accepted'}.get(a.status, f'is now {a.status}')
    note = f'\n\nNote from the school: {a.review_note}' if a.review_note else ''
    body = admission_details(a)
    for to in _recipients(a)[0]:
        try_send(to, f'Admission update: {a.student_name} at {a.school.name} ({a.reference})',
                 f'The application for {a.student_name} at {label(a.school)} {words}.{note}\n\n{body}\n\nDetails: {FE}/account/applications{FOOT}')
    for to in admin_emails():
        try_send(to, f'[Admin] Admission {a.status.replace("_", " ")}: {a.student_name} ({a.reference})', f'The school updated an application: {words}.{note}\n\n{body}{FOOT}')
    notify(a.applicant_id, f'admission.{a.status}', f'Application {a.status.replace("_", " ")}', f'{a.student_name} · {label(a.school)}', '/account/applications')
