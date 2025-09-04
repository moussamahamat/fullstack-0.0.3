import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  IdentificationIcon,
  EnvelopeIcon,
  PhoneIcon,
  UserCircleIcon,
  MapPinIcon,
  CalendarIcon,
  KeyIcon,
  UserIcon,
} from "@heroicons/react/24/outline";

const UserDetail = ({ user, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!user) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black bg-opacity-40 backdrop-blur-sm px-4 overflow-y-auto">
      <div ref={modalRef} className="bg-white w-full max-w-xl rounded-md shadow-2xl mt-20 mb-10 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition"
          aria-label="Close"
        >
          <XMarkIcon className="h-6 w-6" />
        </button>

        {/* Header */}
        <div className="border-b px-6 py-4">
          <h2 className="text-base font-semibold text-center text-gray-800 flex items-center justify-center gap-2">
            <UserCircleIcon className="h-6 w-6 text-gray-500" />
            User Details
          </h2>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-4 text-gray-700 text-[15px]">
          <div className="flex items-center gap-2">
            <IdentificationIcon className="h-5 w-5 text-gray-500" />
            <span className="font-medium">ID:</span> {user.id}
          </div>

          <div className="flex items-center gap-2">
            <UserIcon className="h-5 w-5 text-gray-500" />
            <span className="font-medium">Name:</span> {user.first_name} {user.last_name}
          </div>

          <div className="flex items-center gap-2">
            <EnvelopeIcon className="h-5 w-5 text-gray-500" />
            <span className="font-medium">Email:</span> {user.email}
          </div>

          <div className="flex items-center gap-2">
            <PhoneIcon className="h-5 w-5 text-gray-500" />
            <span className="font-medium">Phone:</span> {user.phone_number || "N/A"}
          </div>

          <div className="flex items-center gap-2">
            <UserCircleIcon className="h-5 w-5 text-gray-500" />
            <span className="font-medium">Role:</span> {user.role}
          </div>

          <div className="flex items-center gap-2">
            <UserCircleIcon className="h-5 w-5 text-gray-500" />
            <span className="font-medium">Gender:</span> {user.gender || "N/A"}
          </div>

          <div className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-gray-500" />
            <span className="font-medium">Date of Birth:</span> {user.date_of_birth || "N/A"}
          </div>

          <div className="flex items-start gap-2">
            <MapPinIcon className="h-5 w-5 text-gray-500 mt-0.5" />
            <span className="font-medium">Address:</span> {user.address || "N/A"}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1 text-sm bg-gray-600 text-white rounded hover:bg-gray-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserDetail;
