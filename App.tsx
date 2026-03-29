import React, { useState, useEffect } from 'react';
import { CalculationMethod, UserInput, CalculationResult } from './types';
import { calculateByWeight, calculateByBSA, calculateByAdultDose, calculateByAge } from './utils/calculations';
import { generateMedicationGuide } from './services/geminiService';
import { MethodSelector } from './components/MethodSelector';
import { InputField } from './components/InputField';
import { Icons } from './components/Icons';
import { AiAdvisor } from './components/AiAdvisor';
import { MedicationGuide } from './components/MedicationGuide';

const App: React.FC = () => {
  const [method, setMethod] = useState<CalculationMethod>(CalculationMethod.WEIGHT);
  const [input, setInput] = useState<UserInput>({
    medicationName: '',
    weight: '',
    height: '',
    age: '',
    ageMonths: '',
    dosePerKg: '',
    dosePerM2: '',
    adultDose: '',
    isInfant: false
  });
  const [result, setResult] = useState<CalculationResult | null>(null);
  
  // State for AI Guide
  const [guide, setGuide] = useState<string | null>(null);
  const [loadingGuide, setLoadingGuide] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Clear result and guide when method changes
  useEffect(() => {
    setResult(null);
    setGuide(null);
  }, [method]);

  // Clear guide when critical inputs change to avoid mismatch
  useEffect(() => {
    setGuide(null);
  }, [input, method]);

  // Auto calculate when inputs change
  useEffect(() => {
    let res: CalculationResult | null = null;
    switch (method) {
      case CalculationMethod.WEIGHT:
        if (input.weight && input.dosePerKg) res = calculateByWeight(input);
        break;
      case CalculationMethod.BSA:
        if (input.weight && input.height && input.dosePerM2) res = calculateByBSA(input);
        break;
      case CalculationMethod.ADULT_DOSE:
        if (input.weight && input.adultDose) res = calculateByAdultDose(input);
        break;
      case CalculationMethod.AGE:
        if (input.adultDose && (input.isInfant ? input.ageMonths : input.age)) res = calculateByAge(input);
        break;
    }
    setResult(res);
  }, [input, method]);

  const updateInput = (key: keyof UserInput, val: any) => {
    setInput(prev => ({ ...prev, [key]: val }));
  };

  const handleGenerateGuide = async () => {
    if (!result) return;
    
    setLoadingGuide(true);
    const medicationName = input.medicationName || "未指定药物";
    const dosageStr = `${result.dosage.toFixed(2)} mg`;
    
    const guideText = await generateMedicationGuide(
      medicationName,
      dosageStr,
      result.details
    );
    
    setGuide(guideText);
    setLoadingGuide(false);
  };

  const renderInputs = () => {
    switch (method) {
      case CalculationMethod.WEIGHT:
        return (
          <>
            <div className="bg-blue-50 p-6 rounded-3xl mb-6">
              <h3 className="text-blue-800 font-bold mb-4 flex items-center gap-2">
                <Icons.Weight className="w-5 h-5" /> 1. 输入孩子体重
              </h3>
              <InputField 
                label="体重 (Weight)" 
                value={input.weight} 
                onChange={(v) => updateInput('weight', v)} 
                unit="kg"
                placeholder="例如: 15"
                icon={<Icons.Weight className="w-5 h-5" />}
              />
            </div>
            <div className="bg-blue-50 p-6 rounded-3xl mb-6">
              <h3 className="text-blue-800 font-bold mb-4 flex items-center gap-2">
                 <Icons.Pill className="w-5 h-5" /> 2. 输入药物标准剂量
              </h3>
              <InputField 
                label="每公斤剂量 (Dose/kg)" 
                value={input.dosePerKg} 
                onChange={(v) => updateInput('dosePerKg', v)} 
                unit="mg/kg"
                placeholder="例如: 10"
                icon={<Icons.Pill className="w-5 h-5" />}
              />
            </div>
          </>
        );
      case CalculationMethod.BSA:
        return (
          <>
            <div className="bg-green-50 p-6 rounded-3xl mb-6 grid gap-4">
              <h3 className="text-green-800 font-bold flex items-center gap-2">
                <Icons.Height className="w-5 h-5" /> 1. 输入身体参数
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InputField 
                  label="身高 (Height)" 
                  value={input.height} 
                  onChange={(v) => updateInput('height', v)} 
                  unit="cm"
                  placeholder="例如: 100"
                  icon={<Icons.Height className="w-5 h-5" />}
                />
                <InputField 
                  label="体重 (Weight)" 
                  value={input.weight} 
                  onChange={(v) => updateInput('weight', v)} 
                  unit="kg"
                  placeholder="例如: 16"
                  icon={<Icons.Weight className="w-5 h-5" />}
                />
              </div>
            </div>
            <div className="bg-green-50 p-6 rounded-3xl mb-6">
              <h3 className="text-green-800 font-bold mb-4 flex items-center gap-2">
                <Icons.Pill className="w-5 h-5" /> 2. 输入药物体表面积剂量
              </h3>
              <InputField 
                label="每平米剂量 (Dose/m²)" 
                value={input.dosePerM2} 
                onChange={(v) => updateInput('dosePerM2', v)} 
                unit="mg/m²"
                placeholder="例如: 30"
                icon={<Icons.Pill className="w-5 h-5" />}
              />
            </div>
          </>
        );
      case CalculationMethod.ADULT_DOSE:
        return (
          <>
            <div className="bg-purple-50 p-6 rounded-3xl mb-6">
              <h3 className="text-purple-800 font-bold mb-4 flex items-center gap-2">
                <Icons.Person className="w-5 h-5" /> 1. 孩子体重
              </h3>
              <InputField 
                label="体重 (Weight)" 
                value={input.weight} 
                onChange={(v) => updateInput('weight', v)} 
                unit="kg"
                placeholder="例如: 20"
                icon={<Icons.Weight className="w-5 h-5" />}
              />
              <p className="text-xs text-purple-600 mt-2 ml-1">
                *此方法(Clark's Rule)假设成人平均体重为70kg进行折算。
              </p>
            </div>
            <div className="bg-purple-50 p-6 rounded-3xl mb-6">
              <h3 className="text-purple-800 font-bold mb-4 flex items-center gap-2">
                <Icons.Pill className="w-5 h-5" /> 2. 成人标准剂量
              </h3>
              <InputField 
                label="成人剂量 (Adult Dose)" 
                value={input.adultDose} 
                onChange={(v) => updateInput('adultDose', v)} 
                unit="mg"
                placeholder="例如: 500"
                icon={<Icons.Pill className="w-5 h-5" />}
              />
            </div>
          </>
        );
      case CalculationMethod.AGE:
        return (
          <>
            <div className="bg-orange-50 p-6 rounded-3xl mb-6">
              <h3 className="text-orange-800 font-bold mb-4 flex items-center gap-2">
                <Icons.Baby className="w-5 h-5" /> 1. 选择年龄段
              </h3>
              
              <div className="flex gap-4 mb-4">
                <label className={`flex-1 p-3 rounded-xl border-2 cursor-pointer transition-all ${!input.isInfant ? 'border-orange-500 bg-white text-orange-600 font-bold shadow-md' : 'border-orange-100 bg-white/50 text-gray-500'}`}>
                  <input 
                    type="radio" 
                    checked={!input.isInfant} 
                    onChange={() => updateInput('isInfant', false)} 
                    className="hidden" 
                  />
                  <div className="text-center">儿童 (1-12岁)</div>
                </label>
                <label className={`flex-1 p-3 rounded-xl border-2 cursor-pointer transition-all ${input.isInfant ? 'border-orange-500 bg-white text-orange-600 font-bold shadow-md' : 'border-orange-100 bg-white/50 text-gray-500'}`}>
                  <input 
                    type="radio" 
                    checked={input.isInfant} 
                    onChange={() => updateInput('isInfant', true)} 
                    className="hidden" 
                  />
                  <div className="text-center">婴儿 (&lt;1岁)</div>
                </label>
              </div>

              {!input.isInfant ? (
                <InputField 
                  label="年龄 (岁)" 
                  value={input.age} 
                  onChange={(v) => updateInput('age', v)} 
                  unit="岁"
                  placeholder="例如: 6"
                  icon={<Icons.Baby className="w-5 h-5" />}
                />
              ) : (
                <InputField 
                  label="月龄 (月)" 
                  value={input.ageMonths} 
                  onChange={(v) => updateInput('ageMonths', v)} 
                  unit="月"
                  placeholder="例如: 6"
                  icon={<Icons.Baby className="w-5 h-5" />}
                />
              )}
            </div>
            <div className="bg-orange-50 p-6 rounded-3xl mb-6">
              <h3 className="text-orange-800 font-bold mb-4 flex items-center gap-2">
                <Icons.Pill className="w-5 h-5" /> 2. 成人标准剂量
              </h3>
              <InputField 
                label="成人剂量 (Adult Dose)" 
                value={input.adultDose} 
                onChange={(v) => updateInput('adultDose', v)} 
                unit="mg"
                placeholder="例如: 200"
                icon={<Icons.Pill className="w-5 h-5" />}
              />
            </div>
          </>
        );
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b border-blue-100">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-toy-blue text-white p-2 rounded-xl">
              <Icons.Heart className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-gray-800 tracking-tight">
              LittleDose <span className="text-sm font-normal text-gray-500 ml-2 hidden sm:inline">儿童用药计算器</span>
            </h1>
          </div>
          <div className="text-xs text-gray-400 font-medium bg-gray-50 px-3 py-1 rounded-full">
            💊 安全第一
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        
        {/* Method Selection */}
        <MethodSelector currentMethod={method} onSelect={setMethod} />

        {/* Input Area */}
        <div className="bg-white rounded-[2rem] shadow-xl p-4 md:p-8 border-4 border-white ring-4 ring-blue-50 transition-all">
          
          {/* Medication Name Input (Common for all methods) */}
          <div className="mb-8 bg-gray-50 p-4 rounded-2xl border border-gray-100">
            <h3 className="text-gray-700 font-bold mb-4 flex items-center gap-2">
              <Icons.Pill className="w-5 h-5 text-toy-blue" /> 药品名称 (选填)
            </h3>
            <InputField 
              label="请输入药品名称" 
              type="text"
              value={input.medicationName} 
              onChange={(v) => updateInput('medicationName', v)} 
              placeholder="例如: 布洛芬混悬液 / 阿莫西林"
              icon={<span className="text-lg">🏷️</span>}
            />
          </div>

          {renderInputs()}

          {/* Result Area */}
          {result && (
            <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
              {/* Dosage Card */}
              <div className="relative overflow-hidden bg-gradient-to-br from-toy-blue to-blue-600 rounded-3xl p-6 md:p-8 text-white shadow-lg shadow-blue-300">
                {/* Decorative circles */}
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full blur-xl"></div>
                
                <h2 className="text-blue-100 font-medium mb-1 flex items-center gap-2">
                  <Icons.Calc className="w-4 h-4" /> 计算结果 (Total Dose)
                </h2>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-5xl md:text-6xl font-bold tracking-tight">
                    {result.dosage.toFixed(2)}
                  </span>
                  <span className="text-xl md:text-2xl opacity-80">mg (毫克)</span>
                </div>
                
                <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm space-y-2">
                  <div className="flex justify-between text-sm md:text-base border-b border-white/10 pb-2 mb-2">
                    <span className="opacity-70">计算公式</span>
                    <span className="font-mono text-right">{result.formula}</span>
                  </div>
                  <div className="flex justify-between text-sm md:text-base">
                    <span className="opacity-70">计算明细</span>
                    <span className="font-mono text-right">{result.details}</span>
                  </div>
                  {result.bsa && (
                    <div className="flex justify-between text-sm md:text-base pt-2 border-t border-white/10">
                      <span className="opacity-70">体表面积 (BSA)</span>
                      <span className="font-mono text-right">{result.bsa.toFixed(2)} m²</span>
                    </div>
                  )}
                </div>

                {result.warning && (
                  <div className="mt-4 flex items-start gap-2 bg-orange-500/20 p-3 rounded-lg border border-orange-200/20">
                    <Icons.Warning className="w-5 h-5 text-orange-200 shrink-0 mt-0.5" />
                    <p className="text-sm text-orange-50">{result.warning}</p>
                  </div>
                )}
              </div>

              {/* Generate Guide Section */}
              <div className="flex flex-col items-center">
                {!guide && !loadingGuide && (
                   <button 
                    onClick={handleGenerateGuide}
                    className="group bg-gradient-to-r from-toy-yellow to-yellow-500 hover:from-yellow-400 hover:to-yellow-600 text-white font-bold py-3 px-8 rounded-full shadow-lg shadow-yellow-200 transform transition hover:scale-105 flex items-center gap-2"
                   >
                     <Icons.Magic className="w-5 h-5" />
                     {input.medicationName ? `生成 "${input.medicationName}" 用药指导单` : '生成智能用药指导单'}
                   </button>
                )}

                {loadingGuide && (
                  <div className="flex flex-col items-center text-gray-500 p-4 bg-gray-50 rounded-2xl w-full text-center">
                    <div className="animate-spin text-3xl mb-2">💊</div>
                    <p>正在咨询小熊医生，为您撰写指导单...</p>
                  </div>
                )}

                {/* AI Guide Card - 简化预览 */}
                {guide && (
                   <div className="w-full bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 border-4 border-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-400"></div>
                      <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
                         <div className="flex items-center gap-3">
                           <div className="bg-gradient-to-br from-pink-100 to-purple-100 p-2 rounded-full">
                             <Icons.Heart className="w-6 h-6 text-pink-500" />
                           </div>
                           <div>
                             <h3 className="font-bold text-xl text-gray-800">🧸 用药指导单已生成</h3>
                             <p className="text-xs text-gray-400">由小熊医生 AI 生成</p>
                           </div>
                         </div>
                         <button
                           onClick={() => setShowGuideModal(true)}
                           className="bg-gradient-to-r from-pink-400 to-purple-400 hover:from-pink-500 hover:to-purple-500 text-white px-6 py-2 rounded-full font-medium transition-all flex items-center gap-2"
                         >
                           <Icons.Magic className="w-4 h-4" />
                           查看完整指导单
                         </button>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span className="flex items-center gap-1">💊 {input.medicationName || '未指定药物'}</span>
                        <span className="flex items-center gap-1">📋 包含用药方法、注意事项等</span>
                        <span className="flex items-center gap-1">🖨️ 支持打印和PDF导出</span>
                      </div>
                   </div>
                )}
              </div>
            </div>
          )}

          {!result && (
             <div className="mt-8 text-center py-8 opacity-40">
                <div className="inline-block p-4 bg-gray-100 rounded-full mb-2">
                  <Icons.Magic className="w-8 h-8 text-gray-400" />
                </div>
                <p>填写上方数据开始计算</p>
             </div>
          )}
        </div>

        {/* Disclaimer */}
        <div className="mt-8 p-4 bg-yellow-50 rounded-2xl border border-yellow-100 text-yellow-800 text-sm leading-relaxed flex gap-3">
          <Icons.Warning className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <strong>免责声明：</strong> 本工具仅供参考和教育用途，不能替代专业医疗建议。儿童药物剂量受多种因素影响（如肾功能、肝功能、具体病症等）。给药前请务必<strong>咨询医生或药剂师</strong>，并仔细阅读药物说明书。
          </div>
        </div>
      </main>

      <AiAdvisor />

      {/* 用药指导单弹窗 */}
      {showGuideModal && guide && result && (
        <MedicationGuide
          medicationName={input.medicationName || '未指定药物'}
          dosage={`${result.dosage.toFixed(2)} mg`}
          childInfo={{
            weight: input.weight,
            age: input.age,
            ageMonths: input.ageMonths,
            isInfant: input.isInfant
          }}
          guide={guide}
          onClose={() => setShowGuideModal(false)}
        />
      )}
    </div>
  );
};

export default App;