'use client';

import React from 'react';

interface PromptInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  rows?: number;
}

export default function PromptInput({
  label,
  value,
  onChange,
  placeholder = "Enter your prompt...",
  required = false,
  className = "",
  rows = 3
}: PromptInputProps) {
  return (
    <div className={`space-y-2 ${className}`}>
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        rows={rows}
        className="
          w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
          placeholder-gray-400 text-sm
        "
      />
      
      <p className="text-xs text-gray-500">
        Be specific and descriptive for better results
      </p>
    </div>
  );
}

