"use client";

import { useEffect, useState } from 'react';
import { useSupabaseAuth } from '../hooks/useSupabaseAuth';
import { supabase } from '../supabase';
import { FoodItem } from '../types';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function NearbyItemsPage() {
  const { user, loading: authLoading } = useSupabaseAuth();
  const [nearbyItems, setNearbyItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [userPincode, setUserPincode] = useState<string | null>(null);
  const [locationMissing, setLocationMissing] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      window.location.href = '/sign-in';
      return;
    }
    fetchUserPincode();
  }, [user, authLoading]);

  useEffect(() => {
    if (userPincode) {
      fetchNearbyItems();
    }
  }, [userPincode]);

  const fetchUserPincode = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('address, pincode')
        .eq('id', user?.id)
        .single();

      if (error) throw error;

      if (data && data.pincode) {
        setUserPincode(data.pincode);
      } else {
        setLocationMissing(true);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error fetching user pincode:', error);
      toast.error('Failed to fetch your location information');
      setLoading(false);
    }
  };

  const fetchNearbyItems = async () => {
    if (!userPincode) return;
    try {
      setLoading(true);
      // Fetch all shared items with matching pincode
      const { data, error } = await supabase
        .from('items')
        .select('*')
        .eq('shareable', true)
        .eq('pincode', userPincode)
        .neq('user_id', user?.id); // Exclude user's own items

      if (error) throw error;

      if (data) {
        // Format the items
        const formattedItems: FoodItem[] = data.map(item => ({
          id: item.id,
          name: item.name,
          expiry_date: new Date(item.expiry_date),
          category: item.category,
          quantity: item.quantity,
          shareable: item.shareable,
          user_id: item.user_id,
          address: item.address,
          pincode: item.pincode,
          photo_url: item.photo_url,
          isSharedByOthers: true
        }));
        setNearbyItems(formattedItems);
      }
    } catch (error) {
      console.error('Error fetching nearby items:', error);
      toast.error('Failed to fetch nearby items');
    } finally {
      setLoading(false);
    }
  };

  const handleSetLocation = () => {
    window.location.href = '/set-location';
  };

  if (authLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Nearby Shared Items</h1>
      {locationMissing ? (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
          <h2 className="text-lg font-semibold mb-2">Address Information Required</h2>
          <p className="mb-4">To see items shared by people in your area, we need your address and pincode.</p>
          <button
            onClick={handleSetLocation}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Set My Address
          </button>
        </div>
      ) : loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : nearbyItems.length === 0 ? (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
          <h2 className="text-lg font-semibold mb-2">No Nearby Items</h2>
          <p>There are no shared food items in your pincode area ({userPincode}).</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {nearbyItems.map(item => (
            <div key={item.id} className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="p-4">
                <div className="flex justify-between items-start">
                  <h2 className="text-lg font-semibold">{item.name}</h2>
                  <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                    {item.pincode}
                  </span>
                </div>
                <p className="text-gray-600 text-sm mt-1">{item.category}</p>
                <div className="mt-3 flex justify-between items-center">
                  <span className="text-sm">
                    Expires: {item.expiry_date.toLocaleDateString()}
                  </span>
                  <span className="text-sm font-medium">
                    Qty: {item.quantity}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="mt-8">
        <Link href="/" className="text-blue-500 hover:underline">
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  );
}