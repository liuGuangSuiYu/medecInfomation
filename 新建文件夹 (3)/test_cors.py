# -*- coding: utf-8 -*-
import urllib2
import ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

api_url = "https://yuanqi.tencent.com/openapi/v1/agent/chat/completions"

req = urllib2.Request(api_url)
req.add_header('Origin', 'http://localhost:8000')
req.add_header('Access-Control-Request-Method', 'POST')
req.add_header('Access-Control-Request-Headers', 'Content-Type, Authorization, X-Source')

try:
    response = urllib2.urlopen(req, context=ctx)
    print("Response headers:")
    print(response.headers)
except urllib2.HTTPError as e:
    print("HTTPError:", e.code)
    print("Headers:")
    for header, value in e.headers.items():
        print("  {}: {}".format(header, value))
except Exception as e:
    print("Error:", e)