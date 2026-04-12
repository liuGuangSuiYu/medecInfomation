import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalculationMethod, UserInput, CalculationResult } from './types';
import { calculateByWeight, calculateByBSA, calculateByAdultDose, calculateByAge } from './utils/calculations';
import { generateMedicationGuide } from './services/geminiService';
import { MethodSelector } from './components/MethodSelector';
import { InputField } from './components/InputField';
import { Icons } from './components/Icons';
import { AiAdvisor } from './components/AiAdvisor';
import { MedicationGuide } from './components/MedicationGuide';
import giveHelperHtml from './giveHelper/index.html?raw';
import tcmMedicineInfoHtml from "./useExample/tcm_medicine_info.html?raw";
import qingyanJiereOralLiquidDoseHtml from './useExample/qingyan_jiere_oral_liquid_dose.html?raw';
import feireKechuanOralLiquidDoseHtml from './useExample/feire_kechuan_oral_liquid_dose.html?raw';
import chiqiaoQingreGranulesDoseHtml from './useExample/chiqiao_qingre_granules_dose.html?raw';
import xiaojiZhikeOralLiquidDoseHtml from './useExample/xiaoji_zhike_oral_liquid_dose.html?raw';
import xiaoerGanmaoGranulesDoseHtml from './useExample/xiaoer_ganmao_granules_dose.html?raw';
import jianpiHuajiOralLiquidDoseHtml from './useExample/jianpi_huaji_oral_liquid_dose.html?raw';
import guangpuZhixieOralLiquidDoseHtml from './useExample/guangpu_zhixie_oral_liquid_dose.html?raw';
import lingzhuPowderDoseHtml from './useExample/lingzhu_powder_dose.html?raw';

const injectTcmSwipeBridge = (html: string) => {
  if (html.includes('__LD_TCM_SWIPE_BRIDGE__')) return html;

  const script = `<script>
(()=> {
  const MARK = '__LD_TCM_SWIPE_BRIDGE__';
  window[MARK] = true;
  let startX = 0;
  let startY = 0;
  let tracking = false;
  const getThreshold = () => Math.max(60, Math.floor(window.innerWidth * 0.18));
  
  // Touch events
  window.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    tracking = true;
  }, { passive: true });
  window.addEventListener('touchend', (e) => {
    if (!tracking) return;
    tracking = false;
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    const threshold = getThreshold();
    if (Math.abs(dx) <= threshold) return;
    if (Math.abs(dx) <= Math.abs(dy)) return;
    window.parent?.postMessage({ __LD_TCM__: 'swipe', dir: dx < 0 ? 'left' : 'right' }, '*');
  }, { passive: true });

  // Mouse events for PC compatibility
  let isMouseDown = false;
  window.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || (e.target && e.target.closest('input, textarea, select, button, a'))) return;
    startX = e.clientX;
    startY = e.clientY;
    isMouseDown = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (!isMouseDown) return;
    isMouseDown = false;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const threshold = getThreshold();
    if (Math.abs(dx) <= threshold) return;
    if (Math.abs(dx) <= Math.abs(dy)) return;
    window.parent?.postMessage({ __LD_TCM__: 'swipe', dir: dx < 0 ? 'left' : 'right' }, '*');
  });
})();
</script>`;

  if (html.includes('</body>')) return html.replace('</body>', `${script}</body>`);
  return `${html}\n${script}`;
};

const tcmDetailPages: Record<string, string> = {
  'qingyan_jiere_oral_liquid_dose.html': qingyanJiereOralLiquidDoseHtml,
  'feire_kechuan_oral_liquid_dose.html': feireKechuanOralLiquidDoseHtml,
  'chiqiao_qingre_granules_dose.html': chiqiaoQingreGranulesDoseHtml,
  'xiaoji_zhike_oral_liquid_dose.html': xiaojiZhikeOralLiquidDoseHtml,
  'xiaoer_ganmao_granules_dose.html': xiaoerGanmaoGranulesDoseHtml,
  'jianpi_huaji_oral_liquid_dose.html': jianpiHuajiOralLiquidDoseHtml,
  'guangpu_zhixie_oral_liquid_dose.html': guangpuZhixieOralLiquidDoseHtml,
  'lingzhu_powder_dose.html': lingzhuPowderDoseHtml,
};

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
  const [showHelperModal, setShowHelperModal] = useState(false);
  const [showTcmDetailModal, setShowTcmDetailModal] = useState(false);
  const [tcmDetailHtml, setTcmDetailHtml] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<0 | 1>(0);
  const pagerRef = useRef<HTMLDivElement>(null);
  const [pagerIndex, setPagerIndex] = useState<0 | 1 | 2 | 3>(1);
  const pagerIndexRef = useRef<0 | 1 | 2 | 3>(1);
  const pagerPointerIdRef = useRef<number | null>(null);
  const pagerIndexAtStartRef = useRef<0 | 1 | 2 | 3>(1);
  const pagerStartRef = useRef({ x: 0, y: 0 });
  const pagerDxRef = useRef(0);
  const pagerDraggingRef = useRef(false);
  const pagerSwipingRef = useRef(false);
  const helperButtonRef = useRef<HTMLButtonElement>(null);
  const helperInitializedRef = useRef(false);
  const helperDraggingRef = useRef(false);
  const helperPointerIdRef = useRef<number | null>(null);
  const helperPointerOffsetRef = useRef({ dx: 0, dy: 0 });
  const helperMovedRef = useRef(false);
  const helperPosRef = useRef({ x: 0, y: 0 });
  const helperDirRef = useRef<'right' | 'down' | 'left' | 'up'>('down');
  const tcmMedicineInfoSrcDoc = useMemo(() => injectTcmSwipeBridge(tcmMedicineInfoHtml), [tcmMedicineInfoHtml]);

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

  useEffect(() => {
    pagerIndexRef.current = pagerIndex;
  }, [pagerIndex]);

  const setPagerIndexWithTransform = (nextIndex: 0 | 1 | 2 | 3, withTransition: boolean) => {
    const el = pagerRef.current;
    if (!el) return;
    const width = window.innerWidth;
    pagerIndexRef.current = nextIndex;
    setPagerIndex(nextIndex);
    el.style.transition = withTransition ? 'transform 260ms ease' : 'none';
    el.style.transform = `translate3d(${-nextIndex * width}px, 0, 0)`;
  };

  useEffect(() => {
    const el = pagerRef.current;
    if (!el) return;

    setPagerIndexWithTransform(pagerIndexRef.current, false);

    const handleResize = () => setPagerIndexWithTransform(pagerIndexRef.current, false);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const el = pagerRef.current;
    if (!el) return;

    const handleTransitionEnd = (ev: TransitionEvent) => {
      if (ev.propertyName !== 'transform') return;
      const width = window.innerWidth;
      const current = pagerIndexRef.current;
      if (current === 0) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${-2 * width}px, 0, 0)`;
        pagerIndexRef.current = 2;
        setPagerIndex(2);
        setActivePage(1);
      } else if (current === 3) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${-1 * width}px, 0, 0)`;
        pagerIndexRef.current = 1;
        setPagerIndex(1);
        setActivePage(0);
      }
    };

    el.addEventListener('transitionend', handleTransitionEnd);
    return () => el.removeEventListener('transitionend', handleTransitionEnd);
  }, []);

  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      const data = ev.data as any;
      if (!data || (data.__LD_TCM__ !== 'swipe' && data.__LD_TCM__ !== 'open')) return;
      if (data.__LD_TCM__ === 'open') {
        const link = data.link;
        if (typeof link !== 'string') return;
        const html = tcmDetailPages[link];
        if (!html) return;
        setTcmDetailHtml(html);
        setShowTcmDetailModal(true);
        return;
      }

      if (showTcmDetailModal) return;
      if (activePage !== 1) return;
      if (data.dir !== 'left' && data.dir !== 'right') return;
      const current = pagerIndexRef.current;

      if (data.dir === 'left') {
        setActivePage(0);
        const nextIndex: 0 | 1 | 2 | 3 = current === 0 ? 1 : 3;
        setPagerIndexWithTransform(nextIndex, true);
        return;
      }

      setActivePage(0);
      if (current === 0) {
        setPagerIndexWithTransform(2, false);
        requestAnimationFrame(() => setPagerIndexWithTransform(1, true));
        return;
      }

      setPagerIndexWithTransform(1, true);
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [activePage, showTcmDetailModal]);

  const handlePagerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (showGuideModal || showHelperModal || showTcmDetailModal) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('input, textarea, select, button, a')) return;

    pagerPointerIdRef.current = e.pointerId;
    pagerStartRef.current = { x: e.clientX, y: e.clientY };
    pagerDxRef.current = 0;
    pagerIndexAtStartRef.current = pagerIndexRef.current;
    pagerSwipingRef.current = false;
    pagerDraggingRef.current = true;
    pagerRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePagerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pagerDraggingRef.current) return;
    if (pagerPointerIdRef.current !== e.pointerId) return;

    const start = pagerStartRef.current;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (!pagerSwipingRef.current) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        pagerSwipingRef.current = true;
      } else {
        return;
      }
    }

    e.preventDefault();
    pagerDxRef.current = dx;

    const width = window.innerWidth;
    const base = -pagerIndexAtStartRef.current * width;
    const min = -3 * width;
    const max = 0;
    const next = Math.max(min, Math.min(max, base + dx));
    const el = pagerRef.current;
    if (!el) return;
    el.style.transition = 'none';
    el.style.transform = `translate3d(${next}px, 0, 0)`;
  };

  const handlePagerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pagerPointerIdRef.current !== e.pointerId) return;
    pagerRef.current?.releasePointerCapture(e.pointerId);
    pagerPointerIdRef.current = null;
    pagerDraggingRef.current = false;

    if (!pagerSwipingRef.current) return;
    pagerSwipingRef.current = false;

    const width = window.innerWidth;
    const dx = pagerDxRef.current;
    const threshold = width * 0.18;
    if (Math.abs(dx) <= threshold) {
      setPagerIndexWithTransform(pagerIndexAtStartRef.current, true);
      return;
    }

    if (activePage === 0) {
      const nextIndex: 0 | 1 | 2 | 3 = dx < 0 ? 2 : 0;
      setActivePage(1);
      setPagerIndexWithTransform(nextIndex, true);
      return;
    }

    const nextIndex: 0 | 1 | 2 | 3 = dx < 0 ? 3 : 1;
    setActivePage(0);
    setPagerIndexWithTransform(nextIndex, true);
  };

  useEffect(() => {
    const el = helperButtonRef.current;
    if (!el) return;
    const size = 56;
    const edgePadding = 12;
    const topReserved = 80;

    const getBounds = () => {
      const xMin = edgePadding;
      const xMax = Math.max(xMin, window.innerWidth - size - edgePadding);
      const yMin = topReserved;
      const yMax = Math.max(yMin, window.innerHeight - size - edgePadding);
      return { xMin, xMax, yMin, yMax };
    };

    const applyTransform = () => {
      const { x, y } = helperPosRef.current;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const snapToNearestEdge = () => {
      const { xMin, xMax, yMin, yMax } = getBounds();
      const { x, y } = helperPosRef.current;
      const distLeft = Math.abs(x - xMin);
      const distRight = Math.abs(x - xMax);
      const distTop = Math.abs(y - yMin);
      const distBottom = Math.abs(y - yMax);

      const minDist = Math.min(distLeft, distRight, distTop, distBottom);
      if (minDist === distTop) {
        helperPosRef.current = { x: Math.min(xMax, Math.max(xMin, x)), y: yMin };
        helperDirRef.current = 'right';
      } else if (minDist === distRight) {
        helperPosRef.current = { x: xMax, y: Math.min(yMax, Math.max(yMin, y)) };
        helperDirRef.current = 'down';
      } else if (minDist === distBottom) {
        helperPosRef.current = { x: Math.min(xMax, Math.max(xMin, x)), y: yMax };
        helperDirRef.current = 'left';
      } else {
        helperPosRef.current = { x: xMin, y: Math.min(yMax, Math.max(yMin, y)) };
        helperDirRef.current = 'up';
      }
      applyTransform();
    };

    if (!helperInitializedRef.current) {
      const { xMax, yMin } = getBounds();
      helperPosRef.current = { x: xMax, y: Math.min(yMin + 16, window.innerHeight - size - edgePadding) };
      helperDirRef.current = 'down';
      helperInitializedRef.current = true;
      applyTransform();
    }

    let rafId = 0;
    const speed = 0.8;
    const tick = () => {
      if (!helperDraggingRef.current && !showHelperModal) {
        const { xMin, xMax, yMin, yMax } = getBounds();
        let { x, y } = helperPosRef.current;
        switch (helperDirRef.current) {
          case 'down':
            y += speed;
            if (y >= yMax) {
              y = yMax;
              helperDirRef.current = 'left';
            }
            break;
          case 'left':
            x -= speed;
            if (x <= xMin) {
              x = xMin;
              helperDirRef.current = 'up';
            }
            break;
          case 'up':
            y -= speed;
            if (y <= yMin) {
              y = yMin;
              helperDirRef.current = 'right';
            }
            break;
          case 'right':
            x += speed;
            if (x >= xMax) {
              x = xMax;
              helperDirRef.current = 'down';
            }
            break;
        }
        helperPosRef.current = { x, y };
        applyTransform();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const handleResize = () => snapToNearestEdge();

    window.addEventListener('resize', handleResize);
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.cancelAnimationFrame(rafId);
    };
  }, [showHelperModal]);

  const handleDotClick = (page: 0 | 1) => {
    const targetIndex: 0 | 1 | 2 | 3 = page === 0 ? 1 : 2;
    setActivePage(page);
    setPagerIndexWithTransform(targetIndex, true);
  };

  const handleHelperPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = helperButtonRef.current;
    if (!el) return;
    helperDraggingRef.current = true;
    helperMovedRef.current = false;
    helperPointerIdRef.current = e.pointerId;
    el.setPointerCapture(e.pointerId);

    const rect = el.getBoundingClientRect();
    helperPointerOffsetRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
  };

  const handleHelperPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!helperDraggingRef.current) return;
    if (helperPointerIdRef.current !== e.pointerId) return;
    const el = helperButtonRef.current;
    if (!el) return;

    const size = 56;
    const edgePadding = 12;
    const topReserved = 80;
    const xMin = edgePadding;
    const xMax = Math.max(xMin, window.innerWidth - size - edgePadding);
    const yMin = topReserved;
    const yMax = Math.max(yMin, window.innerHeight - size - edgePadding);

    const { dx, dy } = helperPointerOffsetRef.current;
    const nextX = Math.min(xMax, Math.max(xMin, e.clientX - dx));
    const nextY = Math.min(yMax, Math.max(yMin, e.clientY - dy));
    const prev = helperPosRef.current;

    if (!helperMovedRef.current) {
      const moved = Math.abs(nextX - prev.x) + Math.abs(nextY - prev.y);
      if (moved > 6) helperMovedRef.current = true;
    }

    helperPosRef.current = { x: nextX, y: nextY };
    el.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
  };

  const handleHelperPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (helperPointerIdRef.current !== e.pointerId) return;
    const el = helperButtonRef.current;
    if (el) el.releasePointerCapture(e.pointerId);

    helperDraggingRef.current = false;
    helperPointerIdRef.current = null;

    const size = 56;
    const edgePadding = 12;
    const topReserved = 80;
    const xMin = edgePadding;
    const xMax = Math.max(xMin, window.innerWidth - size - edgePadding);
    const yMin = topReserved;
    const yMax = Math.max(yMin, window.innerHeight - size - edgePadding);
    const { x, y } = helperPosRef.current;
    const distLeft = Math.abs(x - xMin);
    const distRight = Math.abs(x - xMax);
    const distTop = Math.abs(y - yMin);
    const distBottom = Math.abs(y - yMax);
    const minDist = Math.min(distLeft, distRight, distTop, distBottom);

    if (minDist === distTop) {
      helperPosRef.current = { x: Math.min(xMax, Math.max(xMin, x)), y: yMin };
      helperDirRef.current = 'right';
    } else if (minDist === distRight) {
      helperPosRef.current = { x: xMax, y: Math.min(yMax, Math.max(yMin, y)) };
      helperDirRef.current = 'down';
    } else if (minDist === distBottom) {
      helperPosRef.current = { x: Math.min(xMax, Math.max(xMin, x)), y: yMax };
      helperDirRef.current = 'left';
    } else {
      helperPosRef.current = { x: xMin, y: Math.min(yMax, Math.max(yMin, y)) };
      helperDirRef.current = 'up';
    }

    if (el) {
      const { x: snappedX, y: snappedY } = helperPosRef.current;
      el.style.transform = `translate3d(${snappedX}px, ${snappedY}px, 0)`;
    }

    if (!helperMovedRef.current) setShowHelperModal(true);
  };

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
    <div className="h-screen w-screen overflow-hidden">
      <div
        ref={pagerRef}
        className="flex h-full"
        style={{ width: '400vw', willChange: 'transform', touchAction: 'pan-y' as any }}
        onPointerDown={handlePagerPointerDown}
        onPointerMove={handlePagerPointerMove}
        onPointerUp={handlePagerPointerUp}
        onPointerCancel={handlePagerPointerUp}
      >
        <div className="w-screen h-full bg-white overflow-hidden relative">
          <iframe
            className="w-full h-full border-0"
            sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
            srcDoc={tcmMedicineInfoSrcDoc}
          />
        </div>

        <div className="w-screen h-full overflow-y-auto">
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
          </div>
        </div>

        <div className="w-screen h-full bg-white overflow-hidden relative">
          <iframe
            className="w-full h-full border-0"
            sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
            srcDoc={tcmMedicineInfoSrcDoc}
          />
        </div>

        <div className="w-screen h-full overflow-y-auto">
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
          </div>
        </div>
      </div>

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-white/60 backdrop-blur-md border border-white/70 shadow px-3 py-2 rounded-full">
        <button
          type="button"
          onClick={() => handleDotClick(0)}
          className={`w-2.5 h-2.5 rounded-full ${activePage === 0 ? 'bg-toy-blue' : 'bg-gray-300'}`}
          aria-label="第一个页面"
        />
        <button
          type="button"
          onClick={() => handleDotClick(1)}
          className={`w-2.5 h-2.5 rounded-full ${activePage === 1 ? 'bg-toy-blue' : 'bg-gray-300'}`}
          aria-label="第二个页面"
        />
      </div>

      {activePage === 0 && <AiAdvisor />}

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
      
      {showHelperModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
          <div className="bg-white w-[96vw] h-[90vh] max-w-5xl rounded-2xl overflow-hidden shadow-2xl relative">
            <button
              onClick={() => setShowHelperModal(false)}
              className="absolute top-3 right-3 bg-gray-800 text-white px-3 py-1 rounded-full text-sm"
            >
              关闭
            </button>
            <iframe
              className="w-full h-full"
              sandbox="allow-scripts allow-same-origin allow-modals"
              srcDoc={giveHelperHtml}
            />
          </div>
        </div>
      )}

      {showTcmDetailModal && tcmDetailHtml && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
          <div className="bg-white w-[96vw] h-[90vh] max-w-5xl rounded-2xl overflow-hidden shadow-2xl relative">
            <button
              onClick={() => {
                setShowTcmDetailModal(false);
                setTcmDetailHtml(null);
              }}
              className="absolute top-3 right-3 bg-gray-800 text-white px-3 py-1 rounded-full text-sm"
            >
              关闭
            </button>
            <iframe
              className="w-full h-full"
              sandbox="allow-scripts allow-same-origin allow-modals"
              srcDoc={tcmDetailHtml}
            />
          </div>
        </div>
      )}
      
      {activePage === 0 && (
        <button
          ref={helperButtonRef}
          type="button"
          onPointerDown={handleHelperPointerDown}
          onPointerMove={handleHelperPointerMove}
          onPointerUp={handleHelperPointerUp}
          onPointerCancel={handleHelperPointerUp}
          className="fixed left-0 top-0 z-40 touch-none select-none"
          style={{ width: 56, height: 56, willChange: 'transform' }}
        >
          <div className="w-full h-full rounded-full bg-white/50 backdrop-blur-md border border-white/70 shadow-lg opacity-55 hover:opacity-90 transition-opacity flex items-center justify-center">
            <div className="relative w-10 h-10">
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 border border-amber-200"></div>
              <div className="absolute -top-1 left-1 w-3 h-3 rounded-full bg-amber-200 border border-amber-300"></div>
              <div className="absolute -top-1 right-1 w-3 h-3 rounded-full bg-amber-200 border border-amber-300"></div>
              <div className="absolute left-3 top-4 w-1.5 h-1.5 rounded-full bg-slate-700"></div>
              <div className="absolute right-3 top-4 w-1.5 h-1.5 rounded-full bg-slate-700"></div>
              <div className="absolute left-1/2 top-6 -translate-x-1/2 w-2.5 h-2 rounded-full bg-rose-200"></div>
              <div className="absolute left-1/2 top-[29px] -translate-x-1/2 w-4 h-3 rounded-b-full border-b-2 border-slate-600"></div>
            </div>
          </div>
        </button>
      )}
    </div>
  );
};

export default App;
