import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import { XMarkIcon } from "@heroicons/react/24/outline";

const SecretaryDetail = ({ secretary, closeModal }) => {
  const modalRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  return (
    <div ref={modalRef} className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Secretary Details</h3>
        <button
          onClick={closeModal}
          className="text-gray-400 hover:text-gray-600 p-1 rounded hover:bg-gray-100"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-sm text-gray-700 mb-1">First Name</label>
            <p className="text-gray-900 text-sm p-2 bg-gray-50 rounded border">
              {secretary.first_name || 'N/A'}
            </p>
          </div>
          <div>
            <label className="block font-medium text-sm text-gray-700 mb-1">Last Name</label>
            <p className="text-gray-900 text-sm p-2 bg-gray-50 rounded border">
              {secretary.last_name || 'N/A'}
            </p>
          </div>
        </div>

        <div>
          <label className="block font-medium text-sm text-gray-700 mb-1">Email</label>
          <p className="text-gray-900 text-sm p-2 bg-gray-50 rounded border">
            {secretary.email || 'N/A'}
          </p>
        </div>

        <div>
          <label className="block font-medium text-sm text-gray-700 mb-1">Phone Number</label>
          <p className="text-gray-900 text-sm p-2 bg-gray-50 rounded border">
            {secretary.phone_number || 'N/A'}
          </p>
        </div>

        <div>
          <label className="block font-medium text-sm text-gray-700 mb-1">Address</label>
          <p className="text-gray-900 text-sm p-2 bg-gray-50 rounded border">
            {secretary.address || 'N/A'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-sm text-gray-700 mb-1">Gender</label>
            <p className="text-gray-900 text-sm p-2 bg-gray-50 rounded border capitalize">
              {secretary.gender || 'N/A'}
            </p>
          </div>
          <div>
            <label className="block font-medium text-sm text-gray-700 mb-1">Date of Birth</label>
            <p className="text-gray-900 text-sm p-2 bg-gray-50 rounded border">
              {secretary.date_of_birth || 'N/A'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-sm text-gray-700 mb-1">Role</label>
            <p className="text-gray-900 text-sm p-2 bg-blue-50 rounded border capitalize">
              {secretary.role || 'N/A'}
            </p>
          </div>
          <div>
            <label className="block font-medium text-sm text-gray-700 mb-1">User ID</label>
            <p className="text-gray-900 text-sm p-2 bg-gray-50 rounded border">
              #{secretary.id || 'N/A'}
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button
            onClick={closeModal}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default SecretaryDetail;