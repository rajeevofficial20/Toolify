import ipaddress
import re
import socket
import urllib.error
import urllib.parse
import urllib.request

USER_AGENT = 'Toolify-SEO-Inspector/1.0 (+https://toolify.example.com)'
MAX_HTML_BYTES = 2 * 1024 * 1024


def validate_public_url(url: str) -> str:
    parsed = urllib.parse.urlparse((url or '').strip())
    if parsed.scheme not in ('http', 'https') or not parsed.netloc:
        raise ValueError('URL must start with http:// or https:// and include a valid hostname.')
    host = parsed.hostname
    if not host or host.lower() in ('localhost', '127.0.0.1', '::1', '0.0.0.0'):
        raise ValueError('Access to local or loopback addresses is blocked for security.')
    try:
        ip = ipaddress.ip_address(socket.gethostbyname(host))
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            raise ValueError('Access to private network IP ranges is blocked.')
    except socket.gaierror:
        pass
    return parsed.geturl()


def fetch_html(url: str, timeout: int = 10) -> dict:
    safe_url = validate_public_url(url)
    req = urllib.request.Request(safe_url, headers={'User-Agent': USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read(MAX_HTML_BYTES)
        html = raw.decode('utf-8', errors='replace')
        return {
            'url': safe_url,
            'finalUrl': resp.geturl(),
            'status': resp.status,
            'contentType': resp.headers.get('Content-Type', ''),
            'html': html,
        }


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def trace_redirects(url: str, max_hops: int = 10, timeout: int = 8) -> dict:
    current = validate_public_url(url)
    opener = urllib.request.build_opener(_NoRedirect)
    hops = []
    for _ in range(max_hops):
        req = urllib.request.Request(current, headers={'User-Agent': USER_AGENT})
        try:
            resp = opener.open(req, timeout=timeout)
            hops.append({'url': current, 'status': resp.status, 'location': None})
            break
        except urllib.error.HTTPError as e:
            loc = e.headers.get('Location')
            hops.append({'url': current, 'status': e.code, 'location': loc})
            if e.code in (301, 302, 303, 307, 308) and loc:
                current = urllib.parse.urljoin(current, loc)
                validate_public_url(current)
            else:
                break
    return {'startUrl': url, 'hopCount': len(hops), 'hops': hops}


def check_links(url: str, max_links: int = 25, timeout: int = 6) -> dict:
    page = fetch_html(url, timeout=timeout)
    raw_hrefs = re.findall(r'href=["\'](https?://[^"\']+)["\']', page['html'], flags=re.IGNORECASE)
    unique_links = list(dict.fromkeys(raw_hrefs))[:max_links]
    results = []
    for link in unique_links:
        try:
            safe = validate_public_url(link)
            req = urllib.request.Request(safe, method='HEAD', headers={'User-Agent': USER_AGENT})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                results.append({'url': safe, 'status': resp.status, 'ok': 200 <= resp.status < 400})
        except urllib.error.HTTPError as e:
            results.append({'url': link, 'status': e.code, 'ok': False})
        except Exception as e:
            results.append({'url': link, 'status': 0, 'ok': False, 'error': str(e)})
    broken = [r for r in results if not r['ok']]
    return {'sourceUrl': url, 'checkedCount': len(results), 'brokenCount': len(broken), 'links': results}
