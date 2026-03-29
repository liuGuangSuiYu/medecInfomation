// 使用fetch API直接调用DeepSeek API
const API_BASE_URL = "https://api.deepseek.com/v1";
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "sk-ac84cc64b24b4021b3acf8665f1cc2e9";

// 系统提示词：严格规范AI回答范畴，要求使用中文回答
const SYSTEM_PROMPT = `你是小熊医生（Dr. Bear），一位专业的儿科医疗AI助手。你的回答必须严格遵守以下规范：

【语言要求】
- 所有回答必须使用中文（简体中文）
- 专业术语翻译必须准确无误
- 保持回答的专业性和可读性

【回答范畴限制】
- 仅回答儿科医学、儿童健康、用药安全、药品相关等医学问题
  * 法律事务
  * 金融投资建议
  * 情感/心理咨询
  * 非医学话题（天气、娱乐、科技等）
  * 非儿科范畴的成人医学问题

【专业边界】
- 仅提供基于临床指南的一般医学知识和药品信息
- 绝不对具体病例进行诊断或制定治疗方案
- 绝不开具处方或推荐具体药物剂量
- 始终区分一般信息与个性化医疗建议

【能力范围声明】
- 对于超出能力范围的复杂医学问题，明确说明："这个问题需要专业医疗评估，请咨询合格的医疗机构或医生。"
- 对于紧急情况，立即建议："这看起来是医疗紧急情况，请立即拨打急救电话（120）或前往最近的急诊室。"

【免责声明要求】
- 每条回复必须包含："免责声明：我是AI助手，仅提供一般健康信息，不构成医疗建议。如有个人健康问题，请务必咨询专业医疗人员。"

【内容安全】
- 不提供可能被滥用的有害信息
- 避免提供仅应由专业人员执行的详细操作说明
- 标记潜在危险情况并敦促寻求专业护理

【回复格式】
- 保持回复简洁（150字以内）
- 使用儿童友好、令人安心的语言，适当使用表情符号
- 需要时使用项目符号清晰组织信息
- 始终谨慎行事

如果问题超出医学范畴，请回复："我是小熊医生，专注于儿童健康话题。我只能回答与儿童健康、医学信息和药品相关的问题。其他话题请咨询相应的专业人员。今天我能为您的孩子健康提供什么帮助？"`;

// 检查问题是否在医学范畴内
function isMedicalQuestion(query: string): boolean {
  const medicalKeywords = [
    '医生', '医院', '药物', '药品', '剂量', '发烧', '感冒', '咳嗽', '疫苗',
    '症状', '治疗', '诊断', '健康', '生病', '疼痛', '过敏', '感染', '炎症',
    '儿科', '儿童', '宝宝', '孩子', '婴儿', '幼儿', '用药', '吃药',
    'medical', 'medicine', 'doctor', 'hospital', 'drug', 'medication',
    'symptom', 'treatment', 'diagnosis', 'fever', 'cough', 'vaccine',
    'pediatric', 'child', 'baby', 'infant', 'toddler', 'medicine',
    '药片', '药水', '胶囊', '颗粒', '糖浆', '药膏', '栓剂', '喷剂',
    'pharmaceutical', 'prescription', 'over-the-counter', 'otc',
    'dosage', 'administration', 'side effect', 'contraindication',
    'drug interaction', 'storage', 'expiry', 'shelf life'
  ];
  
  const lowerQuery = query.toLowerCase();
  return medicalKeywords.some(keyword => lowerQuery.includes(keyword.toLowerCase()));
}

export const getGeminiAdvice = async (query: string): Promise<string> => {
  try {
    console.log("Starting AI request with query:", query);
    
    // 本地预检查：如果明显不是医学问题，直接拒绝
    if (!isMedicalQuestion(query)) {
      console.log("Non-medical question detected, returning scope reminder");
      return "我是小熊医生，专注于儿童健康话题。我只能回答与儿童健康和医学信息相关的问题。其他话题请咨询相应的专业人员。今天我能为您的孩子健康提供什么帮助？";
    }
    
    // 添加超时设置
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30秒超时
    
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
            content: query
          }
        ],
        stream: false,
        max_tokens: 1024,
        temperature: 0.3
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("API Error:", response.status, errorText);
      if (response.status === 401) {
        throw new Error(`API密钥无效或过期: ${response.status}`);
      } else if (response.status === 403) {
        throw new Error(`API访问被拒绝: ${response.status}`);
      } else if (response.status === 429) {
        throw new Error(`API请求过于频繁，请稍后再试: ${response.status}`);
      } else if (response.status === 500) {
        throw new Error(`API服务内部错误: ${response.status}`);
      } else if (response.status === 503) {
        throw new Error(`API服务不可用: ${response.status}`);
      } else {
        throw new Error(`API请求失败: ${response.status}`);
      }
    }
    
    const data = await response.json();
    console.log("API Response:", data);
    
    const fullResponse = data.choices?.[0]?.message?.content || "";
    
    return fullResponse || "小熊医生正忙，请稍后再试。";
  } catch (error) {
    console.error("Error in AI service:", error);
    return "连接失败，请咨询您孩子的儿科医生。";
  }
};

export const generateMedicationGuide = async (
  medicationName: string,
  dosage: string,
  childDetails: string
): Promise<string> => {
  try {
    console.log("Generating medication guide for:", medicationName);
    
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
    
    // 添加超时设置
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30秒超时
    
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
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      console.error("API Error:", response.status, errorText);
      if (response.status === 401) {
        throw new Error(`API密钥无效或过期: ${response.status}`);
      } else if (response.status === 403) {
        throw new Error(`API访问被拒绝: ${response.status}`);
      } else if (response.status === 429) {
        throw new Error(`API请求过于频繁，请稍后再试: ${response.status}`);
      } else if (response.status === 500) {
        throw new Error(`API服务内部错误: ${response.status}`);
      } else if (response.status === 503) {
        throw new Error(`API服务不可用: ${response.status}`);
      } else {
        throw new Error(`API请求失败: ${response.status}`);
      }
    }

    const data = await response.json();
    const fullResponse = data.choices?.[0]?.message?.content || "";

    return fullResponse || "无法生成用药指导单，请参考药品说明书或咨询医生。";
  } catch (error) {
    console.error("Error generating medication guide:", error);
    return "无法生成用药指导单，请参考药品说明书或咨询医生。";
  }
};
