# -*- coding: utf-8 -*-
import BaseHTTPServer
import SimpleHTTPServer
import webbrowser
import os
import time

PORT = 8080
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class Handler(SimpleHTTPServer.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        os.chdir(DIRECTORY)
        SimpleHTTPServer.SimpleHTTPRequestHandler.__init__(self, *args, **kwargs)

def main():
    server_address = ('', PORT)
    httpd = BaseHTTPServer.HTTPServer(server_address, Handler)
    print("儿童中医智能诊断系统已启动")
    print("访问地址: http://localhost:" + str(PORT))
    print("按 Ctrl+C 停止服务器")
    
    # 等待服务器启动
    time.sleep(1)
    
    # 打开浏览器
    webbrowser.open("http://localhost:" + str(PORT) + "/index.html")
    
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n服务器已停止")

if __name__ == "__main__":
    main()