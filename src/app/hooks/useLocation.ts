"use client";

import { useCallback } from 'react';
import { supabase } from '../supabase';
import { showError } from '../utils/toast';

interface Profile {
  pincode: string | null;
  address: string | null;
  full_name: string | null;
}

export const useLocation = (userId: string | undefined) => {


  const fetchSavedProfile = useCallback(async (): Promise<Profile | null> => {
    if (!userId) {
      console.warn("fetchSavedProfile called without a user ID.");
      return null;
    }

    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('pincode, address, full_name')
        .eq('id', userId)
        .single();

      if (error) {
        console.error("Error fetching profile:", error);
        showError("Could not fetch your profile. RLS policy might be missing.");
        return null;
      }

      if (!profile) {
        console.warn("No profile found for this user.");
        return null;
      }
      
      return profile as Profile;

    } catch (err) {
      console.error("Unexpected error in fetchSavedProfile:", err);
      showError(err instanceof Error ? err.message : "An unknown error occurred.");
      return null;
    }
  }, [userId]);



  return {
    fetchSavedProfile,
  };
};
