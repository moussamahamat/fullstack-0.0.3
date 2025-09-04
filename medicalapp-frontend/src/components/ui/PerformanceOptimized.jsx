import React, { Suspense, lazy } from 'react';
import { CompactLoading } from './LoadingStates';

// Lazy loading wrapper component
export const LazyComponent = ({ 
  component: Component, 
  fallback = <CompactLoading />,
  ...props 
}) => (
  <Suspense fallback={fallback}>
    <Component {...props} />
  </Suspense>
);

// Virtualized list component for large datasets
export const VirtualizedList = ({ 
  items, 
  renderItem, 
  height = 400,
  itemHeight = 50 
}) => {
  const [startIndex, setStartIndex] = React.useState(0);
  const [endIndex, setEndIndex] = React.useState(Math.ceil(height / itemHeight));
  
  const visibleItems = items.slice(startIndex, endIndex);
  
  const handleScroll = (e) => {
    const scrollTop = e.target.scrollTop;
    const newStartIndex = Math.floor(scrollTop / itemHeight);
    const newEndIndex = Math.min(
      newStartIndex + Math.ceil(height / itemHeight) + 1,
      items.length
    );
    
    setStartIndex(newStartIndex);
    setEndIndex(newEndIndex);
  };
  
  return (
    <div 
      style={{ height }}
      className="overflow-auto"
      onScroll={handleScroll}
    >
      <div style={{ height: items.length * itemHeight, position: 'relative' }}>
        {visibleItems.map((item, index) => (
          <div
            key={startIndex + index}
            style={{
              position: 'absolute',
              top: (startIndex + index) * itemHeight,
              height: itemHeight,
              width: '100%'
            }}
          >
            {renderItem(item, startIndex + index)}
          </div>
        ))}
      </div>
    </div>
  );
};

// Memoized wrapper to prevent unnecessary re-renders
export const MemoizedComponent = React.memo(({ children, dependencies = [] }) => {
  return React.useMemo(() => children, dependencies);
});

// Debounced input component
export const DebouncedInput = ({ 
  value, 
  onChange, 
  delay = 300, 
  ...props 
}) => {
  const [debouncedValue, setDebouncedValue] = React.useState(value);
  
  React.useEffect(() => {
    const handler = setTimeout(() => {
      onChange(debouncedValue);
    }, delay);
    
    return () => {
      clearTimeout(handler);
    };
  }, [debouncedValue, onChange, delay]);
  
  return (
    <input
      {...props}
      value={debouncedValue}
      onChange={(e) => setDebouncedValue(e.target.value)}
    />
  );
};