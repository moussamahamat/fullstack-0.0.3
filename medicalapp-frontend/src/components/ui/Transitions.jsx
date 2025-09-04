import React from 'react';

// Fade transition wrapper
export const FadeTransition = ({ 
  children, 
  isVisible = true, 
  duration = "200ms" 
}) => (
  <div 
    className={`transition-opacity duration-${duration} ${
      isVisible ? 'opacity-100' : 'opacity-0'
    }`}
    style={{ transitionDuration: duration }}
  >
    {children}
  </div>
);

// Slide in from right
export const SlideInRight = ({ children, isVisible = true }) => (
  <div 
    className={`transform transition-transform duration-300 ease-out ${
      isVisible ? 'translate-x-0' : 'translate-x-full'
    }`}
  >
    {children}
  </div>
);

// Slide in from left
export const SlideInLeft = ({ children, isVisible = true }) => (
  <div 
    className={`transform transition-transform duration-300 ease-out ${
      isVisible ? 'translate-x-0' : '-translate-x-full'
    }`}
  >
    {children}
  </div>
);

// Scale transition
export const ScaleTransition = ({ children, isVisible = true }) => (
  <div 
    className={`transform transition-transform duration-200 ease-out ${
      isVisible ? 'scale-100' : 'scale-95'
    }`}
  >
    {children}
  </div>
);

// Stagger animations for lists
export const StaggeredList = ({ children, delay = 50 }) => {
  const childrenArray = React.Children.toArray(children);
  
  return (
    <>
      {childrenArray.map((child, index) => (
        <div
          key={index}
          className="animate-fadeInUp"
          style={{
            animationDelay: `${index * delay}ms`,
            animationFillMode: 'both'
          }}
        >
          {child}
        </div>
      ))}
    </>
  );
};

// Smooth height transition
export const HeightTransition = ({ children, isExpanded = true }) => (
  <div className={`overflow-hidden transition-all duration-300 ease-in-out ${
    isExpanded ? 'max-h-screen' : 'max-h-0'
  }`}>
    {children}
  </div>
);