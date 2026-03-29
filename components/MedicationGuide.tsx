import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { 
  Pill, Clock, AlertTriangle, Thermometer, 
  Package, Printer, Download, X, Heart, 
  Sparkles, Shield, Baby, Calendar, Beaker
} from 'lucide-react';

interface MedicationGuideProps {
  medicationName: string;
  dosage: string;
  childInfo: {
    weight?: string;
    age?: string;
    ageMonths?: string;
    isInfant?: boolean;
  };
  guide: string;
  onClose: () => void;
}

interface GuideSection {
  icon: React.ReactNode;
  title: string;
  color: string;
  bgColor: string;
  content: string[];
}

export const MedicationGuide: React.FC<MedicationGuideProps> = ({
  medicationName,
  dosage,
  childInfo,
  guide,
  onClose
}) => {
  const guideRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  // 解析AI生成的指导内容为结构化数据
  const parseGuideContent = (): GuideSection[] => {
    const sections: GuideSection[] = [];
    const lines = guide.split('\n').filter(line => line.trim());
    
    let currentSection: GuideSection | null = null;
    
    lines.forEach(line => {
      const trimmedLine = line.trim();
      
      // 识别章节标题
      if (trimmedLine.includes('药物概述') || trimmedLine.includes('1.') || trimmedLine.includes('药物小知识')) {
        if (currentSection) sections.push(currentSection);
        currentSection = {
          icon: <Pill className="w-5 h-5" />,
          title: '💊 药物小知识',
          color: 'text-blue-600',
          bgColor: 'bg-blue-50',
          content: []
        };
      } else if (trimmedLine.includes('给药方法') || trimmedLine.includes('2.') || trimmedLine.includes('怎么吃药')) {
        if (currentSection) sections.push(currentSection);
        currentSection = {
          icon: <Clock className="w-5 h-5" />,
          title: '⏰ 怎么吃药',
          color: 'text-green-600',
          bgColor: 'bg-green-50',
          content: []
        };
      } else if (trimmedLine.includes('注意事项') || trimmedLine.includes('3.') || trimmedLine.includes('要注意')) {
        if (currentSection) sections.push(currentSection);
        currentSection = {
          icon: <AlertTriangle className="w-5 h-5" />,
          title: '⚠️ 要注意哦',
          color: 'text-yellow-600',
          bgColor: 'bg-yellow-50',
          content: []
        };
      } else if (trimmedLine.includes('何时就医') || trimmedLine.includes('4.') || trimmedLine.includes('看医生')) {
        if (currentSection) sections.push(currentSection);
        currentSection = {
          icon: <Thermometer className="w-5 h-5" />,
          title: '🏥 何时看医生',
          color: 'text-red-600',
          bgColor: 'bg-red-50',
          content: []
        };
      } else if (trimmedLine.includes('储存方法') || trimmedLine.includes('5.') || trimmedLine.includes('怎么保存') || trimmedLine.includes('📦')) {
        if (currentSection) sections.push(currentSection);
        currentSection = {
          icon: <Package className="w-5 h-5" />,
          title: '📦 怎么保存',
          color: 'text-purple-600',
          bgColor: 'bg-purple-50',
          content: []
        };
      } else if (currentSection && trimmedLine && !trimmedLine.startsWith('---')) {
        // 清理内容，移除markdown标记
        const cleanContent = trimmedLine
          .replace(/^[-*•]\s*/, '')
          .replace(/\*\*/g, '')
          .replace(/#{1,6}\s*/g, '');
        if (cleanContent && !cleanContent.includes('免责声明') && cleanContent.length > 5) {
          currentSection.content.push(cleanContent);
        }
      }
    });
    
    if (currentSection) sections.push(currentSection);
    
    // 如果没有解析到任何章节，创建一个默认章节显示原始内容
    if (sections.length === 0) {
      sections.push({
        icon: <Sparkles className="w-5 h-5" />,
        title: '📋 用药指导',
        color: 'text-indigo-600',
        bgColor: 'bg-indigo-50',
        content: [guide.replace(/#{1,6}\s*/g, '').replace(/\*\*/g, '')]
      });
    }
    
    return sections;
  };

  const guideSections = parseGuideContent();

  // 添加剂量参考章节（固定内容）
  const dosageSection: GuideSection = {
    icon: <Beaker className="w-5 h-5" />,
    title: '🧪 剂量参考',
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    content: [
      `当前计算剂量：${dosage}`,
      childInfo.weight ? `根据体重 ${childInfo.weight}kg 计算` : '',
      '请按医生处方或说明书准确给药',
      '如有疑问请咨询医生或药师'
    ].filter(Boolean)
  };

  // 将剂量参考插入到合适位置（第3个位置，即在"怎么吃药"之后）
  guideSections.splice(2, 0, dosageSection);

  // 导出PDF - A4尺寸优化
  const handleExportPDF = async () => {
    if (!guideRef.current) return;
    setIsExporting(true);
    
    try {
      const canvas = await html2canvas(guideRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: 794, // A4宽度 (210mm at 96 DPI)
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = 210; // A4宽度 mm
      const pdfHeight = 297; // A4高度 mm
      
      // 计算缩放比例，确保内容在一页内
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min((pdfWidth - 20) / imgWidth, (pdfHeight - 20) / imgHeight);
      
      const scaledWidth = imgWidth * ratio;
      const scaledHeight = imgHeight * ratio;
      
      // 居中放置
      const x = (pdfWidth - scaledWidth) / 2;
      const y = 10;
      
      pdf.addImage(imgData, 'PNG', x, y, scaledWidth, scaledHeight);
      pdf.save(`${medicationName}_用药指导单.pdf`);
    } catch (error) {
      console.error('PDF导出失败:', error);
      alert('PDF导出失败，请重试');
    } finally {
      setIsExporting(false);
    }
  };

  // 打印功能
  const handlePrint = () => {
    const printContent = guideRef.current?.innerHTML;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${medicationName} - 用药指导单</title>
          <script src="https://cdn.tailwindcss.com"><\/script>
          <style>
            @page { size: A4; margin: 10mm; }
            @media print {
              body { 
                print-color-adjust: exact; 
                -webkit-print-color-adjust: exact;
                width: 210mm;
                min-height: 297mm;
                margin: 0;
                padding: 10mm;
              }
              .print-container {
                width: 190mm;
                max-height: 277mm;
                overflow: hidden;
              }
            }
          </style>
        </head>
        <body class="bg-white">
          <div class="print-container">
            ${printContent}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  // 获取儿童信息文本
  const getChildInfoText = () => {
    const parts = [];
    if (childInfo.weight) parts.push(`${childInfo.weight}kg`);
    if (childInfo.isInfant && childInfo.ageMonths) {
      parts.push(`${childInfo.ageMonths}个月`);
    } else if (childInfo.age) {
      parts.push(`${childInfo.age}岁`);
    }
    return parts.join(' · ');
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-2">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[210mm] max-h-[95vh] overflow-hidden flex flex-col">
        {/* 头部 - 操作按钮 */}
        <div className="bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-400 p-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="bg-white/20 p-1.5 rounded-full">
              <Baby className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-white font-bold text-base">🧸 小熊医生的用药指导单</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              disabled={isExporting}
              className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-full text-sm font-medium transition-all"
            >
              <Printer className="w-4 h-4" />
              打印
            </button>
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="flex items-center gap-1.5 bg-white hover:bg-gray-100 text-purple-600 px-3 py-1.5 rounded-full text-sm font-medium transition-all"
            >
              <Download className="w-4 h-4" />
              {isExporting ? '导出中...' : '保存PDF'}
            </button>
            <button
              onClick={onClose}
              className="bg-white/20 hover:bg-white/30 text-white p-1.5 rounded-full transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 可导出的内容区域 - A4尺寸优化 */}
        <div className="flex-1 overflow-y-auto bg-gray-50 p-4" ref={guideRef}>
          {/* A4纸尺寸容器 */}
          <div 
            className="bg-white mx-auto shadow-lg"
            style={{
              width: '190mm',
              minHeight: '277mm',
              maxHeight: '277mm',
              padding: '15mm',
              boxSizing: 'border-box'
            }}
          >
            {/* 标题区域 - 紧凑设计 */}
            <div className="text-center mb-4 pb-3 border-b-2 border-pink-200">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Heart className="w-6 h-6 text-pink-500" />
                <h1 className="text-2xl font-bold text-gray-800">{medicationName}</h1>
              </div>
              
              {/* 剂量和儿童信息 - 一行显示 */}
              <div className="flex items-center justify-center gap-6 text-sm">
                <span className="flex items-center gap-1.5 bg-purple-100 px-3 py-1 rounded-full">
                  <Pill className="w-4 h-4 text-purple-600" />
                  <span className="font-bold text-purple-700">每次 {dosage}</span>
                </span>
                {getChildInfoText() && (
                  <span className="flex items-center gap-1.5 text-gray-600">
                    <Calendar className="w-4 h-4" />
                    {getChildInfoText()}
                  </span>
                )}
              </div>
            </div>

            {/* 指导内容 - 两列布局节省空间 */}
            <div className="grid grid-cols-2 gap-3">
              {guideSections.map((section, index) => (
                <div 
                  key={index}
                  className={`${section.bgColor} rounded-xl p-3 border-2 border-white shadow-sm`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`${section.color} bg-white p-1 rounded-lg shadow-sm`}>
                      {section.icon}
                    </div>
                    <h3 className={`text-sm font-bold ${section.color}`}>
                      {section.title}
                    </h3>
                  </div>
                  <div className="space-y-1">
                    {section.content.slice(0, 4).map((item, idx) => (
                      <div 
                        key={idx}
                        className="bg-white/70 rounded-lg px-2 py-1 flex items-start gap-1.5 text-xs"
                      >
                        <span className="text-pink-400 shrink-0">•</span>
                        <p className="text-gray-700 leading-snug">{item}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* 安全提示 - 紧凑 */}
            <div className="mt-3 bg-red-50 rounded-xl p-3 border-2 border-red-100">
              <div className="flex items-center gap-2 mb-1">
                <Shield className="w-4 h-4 text-red-500" />
                <h3 className="text-sm font-bold text-red-600">⚠️ 重要提醒</h3>
              </div>
              <p className="text-xs text-gray-700 leading-snug">
                以上建议由小熊医生AI生成，仅供参考。请务必遵循医生的具体处方和药品说明书。如有疑问，请及时咨询医生或药剂师。
              </p>
            </div>

            {/* 页脚 - 紧凑 */}
            <div className="mt-3 text-center pt-2 border-t border-gray-200">
              <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
                <Sparkles className="w-4 h-4 text-yellow-500" />
                <span>由小熊医生AI生成 · 祝宝宝早日康复 🧸</span>
              </div>
              <p className="text-[10px] text-gray-400 mt-1">
                生成时间：{new Date().toLocaleString('zh-CN')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
