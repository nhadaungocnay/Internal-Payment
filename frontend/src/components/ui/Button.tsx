import React from 'react';

type ButtonVariant = 'solid' | 'outline' | 'ghost' | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ variant = 'solid', children, className = '', ...props }) => {
  const baseStyles = 'px-4 py-2 rounded-md font-medium transition-colors duration-200 focus:outline-none flex items-center justify-center gap-2';
  
  let variantStyles = '';
  switch (variant) {
    case 'solid':
      variantStyles = 'bg-primary hover:bg-primary-hover text-white shadow-sm';
      break;
    case 'outline':
      variantStyles = 'border-2 border-primary text-primary hover:bg-primary hover:bg-opacity-10';
      break;
    case 'ghost':
      variantStyles = 'text-primary hover:bg-primary hover:bg-opacity-10';
      break;
    case 'danger':
      variantStyles = 'bg-red-600 hover:bg-red-700 text-white shadow-sm';
      break;
  }

  return (
    <button className={`${baseStyles} ${variantStyles} ${className}`} {...props}>
      {children}
    </button>
  );
};
