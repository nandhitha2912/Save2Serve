"use client";
import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image"; 
import { User } from "@supabase/supabase-js";
import FoodItemCard from "./FoodItemCard";
import AddFoodItem from "./AddFoodItem";
import RecipeSuggestions from "./RecipeSuggestions";
import { IconPlus, IconBellRinging, IconLeaf } from "@tabler/icons-react"; 
import { useFoodItems } from "../hooks/useSupabaseDatabase";
import { filterFoodItems, isExpiringSoon } from "../utils/dateUtils";
import { showSuccess, showError } from "../utils/toast";
import { FoodItem, NewFoodItem, FilterType, DashboardProps } from "../types";
import { useFoodRequests } from "../hooks/useFoodRequests";
import RequestFoodItem from "./RequestFoodItem";
import ViewRequestsModal from "./ViewRequestsModal";
import WasteTrackingModal from "./WasteTrackingModal"; 
import SustainabilityStats from "./SustainabilityStats"; 
import toast from 'react-hot-toast';
import { differenceInCalendarDays, startOfToday } from 'date-fns';
import { supabase } from "../supabase"; 
import "./Dashboard.css"; 


const Dashboard = ({ user }: DashboardProps) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showViewRequestsModal, setShowViewRequestsModal] = useState(false);
  const [filter, setFilter] = useState<FilterType>('all');
  const [notificationCount, setNotificationCount] = useState(0);
  const [itemToDispose, setItemToDispose] = useState<FoodItem | null>(null);

  const [statsRefreshKey, setStatsRefreshKey] = useState(0);

  const {
    items: foodItems,
    loading: itemsLoading, 
    error,
    fetchItems,
    fetchSharedItems,
    fetchAllSharedItems,
    addItem,
    deleteItem,
    toggleShareItem,
    updateWasteStatus 
  } = useFoodItems(user?.id);

  const {
    createRequest,
    createSpecificRequest, 
    fetchMyPendingRequests,
    fetchOpenRequests, 
    generalRequests, 
    specificRequests, 
    outgoingRequests,
    fetchMyOutgoingRequests,
    updateRequestStatus, 
    fulfillRequest, 
    loading: requestsLoading 
  } = useFoodRequests(user?.id);

  useEffect(() => {
    if (user?.id) {
      fetchItems();
      const intervalId = setInterval(fetchItems, 60000);
      return () => clearInterval(intervalId);
    }
  }, [fetchItems, user]);

  useEffect(() => {
    if (!user?.id) return;
    if (filter === 'others-items') fetchSharedItems();
    else if (filter === 'shared-by-others') fetchAllSharedItems();
    else if (filter === 'all') fetchItems();
  }, [filter, fetchSharedItems, fetchAllSharedItems, fetchItems, user]);

  useEffect(() => {
    if (error) showError(error);
  }, [error]);

  useEffect(() => {
    if (!foodItems || foodItems.length === 0 || !user) return;
    const today = startOfToday();
    const expiringOwnItems = foodItems
      .filter(item => item.user_id === user.id && isExpiringSoon(new Date(item.expiry_date)))
      .map(item => ({
        ...item,
        daysRemaining: differenceInCalendarDays(new Date(item.expiry_date), today)
      }))
      .sort((a, b) => a.daysRemaining - b.daysRemaining);

    if (expiringOwnItems.length > 0) {
      const soonestItem = expiringOwnItems[0];
      let daysString = "";
      if (soonestItem.daysRemaining === 0) daysString = "today";
      else if (soonestItem.daysRemaining === 1) daysString = "in 1 day";
      else daysString = `in ${soonestItem.daysRemaining} days`;
      
      const message = expiringOwnItems.length === 1
        ? `Don't forget: Your ${soonestItem.name} is expiring ${daysString}!`
        : `You have ${expiringOwnItems.length} items expiring soon, starting with ${soonestItem.name} (${daysString}).`;

      toast.custom(
        (t) => (
          <div className="expiry-toast" style={{ opacity: t.visible ? 1 : 0 }}>
            <span>🔔</span>
            <span>{message}</span>
            <button onClick={() => toast.dismiss(t.id)}>✕</button>
          </div>
        ),
        { id: 'expiry-notification', position: 'top-center' }
      );
    }
  }, [foodItems, user]);

  useEffect(() => {
    if (!user) return;
    const fetchNotifications = async () => {
      const { count } = await supabase
        .from('requests')
        .select('*', { count: 'exact', head: true }) 
        .eq('owner_id', user.id)
        .eq('status', 'pending');
      setNotificationCount(count || 0);
    };
    fetchNotifications();
  }, [user, foodItems]); 

  const handleAddFoodItem = useCallback(async (item: NewFoodItem) => {
    if (!user) return null;
    try {
      const result = await addItem(item);
      if (result) {
        showSuccess("Food item added successfully!");
        setFilter('all');
        setShowAddModal(false);
        fetchItems();
        return result;
      }
      return null;
    } catch (error) {
      showError(error instanceof Error ? error : new Error("Failed to add food item"));
      return null;
    }
  }, [user, addItem, fetchItems]); 

  const handleRequestFoodItem = useCallback(async (requestData: {
    itemName: string; details: string; pincode: string | null;
  }) => {
    if (!createRequest) return null;
    try {
      const result = await createRequest(requestData.itemName, requestData.details, requestData.pincode);
      if (result) {
        showSuccess("Request posted successfully!");
        setShowRequestModal(false);
        return result;
      }
      return null;
    } catch (error) {
      showError(error instanceof Error ? error : new Error("Failed to post request"));
      return null;
    }
  }, [user, createRequest]); 

  const handleSpecificItemRequest = useCallback(async (item: FoodItem) => {
    if (!createSpecificRequest) return;
    try {
      await createSpecificRequest(item);
      
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to send request");
    }
  }, [createSpecificRequest]);

  const openAddModal = useCallback(() => setShowAddModal(true), []);
  
  const handleDeleteFoodItem = useCallback((id: string) => {
    const item = foodItems.find(i => i.id === id);
    if (item) {
      setItemToDispose(item);
    } else {
      showError("Could not find item to dispose.");
    }
  }, [foodItems]);

  const handleToggleShareStatus = useCallback(async (id: string, currentStatus: boolean) => {
    try {
      if (await toggleShareItem(id, currentStatus)) {
        showSuccess(`Item is now ${currentStatus ? 'not shared' : 'shared'}`);
      }
    } catch (error) {
      showError(error instanceof Error ? error : new Error("Failed to update status"));
    }
  }, [toggleShareItem]);

  const handleConfirmDispose = async (item: FoodItem, status: 'consumed' | 'wasted' | 'transferred') => {
    try {
      if (updateWasteStatus) { 
        await updateWasteStatus(item.id, status);
        showSuccess(`Item marked as ${status}!`);
        setStatsRefreshKey(key => key + 1); 

      } else {
        console.warn("updateWasteStatus not found, falling back to deleteItem");
        if (deleteItem) { 
          await deleteItem(item.id);
          showSuccess("Item removed.");
        }
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to update item status.");
    } finally {
      setItemToDispose(null); 
    }
  };

  const filteredItems = useMemo(() => {
    const byFilter = (item: any) => {
      const expiryDate = new Date(item.expiry_date);
      switch (filter) {
        case 'expiring-soon': return isExpiringSoon(expiryDate);
        case 'expired': return new Date(item.expiry_date) < new Date(new Date().setHours(0,0,0,0));
        case 'available-to-share': return item.shareable === true;
        case 'shared-by-others': return item.shareable === true && item.user_id !== user?.id;
        case 'my-items': return item.user_id === user?.id;
        case 'others-items': return item.user_id !== user?.id && item.shareable === true;
        case 'all': default: return true;
      }
    };
    return foodItems.filter(byFilter);
  }, [foodItems, filter, user]);

  const expiringItems = useMemo(() => {
    return foodItems.filter(item => isExpiringSoon(new Date(item.expiry_date)));
  }, [foodItems]);

  if (!user) {
    return (
      <div className="dashboard-container" style={{ textAlign: 'center', padding: '5rem 0' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>Please sign in to view your pantry.</h2>
      </div>
    );
  }
  
  const getFilterBtnClass = (filterName: FilterType) => {
    let className = 'filter-btn';
    if (filter === filterName) {
      if (['all', 'shared-by-others', 'my-items'].includes(filterName)) {
        className += ' active-green';
      } else {
        className += ' active-orange';
      }
    }
    return className;
  };


  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        
        <div className="logo-title-wrapper">
          <Image
            src="/logo.svg" 
            alt="Logo"
            width={250}
            height={250}
            className="logo-image"
            priority
          />
          <div className="dashboard-title">
            <h2>Food Pantry</h2>
            <p>Track your food items and see what others are sharing</p>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            onClick={() => setShowViewRequestsModal(true)}
            className="header-btn btn-view-requests"
          >
            {notificationCount > 0 && (
              <span className="notification-dot">{notificationCount}</span>
            )}
            <IconBellRinging size={18} />
            View Requests
          </button>
          
          <button
            type="button"
            onClick={() => setShowRequestModal(true)}
            className="header-btn btn-request-item"
          >
            Request an Item
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="header-btn btn-add-item"
          >
            <IconPlus size={18} />
            Add Food Item
          </button>
        </div>
      </div>
      
      <div className="filter-bar">
        <button onClick={() => setFilter("all")} className={getFilterBtnClass("all")}>All Items</button>
        <button onClick={() => setFilter("expiring-soon")} className={getFilterBtnClass("expiring-soon")}>Expiring Soon</button>
        <button onClick={() => setFilter("expired")} className={getFilterBtnClass("expired")}>Expired</button>
        <button onClick={() => setFilter("available-to-share")} className={getFilterBtnClass("available-to-share")}>Available to Share</button>
        <button onClick={() => setFilter("shared-by-others")} className={getFilterBtnClass("shared-by-others")}>Shared Items</button>
        <button onClick={() => setFilter("my-items")} className={getFilterBtnClass("my-items")}>My Items</button>
        <button onClick={() => setFilter("others-items")} className={getFilterBtnClass("others-items")}>Others&apos; Items</button>
      </div>

      <div className="sustainability-tip-card">
        <span className="tip-icon"><IconLeaf size={24} /></span>
        <div className="tip-text">
          <strong>Sustainability Tip:</strong>
          Sharing one item prevents food waste and helps a neighbor. Thanks for being part of the community!
        </div>
      </div>
      
      <SustainabilityStats refreshKey={statsRefreshKey} />
      
      {itemsLoading ? (
        <div className="loading-state">
          <p>Loading your pantry...</p>
        </div>
      ) : filteredItems.length > 0 ? (
        <div className="items-grid">
          {filteredItems.map((item) => (
            <FoodItemCard
              key={item.id}
              item={item}
              onDelete={handleDeleteFoodItem} 
              onToggleShare={handleToggleShareStatus}
              onRequest={handleSpecificItemRequest}
              currentUserId={user?.id}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>No food items found</p>
          <button
            type="button"
            onClick={openAddModal}
            className="header-btn btn-add-item"
          >
            Add Your First Item
          </button>
        </div>
      )}
      
      {expiringItems.length > 0 && (
        <div className="recipe-section">
          <h3>Recipe Suggestions for Expiring Items</h3>
          <RecipeSuggestions ingredients={expiringItems.map((item) => item.name)} />
        </div>
      )}
      
      {showAddModal && (
        <AddFoodItem onClose={() => setShowAddModal(false)} onAdd={handleAddFoodItem} />
      )}
      {showRequestModal && (
        <RequestFoodItem
          onClose={() => setShowRequestModal(false)}
          onAdd={handleRequestFoodItem}
        />
      )}

      {showViewRequestsModal && (
        <ViewRequestsModal
          onClose={() => setShowViewRequestsModal(false)}
          currentUserId={user.id}
          loading={requestsLoading}
          generalRequests={generalRequests}
          specificRequests={specificRequests}
          outgoingRequests={outgoingRequests}
          fetchOpenRequests={fetchOpenRequests}
          fetchMyPendingRequests={fetchMyPendingRequests}
          fetchMyOutgoingRequests={fetchMyOutgoingRequests}
          updateRequestStatus={updateRequestStatus}
          fulfillRequest={fulfillRequest}
        />
      )}

      {itemToDispose && (
        <WasteTrackingModal
          item={itemToDispose}
          onClose={() => setItemToDispose(null)}
          onConfirm={handleConfirmDispose}
        />
      )}
    </div>
  );
}

export default Dashboard;

