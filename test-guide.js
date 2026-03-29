// 测试用药指导单生成功能
const API_KEY = 'sk-ac84cc64b24b4021b3acf8665f1cc2e9';
const API_BASE_URL = 'https://api.deepseek.com/v1';

const SYSTEM_PROMPT = `你是小熊医生（Dr. Bear），一位专业的儿科医疗AI助手。你的回答必须严格遵守以下规范：

【语言要求】
- 所有回答必须使用中文（简体中文）
- 专业术语翻译必须准确无误

【回答范畴限制】
- 仅回答儿科医学、儿童健康、用药安全等医学相关问题

【专业边界】
- 仅提供基于临床指南的一般医学知识
- 绝不对具体病例进行诊断或制定治疗方案

【回复格式】
- 保持回复简洁
- 使用儿童友好、令人安心的语言
- 始终谨慎行事`;

async function testGenerateMedicationGuide() {
  try {
    console.log('Testing medication guide generation...');
    
    const medicationName = "布洛芬混悬液";
    const dosage = "150.00 mg";
    const childDetails = "体重: 15kg, 剂量: 10mg/kg";
    
    const prompt = `
请为家长生成一份儿童友好的儿科用药指导单。

药品名称：${medicationName}
计算剂量：${dosage}
儿童详情/使用方法：${childDetails}

【重要限制】内容必须精简，控制在单页A4纸内。每个章节最多2-3个要点，每点不超过30个字。

请使用中文（简体中文），按照以下5个章节组织内容：

1. 💊 药物小知识
   - 一句话说明这个药治什么病
   - 主要用途
   
2. ⏰ 怎么吃药
   - 什么时候吃（饭前/饭后/随餐）
   - 服用方法（口服/冲服等）
   
3. ⚠️ 要注意哦
   - 可能出现的反应
   - 需要停药的情况
   
4. 🏥 什么时候看医生
   - 危险信号（如高烧不退、呼吸困难等）
   - 多久没好转要就医
   
5. 📦 怎么保存
   - 存放位置要求
   - 温度要求

【写作要求】
- 语气：温暖、简洁，像医生在叮嘱家长
- 使用简单通俗的语言，避免医学术语
- 每个要点简短有力，方便快速阅读
- 总字数控制在400字以内

【安全声明】
以上建议由小熊医生AI生成，仅供参考。请遵循医生处方和药品说明书。
    `;
    
    const response = await fetch(`${API_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT
          },
          {
            role: "user",
            content: prompt
          }
        ],
        stream: false,
        max_tokens: 1024,
        temperature: 0.3
      })
    });

    console.log('Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Error:', errorText);
      return;
    }

    const data = await response.json();
    const fullResponse = data.choices?.[0]?.message?.content || "";
    
    console.log('\n=== Generated Guide ===\n');
    console.log(fullResponse);
    console.log('\n=== Test successful! ===');
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testGenerateMedicationGuide();
