// 测试小熊医生AI的联网功能
const API_BASE_URL = "https://api.deepseek.com/v1";
const API_KEY = "sk-ac84cc64b24b4021b3acf8665f1cc2e9";

// 系统提示词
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

// 测试问题
const testQuestions = [
  "布洛芬的作用是什么？",
  "孩子发烧怎么办？",
  "如何给宝宝喂药？"
];

// 测试函数
async function testAIConnection() {
  console.log("开始测试小熊医生AI的联网功能...");
  
  for (const question of testQuestions) {
    console.log(`\n测试问题：${question}`);
    
    try {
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
              content: question
            }
          ],
          stream: false,
          max_tokens: 1024,
          temperature: 0.3
        })
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`API请求失败: ${response.status}`, errorText);
        continue;
      }
      
      const data = await response.json();
      const answer = data.choices?.[0]?.message?.content || "无响应";
      console.log(`AI回答：${answer}`);
      console.log("✓ 测试通过");
      
    } catch (error) {
      console.error(`测试失败: ${error.message}`);
    }
  }
  
  console.log("\n测试完成！");
}

// 运行测试
testAIConnection();
