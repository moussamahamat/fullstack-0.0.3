// hooks/useDeleteConfirmation.js
import { useState } from 'react';
import { showSuccess, showError, showLoading } from '../utils/toast';
import { toast } from 'react-hot-toast';

const useDeleteConfirmation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [deleteConfig, setDeleteConfig] = useState({});

  const openDeleteConfirmation = (config) => {
    setDeleteConfig(config);
    setIsOpen(true);
  };

  const closeDeleteConfirmation = () => {
    if (!isLoading) {
      setIsOpen(false);
      setDeleteConfig({});
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfig.onDelete) return;

    setIsLoading(true);
    const toastId = showLoading(deleteConfig.loadingMessage || "Deleting…");

    try {
      await deleteConfig.onDelete();
      toast.dismiss(toastId);
      showSuccess(deleteConfig.successMessage || "Item deleted successfully.");
      closeDeleteConfirmation();
    } catch (error) {
      toast.dismiss(toastId);
      showError(deleteConfig.errorMessage || "Failed to delete item.");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isOpen,
    isLoading,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  };
};

export default useDeleteConfirmation;
