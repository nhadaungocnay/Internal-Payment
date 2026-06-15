import React, { ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'icon';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export function Button({ 
  className = '', 
  variant = 'primary', 
  size = 'md', 
  children, 
  ...props 
}: ButtonProps) {
  const baseStyle = "inline-flex items-center justify-center gap-2 font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none";
  
  const variants = {
    primary: "bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.3)]",
    secondary: "border border-white/10 text-on-surface hover:bg-white/5",
    ghost: "text-on-surface-variant hover:text-on-surface hover:bg-white/5",
    danger: "border border-status-rejected text-status-rejected hover:bg-status-rejected/10",
    icon: "text-on-surface-variant hover:bg-white/5 rounded-full"
  };

  const sizes = {
    sm: "px-3 py-1.5 text-label-md rounded-lg",
    md: "px-6 py-2.5 text-body-sm rounded-xl",
    lg: "px-8 py-3 text-body-md rounded-xl",
    icon: "p-2 rounded-full"
  };

  const variantClass = variants[variant] || variants.primary;
  const sizeClass = sizes[size] || sizes.md;

  return (
    <button 
      className={`${baseStyle} ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
