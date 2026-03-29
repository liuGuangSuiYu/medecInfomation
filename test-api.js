// 测试 DeepSeek API 连接
const API_KEY = 'sk-ac84cc64b24b4021b3acf8665f1cc2e9';
const API_BASE_URL = 'https://api.deepseek.com/v1';

async function testDeepSeekAPI() {
  try {
    console.log('Testing DeepSeek API connection...');
    
    const response = await fetch(`${API_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: 'Hello, test message'
          }
        ],
        temperature: 0.7
      })
    });
    
    console.log('Response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Error:', errorText);
      return;
    }
    
    const data = await response.json();
    console.log('API Response:', data);
    console.log('Test successful!');
  } catch (error) {
    console.error('Error:', error);
  }
}

testDeepSeekAPI();
