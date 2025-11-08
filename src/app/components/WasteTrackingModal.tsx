"use client";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { FoodItem } from "../types";
import { IconX, IconToolsKitchen2, IconTrash, IconGift } from "@tabler/icons-react";
import "./WasteTrackingModal.css"; 

interface WasteTrackingModalProps {
  item: FoodItem;
  onClose: () => void;
  onConfirm: (item: FoodItem, status: 'consumed' | 'wasted' | 'transferred') => void;
}

export default function WasteTrackingModal({ item, onClose, onConfirm }: WasteTrackingModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setIsOpen(true), 10);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = 'auto'; };
    }
  }, [isOpen]);

  const requestClose = () => {
    setIsOpen(false);
    setTimeout(onClose, 200);
  };

  return createPortal(
    <div className={`waste-modal-overlay ${isOpen ? 'open' : ''}`} onClick={requestClose}>
      <div className={`waste-modal-content ${isOpen ? 'open' : ''}`} onClick={(e) => e.stopPropagation()}>
        
        <div className="waste-modal-header">
          <h2>What happened to your {item.name}?</h2>
          <button onClick={requestClose} className="waste-close-btn">
            <IconX size={24} />
          </button>
        </div>

        <div className="waste-modal-body">
          <p>Tracking this helps you understand your habits and waste less!</p>
          <div className="waste-button-group">
            <button 
              className="waste-btn btn-consumed" 
              onClick={() => onConfirm(item, 'consumed')}
            >
              <IconToolsKitchen2 size={24} />
              I Ate It!
            </button>
            <button 
              className="waste-btn btn-transferred"
              onClick={() => onConfirm(item, 'transferred')}
            >
              <IconGift size={24} />
              I Gave It Away
            </button>
            <button 
              className="waste-btn btn-wasted"
              onClick={() => onConfirm(item, 'wasted')}
            >
              <IconTrash size={24} />
              It Spoiled / Wasted
            </button>
          </div>
          <button onClick={requestClose} className="btn-cancel">
            Never mind
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

