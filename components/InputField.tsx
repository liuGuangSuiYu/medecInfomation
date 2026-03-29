import React from 'react';

interface InputFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  unit?: string;
  icon?: React.ReactNode;
  type?: string;
}

export const InputField: React.FC<InputFieldProps> = ({ 
  label, value, onChange, placeholder, unit, icon, type = "number" 
}) => {
  return (
    <div className="mb-4">
      <label className="block text-gray-700 text-sm font-bold mb-2 ml-1">
        {label}
      </label>
      <div className="relative flex items-center">
        {icon && (
          <div className="absolute left-3 text-toy-blue">
            {icon}
          </div>
        )}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full ${icon ? 'pl-10' : 'pl-4'} pr-12 py-3 rounded-2xl border-2 border-blue-100 focus:border-toy-blue focus:ring-2 focus:ring-blue-200 outline-none transition-all text-lg text-gray-700 bg-white shadow-sm`}
          placeholder={placeholder}
        />
        {unit && (
          <div className="absolute right-4 text-gray-400 font-medium pointer-events-none">
            {unit}
          </div>
        )}
      </div>
    </div>
  );
};