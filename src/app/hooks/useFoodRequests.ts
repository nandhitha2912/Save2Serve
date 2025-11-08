"use client";
import { useState, useCallback } from 'react';
import { supabase } from '../supabase';
import { showError, showSuccess } from '../utils/toast'; // Import showSuccess
import { useSupabaseAuth } from './useSupabaseAuth'; 
import { FoodItem } from '../types'; 

// Interface for 'food_requests' (General)
export interface FoodRequest {
  id: string;
  created_at: string;
  user_id: string;
  item_name: string;
  details: string;
  status: 'open' | 'fulfilled';
  pincode: string | null;
}

// Interface for 'requests' (Specific)
export interface SpecificRequest {
  id: string;
  created_at: string;
  food_item_id: string;
  item_name: string;
  owner_id: string;
  requester_id: string;
  requester_name: string;
  requester_address: string;
  status: 'pending' | 'accepted' | 'declined';
  // This will let us join the owner's profile data
  profiles?: {
    full_name: string;
    address: string;
    pincode: string;
  } | null 
}

export const useFoodRequests = (userId: string | undefined) => {
  const [generalRequests, setGeneralRequests] = useState<FoodRequest[]>([]);
  const [specificRequests, setSpecificRequests] = useState<SpecificRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<SpecificRequest[]>([]);
  
  const [loading, setLoading] = useState(false);
  const { user } = useSupabaseAuth(); 

  
  // --- FETCH FUNCTIONS ---
  // Moved these definitions *before* the functions that use them

  // Fetches *your* requests for *other people's* items
  const fetchMyOutgoingRequests = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    
    const { data, error } = await supabase
      .from('requests')
      .select(`
        *,
        profiles:owner_id ( full_name, address, pincode )
      `)
      .eq('requester_id', user.id)
      .order('created_at', { ascending: false });
      
    setLoading(false);
    if (error) {
      console.error("Error fetching outgoing requests:", error);
      showError(error.message);
    } else {
      setOutgoingRequests(data || []);
    }
  }, [user]);

  // Fetches requests *for your items* from *other people*
  const fetchMyPendingRequests = useCallback(async () => {
    if (!user) return; 
    setLoading(true);
    const { data, error } = await supabase
      .from('requests')
      .select('*') // No join needed here, we already have requester_name
      .eq('owner_id', user.id)
      .eq('status', 'pending');
    
    setLoading(false);
    if (error) {
      console.error("Error fetching requests:", error);
      showError(error.message);
    } else {
      setSpecificRequests(data || []);
    }
  }, [user]);
  
  const fetchOpenRequests = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('food_requests')
      .select('*')
      .eq('status', 'open')
      .not('user_id', 'eq', userId); 

    if (error) {
      showError(error.message);
    } else {
      setGeneralRequests(data || []); 
    }
    setLoading(false);
  }, [userId]);


  // --- MUTATION FUNCTIONS (Create, Update) ---

  const createRequest = useCallback(async (itemName: string, details: string, pincode: string | null) => {
    if (!userId) return null;
    setLoading(true);
    const { data, error } = await supabase
      .from('food_requests')
      .insert({
        user_id: userId,
        item_name: itemName,
        details: details,
        pincode: pincode,
        status: 'open'
      })
      .select()
      .single();
    setLoading(false);
    if (error) {
      showError(error.message);
      return null;
    }
    return data;
  }, [userId]);
  
  const createSpecificRequest = useCallback(async (item: FoodItem) => {
    if (!user) throw new Error("You must be logged in to make a request.");
    setLoading(true);
    
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('full_name, address')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      console.error(profileError);
      throw new Error(profileError?.message || "Could not find your profile. Please complete your profile first.");
    }
    if (!profile.address) {
      throw new Error("Please set your address in your profile before requesting.");
    }

    const newRequest = {
      food_item_id: item.id,
      item_name: item.name,
      owner_id: item.user_id,
      requester_id: user.id,
      requester_name: profile.full_name || 'Anonymous',
      requester_address: profile.address,
      status: 'pending' as const,
    };
    
    const { data, error } = await supabase
      .from('requests')
      .insert(newRequest)
      .select()
      .single();

    setLoading(false);
    if (error) {
      console.error("Error creating specific request:", error);
      throw new Error(error.message);
    }
    
    // After success, refresh the outgoing requests list and show a toast
    await fetchMyOutgoingRequests(); // This is now safe to call
    showSuccess(`Request for ${item.name} sent!`);

    return data;
  }, [user, fetchMyOutgoingRequests]); // The dependency is now valid

  const fulfillRequest = useCallback(async (id: string) => {
    if (!userId) return false;
    console.warn("Fulfill logic needs to be updated to create an 'offer'");
    setLoading(true);
    const { error } = await supabase
      .from('food_requests')
      .update({ status: 'fulfilled' })
      .eq('id', id);
    setLoading(false);
    if(error) {
      showError(error.message);
      return false;
    }
    setGeneralRequests(prev => prev.filter(req => req.id !== id));
    return true; 
  }, [userId]);

  const updateRequestStatus = useCallback(async (
    requestId: string, 
    newStatus: 'accepted' | 'declined'
  ) => {
    setLoading(true);
    const { error } = await supabase
      .from('requests')
      .update({ status: newStatus })
      .eq('id', requestId);
    setLoading(false);
    if (error) {
      showError(error.message);
      return false;
    }
    setSpecificRequests(prev => prev.filter(req => req.id !== requestId));
    return true;
  }, []);

  
  // --- RETURN ALL FUNCTIONS ---
  return { 
    generalRequests,
    specificRequests,
    outgoingRequests, 
    loading, 
    fetchOpenRequests, 
    createRequest, 
    fulfillRequest,
    createSpecificRequest,
    fetchMyPendingRequests,
    fetchMyOutgoingRequests, 
    updateRequestStatus,
  };
};

