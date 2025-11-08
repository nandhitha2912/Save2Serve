"use client";
import { useState, useCallback, useMemo } from "react";
import { supabase } from "../supabase";
import { FoodItem, NewFoodItem } from "../types";
import { showError } from "../utils/toast";

export const useFoodItems = (userId: string | undefined) => {
  const [items, setItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  
  const fetchItems = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('user_id', userId)
      .is('disposed_status', null) 
      .order('expiry_date', { ascending: true });

    if (error) {
      console.error("Error fetching items:", error);
      setError(error.message);
    } else {
      setItems(data as FoodItem[]);
    }
    setLoading(false);
  }, [userId]);

  const fetchSharedItems = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('shareable', true)
      .not('user_id', 'eq', userId)
      .is('disposed_status', null) 
      .order('expiry_date', { ascending: true });

    if (error) {
      console.error("Error fetching shared items:", error);
      setError(error.message);
    } else {
      const sharedItems = data.map(item => ({ ...item, isSharedByOthers: true })) as FoodItem[];
      setItems(sharedItems);
    }
    setLoading(false);
  }, [userId]);

  const fetchAllSharedItems = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('shareable', true)
      .is('disposed_status', null) 
      .order('expiry_date', { ascending: true });

    if (error) {
      console.error("Error fetching all shared items:", error);
      setError(error.message);
    } else {
      const allSharedItems = data.map(item => ({ 
        ...item, 
        isSharedByOthers: item.user_id !== userId 
      })) as FoodItem[];
      setItems(allSharedItems);
    }
    setLoading(false);
  }, [userId]);

  const addItem = async (item: NewFoodItem) => {
    if (!userId) return null;
    const { data, error } = await supabase
      .from('items')
      .insert({ ...item, user_id: userId })
      .select()
      .single();

    if (error) {
      console.error("Error adding item:", error);
      throw error;
    }
    
    if(data) {
      setItems(prevItems => [...prevItems, data as FoodItem]);
    }
    return data;
  };

  const deleteItem = async (id: string) => {
    const { error } = await supabase
      .from('items')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error("Error deleting item:", error);
      throw error;
    }
    setItems(prevItems => prevItems.filter(item => item.id !== id));
    return true;
  };

  const toggleShareItem = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('items')
      .update({ shareable: !currentStatus })
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error("Error toggling share status:", error);
      throw error;
    }
    setItems(prevItems => 
      prevItems.map(item => 
        item.id === id ? { ...item, shareable: !currentStatus } : item
      )
    );
    return true;
  };
  
  const updateWasteStatus = async (itemId: string, status: 'consumed' | 'wasted' | 'transferred') => {
    const { data, error } = await supabase
      .from('items')
      .update({ disposed_status: status })
      .eq('id', itemId)
      .eq('user_id', userId); 
    if (error) {
      console.error('Error updating waste status:', error);
      throw error;
    }
    

    setItems(prevItems => prevItems.filter(item => item.id !== itemId));

    return data;
  };

  return {
    items,
    loading,
    error,
    fetchItems,
    fetchSharedItems,
    fetchAllSharedItems,
    addItem,
    deleteItem,
    toggleShareItem,
    updateWasteStatus 
  };
};

