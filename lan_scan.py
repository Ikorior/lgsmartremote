#!/usr/bin/env python3
"""Local-only LG webOS SSDP discovery and static Smart Remote web server."""
import argparse
import ipaddress
import json
import socket
import time
import threading
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import build_opener, ProxyHandler, HTTPRedirectHandler

ROOT = Path(__file__).resolve().parent
PREFIX = "/lgsmartremote/"
TARGET = "urn:lge-com:service:webos-second-screen:1"
MULTICAST = ("239.255.255.250", 1900)
FILES = {"index.html":"text/html; charset=utf-8", "style.css":"text/css; charset=utf-8",
         "app.js":"text/javascript; charset=utf-8", "connection.js":"text/javascript; charset=utf-8",
         "update.js":"text/javascript; charset=utf-8", "manifest.json":"application/manifest+json",
         "version.json":"application/json", "sw.js":"text/javascript; charset=utf-8",
         "icon-192.png":"image/png", "icon-512.png":"image/png"}
LOCK = threading.Lock()
HOSTS = set()
LAN_RANGES = tuple(ipaddress.ip_network(x) for x in
                   ("10.0.0.0/8","172.16.0.0/12","192.168.0.0/16","169.254.0.0/16"))
def local_ip(value):
    try:
        addr = ipaddress.IPv4Address(value)
        return any(addr in net for net in LAN_RANGES)
    except ValueError:
        return False

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def describe(item):
    location = item.pop("location", "")
    try:
        u = urlsplit(location)
        if u.scheme != "http" or u.hostname != item["ip"] or u.username or u.password:
            return item
        opener = build_opener(ProxyHandler({}), NoRedirect())
        with opener.open(location, timeout=1.5) as response:
            raw = response.read(65537)
        if len(raw) > 65536 or b"<!DOCTYPE" in raw.upper() or b"<!ENTITY" in raw.upper():
            return item
        root = ET.fromstring(raw)
        for tag in ("friendlyName","modelName"):
            value = next((el.text for el in root.iter()
                          if el.tag.rsplit("}",1)[-1] == tag and el.text), None)
            if value and value.strip():
                item["name"] = value.strip()[:120]
                break
    except (OSError, ValueError, ET.ParseError):
        pass
    return item

def discover(interface):
    message = ("M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\n"
               'MAN: "ssdp:discover"\r\nMX: 2\r\nST: ' + TARGET + "\r\n\r\n").encode("ascii")
    found = {}
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM, socket.IPPROTO_UDP) as sock:
        sock.bind((interface, 0))
        sock.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_IF, socket.inet_aton(interface))
        sock.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_TTL, 1)
        sock.sendto(message, MULTICAST)
        sock.sendto(message, MULTICAST)
        end = time.monotonic() + 3.5
        while time.monotonic() < end and len(found) < 32:
            sock.settimeout(max(0.01, end-time.monotonic()))
            try:
                raw, peer = sock.recvfrom(8192)
            except socket.timeout:
                break
            ip = peer[0]
            if not local_ip(ip):
                continue
            lines = raw.decode("latin-1").splitlines()
            if not lines or not lines[0].startswith("HTTP/1.1 200"):
                continue
            headers = {}
            for line in lines[1:]:
                key, sep, val = line.partition(":")
                if sep:
                    headers[key.strip().lower()] = val.strip()
            if headers.get("st","").lower() != TARGET.lower():
                continue
            found[ip] = {"ip":ip,"name":"LG webOS TV","location":headers.get("location","")}
    with ThreadPoolExecutor(max_workers=8) as pool:
        return sorted(pool.map(describe, found.values()), key=lambda d:(d["name"],d["ip"]))

class Handler(BaseHTTPRequestHandler):
    def permitted(self):
        peer = self.client_address[0]
        if not (peer == "127.0.0.1" or local_ip(peer)):
            return False
        host = self.headers.get("Host","")
        if host not in HOSTS:
            return False
        if self.headers.get("Sec-Fetch-Site") in ("cross-site","same-site"):
            return False
        origin = self.headers.get("Origin")
        if origin and origin != "http://" + host:
            return False
        return True

    def send_data(self, code, body, mime):
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        self.wfile.write(body)

    def json_data(self, code, data):
        self.send_data(code, json.dumps(data, ensure_ascii=False).encode("utf-8"), "application/json")

    def do_GET(self):
        if not self.permitted():
            self.send_error(403)
            return
        path = urlsplit(self.path).path
        if path in ("/", PREFIX[:-1]):
            self.send_response(302)
            self.send_header("Location", PREFIX)
            self.end_headers()
            return
        if not path.startswith(PREFIX):
            self.send_error(404)
            return
        file = path[len(PREFIX):] or "index.html"
        if file not in FILES:
            self.send_error(404)
            return
        try:
            body = (ROOT / file).read_bytes()
        except OSError:
            self.send_error(404)
            return
        self.send_data(200, body, FILES[file])

    def do_POST(self):
        if not self.permitted() or self.headers.get("X-SmartRemote-Scan") != "1":
            self.send_error(403)
            return
        if urlsplit(self.path).path != PREFIX+"api/discover":
            self.send_error(404)
            return
        if not LOCK.acquire(blocking=False):
            self.json_data(429, {"error":"scan already running"})
            return
        try:
            self.json_data(200, {"devices": discover(self.server.interface)})
        except OSError:
            self.json_data(503, {"error":"local network scan unavailable"})
        finally:
            LOCK.release()

def default_interface():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        sock.connect(MULTICAST)
        return sock.getsockname()[0]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ip", help="Local IPv4 interface of this computer (optional)")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    interface = args.ip or default_interface()
    if not local_ip(interface):
        parser.error("A private LAN IPv4 address is required; use --ip if needed.")
    if not 1024 <= args.port <= 65535:
        parser.error("Port must be between 1024 and 65535.")
    HOSTS.update({f"{host}:{args.port}" for host in (interface,"localhost","127.0.0.1")})
    server = ThreadingHTTPServer((interface, args.port), Handler)
    server.interface = interface
    print(f"Smart Remote: http://{interface}:{args.port}{PREFIX}", flush=True)
    print("Open this address on your phone on the same local network.", flush=True)
    print("Do not expose or forward this port to the internet.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
