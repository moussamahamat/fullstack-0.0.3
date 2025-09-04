import { toast } from 'react-hot-toast';

// Export the toast function for direct use
export { toast };

export const showSuccess = (message = "Operation successful.") => {
  toast.success(message, {
    duration: 4000,
    position: 'top-center',
    style: {
      background: '#ECFDF5',
      color: '#065F46',
      border: '1px solid #D1FAE5',
      padding: '16px',
      fontWeight: 500,
    },
    iconTheme: {
      primary: '#10B981',
      secondary: '#ECFDF5',
    },
  });
};

export const showError = (message = "Something went wrong.") => {
  toast.error(message, {
    duration: 5000,
    position: 'top-center',
    style: {
      background: '#FEF2F2',
      color: '#991B1B',
      border: '1px solid #FECACA',
      padding: '16px',
      fontWeight: 500,
    },
    iconTheme: {
      primary: '#DC2626',
      secondary: '#FEF2F2',
    },
  });
};

export const showLoading = (message = "Processing...") =>
  toast.loading(message, {
    position: 'top-center',
    style: {
      padding: '16px',
      fontWeight: 400,
    },
  });
