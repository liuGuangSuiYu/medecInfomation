import React from 'react';
import { CalculationMethod } from '../types';
import { Icons } from './Icons';

interface Props {
  currentMethod: CalculationMethod;
  onSelect: (method: CalculationMethod) => void;
}

export const MethodSelector: React.FC<Props> = ({ currentMethod, onSelect }) => {
  const methods = [
    { id: CalculationMethod.WEIGHT, label: '按体重', icon: Icons.Weight, color: 'bg-blue-100 text-blue-600', activeColor: 'bg-toy-blue text-white' },
    { id: CalculationMethod.BSA, label: '按体表面积', icon: Icons.Height, color: 'bg-green-100 text-green-600', activeColor: 'bg-green-500 text-white' },
    { id: CalculationMethod.ADULT_DOSE, label: '成人剂量', icon: Icons.Pill, color: 'bg-purple-100 text-purple-600', activeColor: 'bg-purple-500 text-white' },
    { id: CalculationMethod.AGE, label: '按年龄', icon: Icons.Baby, color: 'bg-orange-100 text-orange-600', activeColor: 'bg-orange-500 text-white' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
      {methods.map((m) => {
        const isActive = currentMethod === m.id;
        return (
          <button
            key={m.id}
            onClick={() => onSelect(m.id)}
            className={`flex flex-col items-center justify-center p-4 rounded-3xl transition-all duration-300 transform ${isActive ? `${m.activeColor} scale-105 shadow-lg shadow-blue-200/50` : `${m.color} hover:bg-opacity-80`}`}
          >
            <m.icon className={`w-8 h-8 mb-2 ${isActive ? 'animate-bounce' : ''}`} />
            <span className="font-bold text-sm md:text-base">{m.label}</span>
          </button>
        );
      })}
    </div>
  );
};