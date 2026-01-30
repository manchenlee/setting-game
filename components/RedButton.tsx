import React from 'react';

interface RedButtonProps {
  width: number;
  label?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

const RedButton: React.FC<RedButtonProps> = ({ width, label = "I AM BUTTON", onClick, className = "" }) => {
  return (
    <div 
      className={`flex justify-center items-center transition-all duration-300 ease-out ${className}`}
      style={{ width: '100%' }}
    >
      <button
        onClick={onClick}
        // Clamp min 3px (visibility) and max 555px (3 digits), but also respect max-w-full for mobile
        style={{ 
          width: `${Math.max(3, Math.min(555, width))}px`, 
          minWidth: '0px',
          padding: '0px', }}
        className="h-[50px] max-w-full bg-red-600 hover:bg-red-700 active:scale-95 text-white text-xl font-bold border-b-4 border-red-800 rounded-full transition-all flex items-center justify-center overflow-hidden whitespace-nowrap px-4 cursor-not-allowed"
      >
        {label}
      </button>
    </div>
  );
};

export default RedButton;