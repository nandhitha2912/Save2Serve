"use client";

import React from "react";
import { toast } from "react-hot-toast";

export const showSuccess = (message: string) => {
  toast.success(message, {
    duration: 3000,
    position: "bottom-right",
    style: {
      background: "#10B981", 
      color: "#fff",
      borderRadius: "8px",
      padding: "12px 16px",
    },
  });
};

export const showError = (error: Error | string) => {
  const message =
    typeof error === "string"
      ? error
      : error.message || "An unexpected error occurred";

  toast.error(message, {
    duration: 4000,
    position: "bottom-right",
    style: {
      background: "#EF4444", 
      color: "#fff",
      borderRadius: "8px",
      padding: "12px 16px",
    },
  });
};

export const showInfo = (message: string) => {
  toast.custom(
    (t) => (
      <div
        className={`${
          t.visible ? "animate-enter" : "animate-leave"
        } max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}
      >
        <div className="flex-1 w-0 p-4">
          <div className="flex items-start">
            <div className="ml-3 flex-1">
              <p className="text-sm text-gray-900">{message}</p>
            </div>
          </div>
        </div>
        <div className="flex border-l border-gray-200">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-green-600 hover:text-green-500 focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            Close
          </button>
        </div>
      </div>
    ),
    {
      duration: 3000,
      position: "bottom-right" as const,
    }
  );
}
