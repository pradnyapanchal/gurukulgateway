"""Provider-agnostic payment adapters for Razorpay, Instamojo (with Private Salt), PayU (with Salt), Cashfree, Stripe & Direct UPI."""
import base64
import hashlib
import hmac
import json
import re
import urllib.error
import urllib.parse
import urllib.request


SUPPORTED_PROVIDERS = ('razorpay', 'instamojo', 'payu', 'cashfree', 'stripe', 'upi')


def normalize_provider(raw: str) -> str:
    p = (raw or '').strip().lower()
    if p == 'upi_manual':
        return 'upi'
    return p


def _http_json(url: str, *, method: str = 'GET', headers: dict | None = None, data: bytes | None = None, timeout: int = 12):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode('utf-8', errors='ignore')
            return resp.status, json.loads(raw or '{}'), ''
    except urllib.error.HTTPError as he:
        err_raw = he.read().decode('utf-8', errors='ignore')
        try:
            err_json = json.loads(err_raw)
        except Exception:
            err_json = {'raw': err_raw[:300]}
        return he.code, err_json, err_raw[:300]
    except Exception as exc:
        return 0, {}, str(exc)[:300]


def validate_credentials(
    provider: str,
    key_id: str,
    key_secret: str,
    salt: str = '',
    upi_id: str = '',
    is_sandbox: bool = True,
) -> tuple[bool, str]:
    gw = normalize_provider(provider)
    kid = (key_id or '').strip()
    ksec = (key_secret or '').strip()
    slt = (salt or '').strip()
    upi = (upi_id or '').strip()

    if gw == 'razorpay':
        if not kid or not ksec:
            return False, 'Razorpay requires both Key ID and Key Secret.'
        if is_sandbox and not kid.startswith('rzp_test_'):
            return False, 'Razorpay Sandbox Key ID must start with "rzp_test_".'
        if not is_sandbox and not kid.startswith('rzp_live_'):
            return False, 'Razorpay Live Key ID must start with "rzp_live_".'
    elif gw == 'instamojo':
        if not kid or not ksec:
            return False, 'Instamojo requires API Key (X-Api-Key) and Auth Token (X-Auth-Token).'
        if not slt:
            return False, 'Instamojo requires Private Salt for callback & webhook verification.'
    elif gw == 'payu':
        if not kid or not (slt or ksec):
            return False, 'PayU requires Merchant Key and Merchant Salt.'
    elif gw == 'cashfree':
        if not kid or not ksec:
            return False, 'Cashfree requires App ID (x-client-id) and Secret Key (x-client-secret).'
    elif gw == 'stripe':
        if not kid or not ksec:
            return False, 'Stripe requires Publishable Key and Secret Key.'
        if not (kid.startswith('pk_test_') or kid.startswith('pk_live_')):
            return False, 'Stripe Publishable Key must start with "pk_test_" or "pk_live_".'
    elif gw == 'upi':
        if not upi or not re.match(r'^[\w.\-]+@[\w.\-]+$', upi):
            return False, 'Valid UPI ID (e.g. admissions@icici) is required.'
    else:
        return False, f'Unsupported payment gateway "{provider}".'
    return True, 'Credentials validated.'


def test_gateway_connection(gw) -> tuple[bool, str]:
    """Perform format validation plus a non-destructive live/sandbox API check where supported."""
    provider = normalize_provider(getattr(gw, 'gateway', ''))
    kid = getattr(gw, 'key_id', '') or ''
    ksec = getattr(gw, 'key_secret', '') or ''
    salt = getattr(gw, 'salt', '') or ''
    upi = getattr(gw, 'upi_id', '') or ''
    sandbox = bool(getattr(gw, 'is_sandbox', True))

    ok, msg = validate_credentials(provider, kid, ksec, salt, upi, sandbox)
    if not ok:
        return False, msg

    if provider == 'razorpay':
        auth = base64.b64encode(f'{kid}:{ksec}'.encode()).decode()
        code, _, err = _http_json('https://api.razorpay.com/v1/orders?count=1', headers={'Authorization': f'Basic {auth}'}, timeout=10)
        if code in (200, 201):
            return True, 'Razorpay API connection verified.'
        if code == 401:
            return False, 'Razorpay rejected Key ID / Key Secret (401 Unauthorized).'
        return False, f'Razorpay check returned HTTP {code}: {err}'

    if provider == 'instamojo':
        base = 'https://test.instamojo.com' if sandbox else 'https://www.instamojo.com'
        code, _, err = _http_json(
            f'{base}/api/1.1/payment-requests/',
            headers={'X-Api-Key': kid, 'X-Auth-Token': ksec},
            timeout=10,
        )
        if code == 200:
            return True, f'Instamojo {"Sandbox" if sandbox else "Live"} API + Salt ready.'
        if code in (401, 403):
            return False, 'Instamojo rejected API Key / Auth Token.'
        return False, f'Instamojo check returned HTTP {code}: {err}'

    if provider == 'stripe':
        auth = base64.b64encode(f'{ksec}:'.encode()).decode()
        code, _, err = _http_json('https://api.stripe.com/v1/balance', headers={'Authorization': f'Basic {auth}'}, timeout=10)
        if code == 200:
            return True, 'Stripe Secret Key verified.'
        if code == 401:
            return False, 'Stripe rejected Secret Key (401 Unauthorized).'
        return False, f'Stripe check returned HTTP {code}: {err}'

    if provider == 'cashfree':
        base = 'https://sandbox.cashfree.com/pg' if sandbox else 'https://api.cashfree.com/pg'
        code, _, err = _http_json(
            f'{base}/orders/aq_gg_ping_0',
            headers={'x-client-id': kid, 'x-client-secret': ksec, 'x-api-version': '2023-08-01'},
            timeout=10,
        )
        if code in (200, 404):
            return True, f'Cashfree {"Sandbox" if sandbox else "Live"} credentials verified.'
        if code in (401, 403):
            return False, 'Cashfree rejected App ID / Secret Key.'
        return False, f'Cashfree check returned HTTP {code}: {err}'

    if provider == 'payu':
        return True, f'PayU {"Sandbox" if sandbox else "Live"} Key & Salt format verified.'

    if provider == 'upi':
        return True, f'Direct UPI ID "{upi}" verified.'

    return False, 'Unsupported gateway.'


def compute_payu_request_hash(key: str, txnid: str, amount_str: str, productinfo: str, firstname: str, email: str, salt: str) -> str:
    raw = f'{key}|{txnid}|{amount_str}|{productinfo}|{firstname}|{email}|||||||||||{salt}'
    return hashlib.sha512(raw.encode('utf-8')).hexdigest()


def verify_payu_response_hash(
    key: str,
    txnid: str,
    amount_str: str,
    productinfo: str,
    firstname: str,
    email: str,
    status_val: str,
    salt: str,
    received_hash: str,
    additional_charges: str = '',
) -> bool:
    if not received_hash or not salt:
        return False
    base = f'{salt}|{status_val}|||||||||||{email}|{firstname}|{productinfo}|{amount_str}|{txnid}|{key}'
    if additional_charges:
        base = f'{additional_charges}|{base}'
    expected = hashlib.sha512(base.encode('utf-8')).hexdigest()
    return hmac.compare_digest(expected.lower(), received_hash.strip().lower())


def verify_instamojo_mac(payload: dict, salt: str) -> bool:
    mac = str(payload.get('mac') or '').strip().lower()
    if not mac or not salt:
        return False
    fields = {str(k): str(v) for k, v in payload.items() if str(k) != 'mac' and v is not None}
    sorted_keys = sorted(fields.keys(), key=lambda x: x.lower())
    message = '|'.join(fields[k] for k in sorted_keys)
    expected = hmac.new(salt.encode('utf-8'), message.encode('utf-8'), hashlib.sha1).hexdigest().lower()
    return hmac.compare_digest(expected, mac)


def create_provider_checkout(
    gw,
    *,
    order_ref: str,
    amount_inr: float,
    payer_name: str,
    payer_email: str,
    payer_phone: str,
    purpose: str,
    return_url: str,
    webhook_url: str = '',
    brand_name: str = 'Portal',
) -> tuple[dict | None, str]:
    provider = normalize_provider(getattr(gw, 'gateway', ''))
    kid = (getattr(gw, 'key_id', '') or '').strip()
    ksec = (getattr(gw, 'key_secret', '') or '').strip()
    salt = (getattr(gw, 'salt', '') or ksec).strip()
    upi = (getattr(gw, 'upi_id', '') or '').strip()
    sandbox = bool(getattr(gw, 'is_sandbox', True))

    amount_clean = max(1, int(round(float(amount_inr))))
    amount_decimal = f'{float(amount_inr):.2f}'
    name_clean = (payer_name or 'Customer').strip()[:80]
    email_clean = (payer_email or 'billing@example.com').strip()[:120]
    phone_clean = re.sub(r'\D', '', payer_phone or '')[-10:] or '9999999999'

    if provider == 'razorpay':
        auth = base64.b64encode(f'{kid}:{ksec}'.encode()).decode()
        body = json.dumps({
            'amount': amount_clean * 100,
            'currency': 'INR',
            'receipt': order_ref[:40],
            'notes': {'purpose': purpose[:120], 'payer_email': email_clean},
        }).encode()
        code, data, err = _http_json(
            'https://api.razorpay.com/v1/orders',
            method='POST',
            headers={'Authorization': f'Basic {auth}', 'Content-Type': 'application/json'},
            data=body,
        )
        if code not in (200, 201) or not data.get('id'):
            return None, f'Razorpay order creation failed: {err or data}'
        return {
            'mode': 'sdk',
            'provider': 'razorpay',
            'key_id': kid,
            'order_id': data['id'],
            'gateway_order_id': data['id'],
            'amount': amount_clean * 100,
            'amount_inr': amount_clean,
            'currency': 'INR',
            'prefill': {'name': name_clean, 'email': email_clean, 'contact': phone_clean},
        }, ''

    if provider == 'instamojo':
        base = 'https://test.instamojo.com' if sandbox else 'https://www.instamojo.com'
        form_data = urllib.parse.urlencode({
            'purpose': purpose[:30] or 'Portal Payment',
            'amount': amount_decimal,
            'buyer_name': name_clean,
            'email': email_clean,
            'phone': phone_clean,
            'redirect_url': return_url,
            **({'webhook': webhook_url} if webhook_url else {}),
            'send_email': 'False',
            'allow_repeated_payments': 'False',
        }).encode()
        code, data, err = _http_json(
            f'{base}/api/1.1/payment-requests/',
            method='POST',
            headers={'X-Api-Key': kid, 'X-Auth-Token': ksec, 'Content-Type': 'application/x-www-form-urlencoded'},
            data=form_data,
        )
        pr = data.get('payment_request') if isinstance(data, dict) else None
        if code not in (200, 201) or not pr or not pr.get('longurl'):
            return None, f'Instamojo request failed: {err or data}'
        return {
            'mode': 'redirect',
            'provider': 'instamojo',
            'redirect_url': pr['longurl'],
            'gateway_order_id': pr['id'],
            'amount_inr': amount_clean,
        }, ''

    if provider == 'payu':
        action_url = 'https://test.payu.in/_payment' if sandbox else 'https://secure.payu.in/_payment'
        productinfo = re.sub(r'[^A-Za-z0-9 _.-]', '', purpose or 'Payment')[:60] or 'Payment'
        hash_val = compute_payu_request_hash(kid, order_ref, amount_decimal, productinfo, name_clean, email_clean, salt)
        return {
            'mode': 'post_form',
            'provider': 'payu',
            'action_url': action_url,
            'gateway_order_id': order_ref,
            'amount_inr': amount_clean,
            'form_fields': {
                'key': kid,
                'txnid': order_ref,
                'amount': amount_decimal,
                'productinfo': productinfo,
                'firstname': name_clean,
                'email': email_clean,
                'phone': phone_clean,
                'surl': return_url,
                'furl': return_url,
                'hash': hash_val,
            },
        }, ''

    if provider == 'cashfree':
        base = 'https://sandbox.cashfree.com/pg' if sandbox else 'https://api.cashfree.com/pg'
        payload = json.dumps({
            'order_id': order_ref[:45],
            'order_amount': float(amount_decimal),
            'order_currency': 'INR',
            'customer_details': {
                'customer_id': re.sub(r'[^A-Za-z0-9_-]', '_', email_clean)[:45] or 'cust_1',
                'customer_name': name_clean,
                'customer_email': email_clean,
                'customer_phone': phone_clean,
            },
            'order_meta': {
                'return_url': return_url + ('&' if '?' in return_url else '?') + 'cf_order_id={order_id}',
                **({'notify_url': webhook_url} if webhook_url else {}),
            },
        }).encode()
        code, data, err = _http_json(
            f'{base}/orders',
            method='POST',
            headers={
                'x-client-id': kid,
                'x-client-secret': ksec,
                'x-api-version': '2023-08-01',
                'Content-Type': 'application/json',
            },
            data=payload,
        )
        if code not in (200, 201) or not data.get('payment_session_id'):
            return None, f'Cashfree order failed: {err or data}'
        hosted_url = data.get('payments', {}).get('url') or ''
        return {
            'mode': 'cashfree_sdk',
            'provider': 'cashfree',
            'payment_session_id': data['payment_session_id'],
            'redirect_url': hosted_url,
            'is_sandbox': sandbox,
            'gateway_order_id': data.get('order_id') or order_ref,
            'amount_inr': amount_clean,
        }, ''

    if provider == 'stripe':
        auth = base64.b64encode(f'{ksec}:'.encode()).decode()
        sep = '&' if '?' in return_url else '?'
        form = urllib.parse.urlencode({
            'mode': 'payment',
            'success_url': f'{return_url}{sep}stripe_session_id={{CHECKOUT_SESSION_ID}}',
            'cancel_url': f'{return_url}{sep}cancelled=1',
            'customer_email': email_clean,
            'line_items[0][price_data][currency]': 'inr',
            'line_items[0][price_data][product_data][name]': purpose[:80] or f'{brand_name} Payment',
            'line_items[0][price_data][unit_amount]': str(amount_clean * 100),
            'line_items[0][quantity]': '1',
            'client_reference_id': order_ref,
        }).encode()
        code, data, err = _http_json(
            'https://api.stripe.com/v1/checkout/sessions',
            method='POST',
            headers={'Authorization': f'Basic {auth}', 'Content-Type': 'application/x-www-form-urlencoded'},
            data=form,
        )
        if code not in (200, 201) or not data.get('url'):
            return None, f'Stripe session creation failed: {err or data}'
        return {
            'mode': 'redirect',
            'provider': 'stripe',
            'redirect_url': data['url'],
            'gateway_order_id': data['id'],
            'amount_inr': amount_clean,
        }, ''

    if provider == 'upi':
        payee = (getattr(gw, 'beneficiary_name', '') or getattr(gw, 'display_name', '') or brand_name).strip()[:50]
        upi_uri = (
            f'upi://pay?pa={urllib.parse.quote(upi)}'
            f'&pn={urllib.parse.quote(payee)}'
            f'&am={amount_decimal}&cu=INR'
            f'&tr={urllib.parse.quote(order_ref[:35])}'
            f'&tn={urllib.parse.quote(purpose[:40] or brand_name)}'
        )
        qr_url = f'https://api.qrserver.com/v1/create-qr-code/?size=240x240&data={urllib.parse.quote(upi_uri)}'
        return {
            'mode': 'upi_qr',
            'provider': 'upi',
            'upi_id': upi,
            'payee_name': payee,
            'upi_uri': upi_uri,
            'qr_url': qr_url,
            'gateway_order_id': order_ref,
            'amount_inr': amount_clean,
            'requires_manual_utr': True,
        }, ''

    return None, f'Unsupported provider "{provider}".'


def verify_provider_payment(gw, payload: dict) -> tuple[bool, str, str, str]:
    """
    Returns (is_verified_paid, status_label, external_txn_id, error_message).
    Manual UPI returns (False, 'pending', utr, '') because SA manual approval is required.
    """
    provider = normalize_provider(getattr(gw, 'gateway', ''))
    kid = (getattr(gw, 'key_id', '') or '').strip()
    ksec = (getattr(gw, 'key_secret', '') or '').strip()
    salt = (getattr(gw, 'salt', '') or ksec).strip()
    sandbox = bool(getattr(gw, 'is_sandbox', True))

    if provider == 'razorpay':
        oid = str(payload.get('razorpay_order_id') or '').strip()
        pid = str(payload.get('razorpay_payment_id') or '').strip()
        sig = str(payload.get('razorpay_signature') or '').strip()
        if not oid or not pid or not sig:
            return False, 'failed', pid or oid, 'Missing Razorpay verification parameters.'
        expected = hmac.new(ksec.encode('utf-8'), f'{oid}|{pid}'.encode('utf-8'), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, sig):
            return False, 'failed', pid, 'Razorpay HMAC-SHA256 signature verification failed.'
        return True, 'success', pid, ''

    if provider == 'instamojo':
        if payload.get('mac') and not verify_instamojo_mac(payload, salt):
            return False, 'failed', str(payload.get('payment_id') or ''), 'Instamojo MAC signature verification failed.'
        req_id = str(payload.get('payment_request_id') or payload.get('gateway_order_id') or '').strip()
        pid = str(payload.get('payment_id') or '').strip()
        if req_id:
            base = 'https://test.instamojo.com' if sandbox else 'https://www.instamojo.com'
            code, data, err = _http_json(
                f'{base}/api/1.1/payment-requests/{urllib.parse.quote(req_id)}/',
                headers={'X-Api-Key': kid, 'X-Auth-Token': ksec},
            )
            pr = data.get('payment_request') if isinstance(data, dict) else None
            if code == 200 and pr:
                if str(pr.get('status') or '').lower() == 'completed':
                    payments = pr.get('payments') or []
                    paid_pid = pid or (payments[0].get('payment_id') if payments else req_id)
                    return True, 'success', str(paid_pid), ''
                return False, 'failed', pid or req_id, f'Instamojo request status is "{pr.get("status")}".'
            if payload.get('mac') and str(payload.get('status') or '').lower() in ('credit', 'completed', 'paid'):
                return True, 'success', pid or req_id, ''
            return False, 'failed', pid or req_id, f'Instamojo verification failed: {err}'
        return False, 'failed', pid, 'Missing Instamojo payment_request_id.'

    if provider == 'payu':
        txnid = str(payload.get('txnid') or payload.get('gateway_order_id') or '').strip()
        status_val = str(payload.get('status') or '').strip().lower()
        amount_str = str(payload.get('amount') or '').strip()
        productinfo = str(payload.get('productinfo') or '').strip()
        firstname = str(payload.get('firstname') or '').strip()
        email = str(payload.get('email') or '').strip()
        recv_hash = str(payload.get('hash') or '').strip()
        add_charges = str(payload.get('additionalCharges') or '').strip()
        if not verify_payu_response_hash(kid, txnid, amount_str, productinfo, firstname, email, status_val, salt, recv_hash, add_charges):
            return False, 'failed', txnid, 'PayU SHA-512 reverse hash verification failed.'
        if status_val != 'success':
            return False, 'failed', txnid, f'PayU payment reported status "{status_val}".'
        return True, 'success', str(payload.get('mihpayid') or txnid), ''

    if provider == 'cashfree':
        oid = str(payload.get('cf_order_id') or payload.get('order_id') or payload.get('gateway_order_id') or '').strip()
        if not oid:
            return False, 'failed', '', 'Missing Cashfree order ID.'
        base = 'https://sandbox.cashfree.com/pg' if sandbox else 'https://api.cashfree.com/pg'
        code, data, err = _http_json(
            f'{base}/orders/{urllib.parse.quote(oid)}',
            headers={'x-client-id': kid, 'x-client-secret': ksec, 'x-api-version': '2023-08-01'},
        )
        if code == 200 and str(data.get('order_status') or '').upper() == 'PAID':
            return True, 'success', str(data.get('cf_order_id') or oid), ''
        return False, 'failed', oid, f'Cashfree payment not paid ({data.get("order_status") or err}).'

    if provider == 'stripe':
        sid = str(payload.get('stripe_session_id') or payload.get('gateway_order_id') or '').strip()
        if not sid:
            return False, 'failed', '', 'Missing Stripe session ID.'
        auth = base64.b64encode(f'{ksec}:'.encode()).decode()
        code, data, err = _http_json(
            f'https://api.stripe.com/v1/checkout/sessions/{urllib.parse.quote(sid)}',
            headers={'Authorization': f'Basic {auth}'},
        )
        if code == 200 and str(data.get('payment_status') or '').lower() == 'paid':
            return True, 'success', str(data.get('payment_intent') or sid), ''
        return False, 'failed', sid, f'Stripe session not paid ({data.get("payment_status") or err}).'

    if provider == 'upi':
        utr = re.sub(r'[^A-Za-z0-9-]', '', str(payload.get('utr_number') or payload.get('utr') or '').strip())
        if len(utr) < 6:
            return False, 'failed', '', 'Please enter a valid 6–24 character UPI UTR / Reference number.'
        return False, 'pending', utr, ''

    return False, 'failed', '', f'Unsupported provider "{provider}".'
