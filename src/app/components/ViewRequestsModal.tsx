"use client";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { SpecificRequest, FoodRequest } from "../hooks/useFoodRequests";
import { IconX, IconCheck } from "@tabler/icons-react";
import { showSuccess, showError } from "../utils/toast";
import "./ViewRequestsModal.css"; 
interface ViewRequestsModalProps {
  onClose: () => void;
  currentUserId: string;
  
  loading: boolean;
  generalRequests: FoodRequest[];
  specificRequests: SpecificRequest[];
  outgoingRequests: SpecificRequest[]; 
  fetchOpenRequests: () => void;
  fetchMyPendingRequests: () => void;
  fetchMyOutgoingRequests: () => void; 
  updateRequestStatus: (requestId: string, newStatus: 'accepted' | 'declined') => Promise<boolean>;
  fulfillRequest: (id: string) => Promise<boolean>;
}

type ActiveTab = 'specific' | 'general' | 'outgoing'; 

export default function ViewRequestsModal({
  onClose,
  currentUserId,
  loading,
  generalRequests,
  specificRequests,
  outgoingRequests, 
  fetchOpenRequests,
  fetchMyPendingRequests,
  fetchMyOutgoingRequests, 
  updateRequestStatus,
  fulfillRequest,
}: ViewRequestsModalProps) {
  
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('specific'); 

  useEffect(() => {
    const t = setTimeout(() => setIsOpen(true), 10);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    fetchMyPendingRequests();
    fetchOpenRequests();
    fetchMyOutgoingRequests();
  }, [fetchMyPendingRequests, fetchOpenRequests, fetchMyOutgoingRequests]);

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


  const handleAccept = async (requestId: string) => {
    try {
      const success = await updateRequestStatus(requestId, 'accepted');
      if (success) {
        showSuccess("Request accepted!");
      } else {
        showError("Failed to accept request.");
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : "An error occurred.");
    }
  };

  const handleDecline = async (requestId: string) => {
     try {
      const success = await updateRequestStatus(requestId, 'declined');
      if (success) {
        showSuccess("Request declined.");
      } else {
        showError("Failed to decline request.");
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : "An error occurred.");
    }
  };

  const handleFulfill = async (requestId: string) => {
     try {
      const success = await fulfillRequest(requestId);
      if (success) {
        showSuccess("Marked as fulfilled!"); 
      } else {
        showError("Failed to mark as fulfilled.");
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : "An error occurred.");
    }
  };

  const getStatusBadge = (status: 'pending' | 'accepted' | 'declined') => {
    let className = 'status-badge';
    if (status === 'accepted') {
      className += ' status-accepted';
    } else if (status === 'declined') {
      className += ' status-declined';
    } else {
      className += ' status-pending';
    }
    return <span className={className}>{status}</span>;
  };


  return createPortal(
    <div className={`modal-overlay ${isOpen ? 'open' : ''}`} onClick={requestClose}>
      <div className={`modal-content ${isOpen ? 'open' : ''}`} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <h2>Requests Inbox</h2>
          <button onClick={requestClose} className="close-btn">
            <IconX size={24} />
          </button>
        </div>

        {/* --- Tab Buttons (NOW 3 TABS) --- */}
        <div className="tab-container">
          <button
            onClick={() => setActiveTab('specific')}
            className={`tab-btn ${activeTab === 'specific' ? 'active' : ''}`}
          >
            My Item Requests
            {specificRequests.length > 0 && (
              <span className="tab-count">
                {specificRequests.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('outgoing')}
            className={`tab-btn ${activeTab === 'outgoing' ? 'active' : ''}`}
          >
            My Outgoing Requests
          </button>
          <button
            onClick={() => setActiveTab('general')}
            className={`tab-btn ${activeTab === 'general' ? 'active' : ''}`}
          >
            Community Requests
          </button>
        </div>

        {/* Content Area */}
        <div className="content-area">
          {loading && <p className="loading-text">Loading requests...</p>}
          
          {/* TAB 1: My Item Requests (Inbox) */}
          {activeTab === 'specific' && !loading && (
            <>
              {specificRequests.length === 0 ? (
                <p className="empty-text">You have no pending requests for your items.</p>
              ) : (
                specificRequests.map((req) => (
                  <div key={req.id} className="request-card">
                    <p>
                      <span>{req.requester_name}</span> requested your <span>{req.item_name}</span>.
                    </p>
                    <p className="sub-text">
                      Address: {req.requester_address}
                    </p>
                    <div className="button-group">
                      <button
                        onClick={() => handleAccept(req.id)}
                        className="btn btn-accept"
                      >
                        <IconCheck size={16} />
                        Accept
                      </button>
                      <button
                        onClick={() => handleDecline(req.id)}
                        className="btn btn-decline"
                      >
                        <IconX size={16} />
                        Decline
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {/* --- TAB 2: My Outgoing Requests (Outbox) --- */}
          {activeTab === 'outgoing' && !loading && (
            <>
              {outgoingRequests.length === 0 ? (
                <p className="empty-text">You have not made any specific item requests.</p>
              ) : (
                outgoingRequests.map((req) => (
                  <div key={req.id} className="request-card">
                    <div className="status-badge-container">
                      <p>
                        Your request for <span>{req.item_name}</span>
                      </p>
                      {getStatusBadge(req.status)}
                    </div>
                    {/* Show owner details ONLY if accepted */}
                    {req.status === 'accepted' && (
                      <div className="owner-details">
                        <p>
                          Owner: <span>{req.profiles?.full_name || 'N/A'}</span>
                        </p>
                        <p className="detail-text">
                          Address: {req.profiles?.address || 'Not provided'}
                        </p>
                        <p className="detail-text">
                          Pincode: {req.profiles?.pincode || 'Not provided'}
                        </p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </>
          )}
          
          {/* TAB 3: Community Requests (General) */}
          {activeTab === 'general' && !loading && (
            <>
              {generalRequests.length === 0 ? (
                <p className="empty-text">No open community requests right now.</p>
              ) : (
                generalRequests.map((req) => (
                  <div key={req.id} className="request-card">
                    <p>
                      Someone is looking for: <span>{req.item_name}</span>
                    </p>
                    <p className="detail-text">{req.details}</p>
                    <p className="sub-text">Pincode: {req.pincode || 'Any'}</p>
                    <button
                      onClick={() => handleFulfill(req.id)}
                      className="btn-fulfill"
                    >
                      I can help with this
                    </button>
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

