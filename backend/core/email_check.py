import dns.exception
import dns.resolver

DISPOSABLE = {
    "mailinator.com", "guerrillamail.com", "guerrillamail.net", "guerrillamailblock.com", "sharklasers.com", "grr.la", "spam4.me", "10minutemail.com", "10minutemail.net",
    "tempmail.com", "temp-mail.org", "tempmail.net", "tempail.com", "tempinbox.com", "yopmail.com", "yopmail.net", "trashmail.com", "trashmail.net", "getnada.com",
    "dispostable.com", "maildrop.cc", "throwawaymail.com", "fakeinbox.com", "mintemail.com", "mohmal.com", "emailondeck.com", "burnermail.io", "mailnesia.com",
    "moakt.com", "discard.email", "tmpmail.org", "mytemp.email", "mailcatch.com", "spamgourmet.com", "getairmail.com", "fakemail.net", "inboxkitten.com",
}


def check_email_domain(email: str) -> tuple[bool, str]:
    """Can this address receive mail at all? MX first, then A/AAAA. DNS trouble on our side never blocks a real person."""
    domain = email.split("@")[-1].lower() if "@" in email else ""
    if not domain or "." not in domain:
        return False, "Enter a valid email address"
    if domain in DISPOSABLE:
        return False, "Temporary or disposable email addresses are not allowed. Please use your real email."
    dead = (False, f'We could not find a mail server for "{domain}". Please check the spelling.')
    res = dns.resolver.Resolver()
    res.lifetime = res.timeout = 4
    try:
        if any(str(r.exchange) != "." for r in res.resolve(domain, "MX")):
            return True, ""
    except (dns.resolver.NXDOMAIN, dns.resolver.NoAnswer):
        pass
    except dns.exception.DNSException:
        return True, ""
    for rtype in ("A", "AAAA"):
        try:
            if list(res.resolve(domain, rtype)):
                return True, ""
        except dns.exception.DNSException:
            continue
    return dead
