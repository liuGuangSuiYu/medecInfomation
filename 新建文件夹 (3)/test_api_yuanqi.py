# -*- coding: utf-8 -*-
import json
import urllib2
import ssl

# 忽略SSL证书验证（仅用于测试）
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

agent_id = "sMYLJH39TQX4"
api_token = "hP61UVruYG32fdkvGgZT3d4QeD8BdFWq"
api_url = "https://yuanqi.tencent.com/openapi/v1/agent/chat/completions"

data = {
    "assistant_id": agent_id,
    "user_id": "test_user",
    "stream": False,
    "messages": [
        {
            "role": "user",
            "content": [
                {
                    "type": "text",
                    "text": "你是谁"
                }
            ]
        }
    ]
}

headers = {
    "X-Source": "openapi",
    "Content-Type": "application/json",
    "Authorization": "Bearer " + api_token
}

try:
    req = urllib2.Request(api_url, json.dumps(data), headers)
    response = urllib2.urlopen(req, context=ctx)
    result = json.loads(response.read())
    print("API调用成功:")
    try:
        # 尝试打印结构化的响应
        print(json.dumps(result, indent=2, ensure_ascii=False))
    except UnicodeEncodeError:
        # 如果出现编码错误，打印原始响应
        print(result)
except Exception as e:
    print("API调用失败:", str(e))