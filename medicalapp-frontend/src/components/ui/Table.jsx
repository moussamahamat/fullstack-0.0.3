
import React from 'react';
import { 
  ChevronLeftIcon, 
  ChevronRightIcon, 
  ChevronDoubleLeftIcon, 
  ChevronDoubleRightIcon,
  ArrowsUpDownIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  DocumentTextIcon,
  UserIcon,
  CalendarIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { cn } from '../../utils/cn';
import { Button } from './Button';

const Table = React.forwardRef(({ className, ...props }, ref) => (
  <div className="w-full overflow-hidden bg-white rounded-xl shadow-sm border border-gray-200">
    <div className="overflow-x-auto scrollbar-professional">
      <table
        ref={ref}
        className={cn("w-full caption-bottom text-sm border-collapse min-w-full", className)}
        {...props}
      />
    </div>
  </div>
));
Table.displayName = "Table";

const TableHeader = React.forwardRef(({ className, ...props }, ref) => (
  <thead 
    ref={ref} 
    className={cn("bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200", className)} 
    {...props} 
  />
));
TableHeader.displayName = "TableHeader";

const TableBody = React.forwardRef(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("divide-y divide-gray-100 bg-white", className)}
    {...props}
  />
));
TableBody.displayName = "TableBody";

const TableRow = React.forwardRef(({ className, hover = true, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      "border-b border-gray-100 transition-all duration-200 ease-in-out",
      hover && "hover:bg-blue-50/50 hover:shadow-sm",
      className
    )}
    {...props}
  />
));
TableRow.displayName = "TableRow";

const TableHead = React.forwardRef(({ 
  className, 
  sortable = false,
  sorted = null,
  onSort,
  children,
  align = "left",
  ...props 
}, ref) => (
  <th
    ref={ref}
    className={cn(
      "px-4 lg:px-6 py-4 font-semibold text-gray-800 bg-gradient-to-r from-gray-50 to-gray-100",
      "text-xs lg:text-sm uppercase tracking-wider leading-tight",
      align === "left" && "text-left",
      align === "center" && "text-center",
      align === "right" && "text-right",
      sortable && "cursor-pointer hover:bg-gray-200/60 select-none transition-all duration-200",
      "border-b border-gray-200 first:rounded-tl-xl last:rounded-tr-xl",
      className
    )}
    onClick={sortable ? onSort : undefined}
    {...props}
  >
    <div className={cn(
      "flex items-center gap-2",
      align === "center" && "justify-center",
      align === "right" && "justify-end"
    )}>
      <span className="font-medium">{children}</span>
      {sortable && (
        <ArrowsUpDownIcon 
          className={cn(
            "h-4 w-4 transition-all duration-200",
            sorted ? "text-blue-600 scale-110" : "text-gray-400 hover:text-gray-600"
          )} 
        />
      )}
    </div>
  </th>
));
TableHead.displayName = "TableHead";

const TableCell = React.forwardRef(({ 
  className, 
  align = "left", 
  variant = "default",
  truncate = false,
  ...props 
}, ref) => (
  <td
    ref={ref}
    className={cn(
      "px-4 lg:px-6 py-4 align-middle transition-colors duration-200",
      "text-sm lg:text-base leading-relaxed",
      align === "left" && "text-left",
      align === "center" && "text-center", 
      align === "right" && "text-right",
      variant === "default" && "text-gray-700",
      variant === "muted" && "text-gray-500",
      variant === "emphasis" && "text-gray-900 font-medium",
      truncate && "max-w-[200px] truncate",
      className
    )}
    {...props}
  />
));
TableCell.displayName = "TableCell";

// Professional Status Badge Component
const StatusBadge = ({ status, variant = "default", size = "sm" }) => {
  const variants = {
    success: "bg-emerald-100 text-emerald-800 border-emerald-200",
    warning: "bg-amber-100 text-amber-800 border-amber-200", 
    error: "bg-red-100 text-red-800 border-red-200",
    info: "bg-blue-100 text-blue-800 border-blue-200",
    default: "bg-gray-100 text-gray-800 border-gray-200"
  };

  const sizes = {
    xs: "px-2 py-1 text-xs",
    sm: "px-3 py-1.5 text-xs lg:text-sm",
    md: "px-4 py-2 text-sm lg:text-base"
  };

  return (
    <span className={cn(
      "inline-flex items-center font-medium rounded-full border transition-all duration-200",
      "shadow-sm hover:shadow-md",
      variants[variant],
      sizes[size]
    )}>
      {status}
    </span>
  );
};

// Professional Action Buttons
const ActionButton = ({ icon: Icon, onClick, variant = "view", disabled = false, tooltip }) => {
  const variants = {
    view: "text-blue-600 hover:text-blue-800 hover:bg-blue-50",
    edit: "text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50", 
    delete: "text-red-600 hover:text-red-800 hover:bg-red-50",
    download: "text-purple-600 hover:text-purple-800 hover:bg-purple-50"
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={tooltip}
      className={cn(
        "p-2 rounded-lg transition-all duration-200 transform hover:scale-105",
        "border border-transparent hover:border-current/20",
        "focus:outline-none focus:ring-2 focus:ring-current/20 focus:ring-offset-2",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100",
        variants[variant]
      )}
    >
      <Icon className="h-4 w-4 lg:h-5 lg:w-5" />
    </button>
  );
};

// Professional Table Actions Group
const TableActions = ({ actions = [] }) => (
  <div className="flex items-center justify-end gap-1 lg:gap-2">
    {actions.map((action, index) => (
      <ActionButton key={index} {...action} />
    ))}
  </div>
);

// Enhanced Pagination Component
const TablePagination = ({ 
  currentPage, 
  totalPages, 
  itemsPerPage, 
  totalItems,
  onPageChange,
  onItemsPerPageChange,
  itemsPerPageOptions = [5, 10, 20, 50, 100],
  showInfo = true,
  showItemsPerPage = true
}) => {
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div className="flex flex-col lg:flex-row items-center justify-between gap-4 px-4 lg:px-6 py-4 bg-gray-50/50 border-t border-gray-200">
      {/* Items per page selector */}
      {showItemsPerPage && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700 whitespace-nowrap">
            Items per page:
          </span>
          <select
            value={itemsPerPage}
            onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
            className={cn(
              "rounded-lg border border-gray-300 px-3 py-2 text-sm",
              "bg-white text-gray-900 font-medium",
              "focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20",
              "hover:border-gray-400 transition-all duration-200"
            )}
          >
            {itemsPerPageOptions.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
      )}

      {/* Pagination info and controls */}
      <div className="flex items-center gap-4">
        {showInfo && (
          <span className="text-sm font-medium text-gray-700 whitespace-nowrap">
            {startItem}-{endItem} of {totalItems.toLocaleString()}
          </span>
        )}
        
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
            className="p-2"
            title="First page"
          >
            <ChevronDoubleLeftIcon className="h-4 w-4" />
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-2"
            title="Previous page"
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </Button>

          {/* Page numbers */}
          <div className="hidden lg:flex items-center gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }

              return (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? "primary" : "outline"}
                  size="sm"
                  onClick={() => onPageChange(pageNum)}
                  className="min-w-[40px] px-3 py-2"
                >
                  {pageNum}
                </Button>
              );
            })}
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-2"
            title="Next page"
          >
            <ChevronRightIcon className="h-4 w-4" />
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
            className="p-2"
            title="Last page"
          >
            <ChevronDoubleRightIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

// Professional Empty State
const EmptyState = ({ 
  icon: Icon = DocumentTextIcon,
  title = "No data found",
  description = "There are no items to display.",
  action,
  searchTerm
}) => (
  <TableRow hover={false}>
    <TableCell colSpan="100%" className="py-16 text-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
          <Icon className="w-8 h-8 text-gray-400" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-gray-900">
            {searchTerm ? `No results for "${searchTerm}"` : title}
          </h3>
          <p className="text-gray-500 max-w-md">
            {searchTerm 
              ? "Try adjusting your search terms or filters."
              : description
            }
          </p>
        </div>
        {action && (
          <div className="mt-4">
            {action}
          </div>
        )}
      </div>
    </TableCell>
  </TableRow>
);

// Professional Loading State
const LoadingState = ({ rows = 5, columns = 6 }) => (
  <>
    {Array.from({ length: rows }, (_, i) => (
      <TableRow key={i} hover={false}>
        {Array.from({ length: columns }, (_, j) => (
          <TableCell key={j}>
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
          </TableCell>
        ))}
      </TableRow>
    ))}
  </>
);

export { 
  Table, 
  TableHeader, 
  TableBody, 
  TableHead, 
  TableRow, 
  TableCell,
  TablePagination,
  TableActions,
  ActionButton,
  StatusBadge,
  EmptyState,
  LoadingState
};
