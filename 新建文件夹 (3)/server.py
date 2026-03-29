# -*- coding: utf-8 -*-
import BaseHTTPServer
import SimpleHTTPServer
import webbrowser
import os
import threading

PORT = 8000
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class Handler(SimpleHTTPServer.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        # 改变工作目录到指定目录
        os.chdir(DIRECTORY)
        SimpleHTTPServer.SimpleHTTPRequestHandler.__init__(self, *args, **kwargs)

def main():
    server_address = ('', PORT)
    httpd = BaseHTTPServer.HTTPServer(server_address, Handler)
    print("服务器启动在 http://localhost:" + str(PORT))
    print("按 Ctrl+C 停止服务器")
    # 自动打开浏览器
    def open_browser():
        webbrowser.open("http://localhost:" + str(PORT) + "/index.html")
    threading.Timer(1.5, open_browser).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n服务器已停止")

if __name__ == "__main__":
    main()