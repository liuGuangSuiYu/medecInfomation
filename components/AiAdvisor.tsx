import React, { useState, useRef, useEffect } from 'react';
import { getGeminiAdvice } from '../services/geminiService';
import { Icons } from './Icons';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export const AiAdvisor: React.FC = () => {
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // 自动滚动到最新消息
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory, loading]);

  const handleAsk = async () => {
    if (!question.trim() || loading) return;
    
    const userQuestion = question.trim();
    
    // 清空输入栏
    setQuestion('');
    
    // 添加用户消息到聊天记录
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: userQuestion,
      timestamp: new Date()
    };
    
    setChatHistory(prev => [...prev, userMessage]);
    setLoading(true);
    
    try {
      // 调用AI服务获取回答
      const answer = await getGeminiAdvice(userQuestion);
      
      // 添加AI回答到聊天记录
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: answer,
        timestamp: new Date()
      };
      
      setChatHistory(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error getting AI response:', error);
      
      // 添加错误消息
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '抱歉，小熊医生暂时无法回答，请稍后再试。',
        timestamp: new Date()
      };
      
      setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setChatHistory([]);
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-yellow-400 hover:bg-yellow-500 text-white p-4 rounded-full shadow-2xl transition-transform hover:scale-110 flex items-center gap-2 z-50 border-4 border-white"
      >
        <Icons.Magic className="w-6 h-6" />
        <span className="font-bold hidden md:inline">问问小熊医生</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-full max-w-sm bg-white rounded-3xl shadow-2xl border-4 border-yellow-200 p-5 z-50 animate-in slide-in-from-bottom-10 fade-in duration-300">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2 text-yellow-600 font-bold text-lg">
          <div className="bg-yellow-100 p-2 rounded-full">
             🧸
          </div>
          小熊医生 AI
        </div>
        <div className="flex items-center gap-2">
          {chatHistory.length > 0 && (
            <button 
              onClick={clearChat}
              className="text-xs text-gray-400 hover:text-gray-600 bg-gray-100 rounded-full px-2 py-1"
            >
              清空对话
            </button>
          )}
          <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600 bg-gray-100 rounded-full p-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
      </div>

      {/* 聊天记录区域 */}
      <div 
        ref={chatContainerRef}
        className="bg-yellow-50 rounded-2xl p-4 mb-4 h-[300px] overflow-y-auto space-y-3"
      >
        {chatHistory.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500 text-sm text-center italic">
              嗨！我是小熊医生。关于药物安全、副作用或喂药技巧，你可以问我哦！<br/>(注意：我不能替代真正的医生)
            </p>
          </div>
        ) : (
          chatHistory.map((message) => (
            <div 
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                  message.role === 'user' 
                    ? 'bg-yellow-400 text-white rounded-br-none' 
                    : 'bg-white text-gray-700 border border-yellow-200 rounded-bl-none'
                }`}
              >
                <p className="whitespace-pre-line leading-relaxed">{message.content}</p>
                <span className="text-xs opacity-60 mt-1 block">
                  {message.timestamp.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))
        )}
        
        {/* 加载状态 */}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-yellow-200 rounded-2xl rounded-bl-none px-3 py-2 text-sm">
              <div className="flex items-center gap-2 text-yellow-600">
                <span className="animate-spin text-lg">🤔</span>
                <span>小熊医生思考中...</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 输入区域 */}
      <div className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="比如：怎么让宝宝乖乖吃药？"
          className="flex-1 border-2 border-yellow-100 rounded-xl px-3 py-2 text-sm outline-none focus:border-yellow-400 transition-colors"
          onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
          disabled={loading}
        />
        <button 
          onClick={handleAsk}
          disabled={loading || !question.trim()}
          className="bg-yellow-400 hover:bg-yellow-500 disabled:opacity-50 text-white rounded-xl px-4 py-2 font-bold transition-colors"
        >
          发送
        </button>
      </div>
    </div>
  );
};
