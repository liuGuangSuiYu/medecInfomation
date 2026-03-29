// 测试 ModelScope API 连接
const API_KEY = 'ms-a3b7d00e-f586-4897-8faa-d281749dcd40';
const API_BASE_URL = 'https://api-inference.modelscope.cn/v1';

async function testModelScopeAPI() {
  try {
    console.log('Testing ModelScope API connection...');
    console.log('API URL:', API_BASE_URL);
    console.log('API Key:', API_KEY.substring(0, 10) + '...');

    const response = await fetch(`${API_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: 'deepseek-ai/DeepSeek-R1-0528',
        messages: [
          {
            role: 'user',
            content: '你好，请简单回复"测试成功"'
          }
        ],
        stream: false,
        max_tokens: 100
      })
    });

    console.log('Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Error:', errorText);
      return;
    }

    const data = await response.json();
    console.log('API Response:', JSON.stringify(data, null, 2));
    console.log('Test successful!');
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testModelScopeAPI();
