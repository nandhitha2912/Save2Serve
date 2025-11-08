"use client";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { showError, showSuccess } from "../utils/toast";
import { useSupabaseAuth } from "../hooks/useSupabaseAuth";
import { useLocation } from "../hooks/useLocation"; // Re-using your location hook

// Props type for the component
interface RequestFoodItemProps {
  onClose: () => void;
  onAdd: (requestData: {
    itemName: string;
    details: string;
    pincode: string | null;
  }) => Promise<any>;
}

function RequestFoodItem({ onClose, onAdd }: RequestFoodItemProps) {
  const [itemName, setItemName] = useState("");
  const [details, setDetails] = useState("");
  const [userPincode, setUserPincode] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const { user } = useSupabaseAuth();
  const { fetchSavedProfile } = useLocation(user?.id);

  // Fetch user's saved pincode
  useEffect(() => {
    (async () => {
      if (!user) return;
      const profile = await fetchSavedProfile();
      if (profile) {
        setUserPincode(profile.pincode ?? null);
      }
    })();
  }, [user, fetchSavedProfile]);

  // Modal animation logic
  useEffect(() => {
    setMounted(true);
    const t = setTimeout(() => setIsOpen(true), 10);
    return () => clearTimeout(t);
  }, []);
  
  // prevent body scroll while modal open
  useEffect(() => {
    if (!mounted) return;
    if (isOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [mounted, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) {
      showError("Item name is required");
      return;
    }
    setIsSubmitting(true);
    try {
      await onAdd({
        itemName,
        details,
        pincode: userPincode, // Using the saved pincode
      });
      // onClose is handled by the parent component (Dashboard) on success
    } catch (error) {
      showError(error instanceof Error ? error.message : "Failed to create request");
    } finally {
      setIsSubmitting(false);
    }
  };

  const requestClose = () => {
    setIsOpen(false);
    setTimeout(() => onClose(), 200);
  };

  if (!mounted) return null;

  return createPortal(
    <div
      onClick={requestClose}
      style={{
        position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
        padding: 16,
        transition: 'opacity 200ms', opacity: isOpen ? 1 : 0,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          background: '#ffffff', borderRadius: 12, width: '100%',
          maxWidth: 480, maxHeight: '90vh', overflowY: 'auto',
          transform: isOpen ? 'translateY(0) scale(1)' : 'translateY(12px) scale(0.98)',
          transition: 'transform 200ms, opacity 200ms',
          opacity: isOpen ? 1 : 0,
        }}
      >
        <form onSubmit={handleSubmit} style={{ padding: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 24 }}>Request an Item</h2>

          <div className="mb-4">
            <label htmlFor="itemName" className="block text-sm font-medium text-gray-700 mb-1">Item Name*</label>
            <input
              type="text"
              id="itemName"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Rice, Lentils, Onions"
            />
          </div>

          <div className="mb-4">
            <label htmlFor="details" className="block text-sm font-medium text-gray-700 mb-1">Details (Optional)</label>
            <textarea
              id="details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Any specific brand, quantity, etc."
              rows={3}
            />
          </div>
          
          <p className="text-sm text-gray-500 mb-6 p-3 bg-gray-50 rounded-md">
            This request will be posted with your saved pincode: <strong>{userPincode || 'Not set'}</strong>.
          </p>

          <div className="flex space-x-3">
            <button type="button" onClick={requestClose} className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200">Cancel</button>
            <button type="submit" className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300" disabled={isSubmitting || !itemName}>
              {isSubmitting ? 'Posting...' : 'Post Request'}
            </button>
          </div>
        </form>
      </div>
    </div>, document.body
  );
}

export default RequestFoodItem;