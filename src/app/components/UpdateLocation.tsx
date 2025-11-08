"use client";

import { useState } from 'react';
import { supabase } from '../supabase';
import toast from 'react-hot-toast';

interface UpdateLocationProps {
  userId: string;
  onLocationUpdated?: () => void;
}

export default function UpdateLocation({ userId, onLocationUpdated }: UpdateLocationProps) {
  const [loading, setLoading] = useState(false);

  const handleUpdateLocation = async () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    setLoading(true);

    try {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          
          const { error } = await supabase
            .from('profiles')
            .upsert({
              userId,
              latitude,
              longitude,
              locationUpdatedAt: new Date().toISOString()
            }, {
              onConflict: 'userId'
            });
          
          if (error) throw error;
          
          toast.success('Location updated successfully!');
          if (onLocationUpdated) onLocationUpdated();
          setLoading(false);
        },
        (error) => {
          console.error('Geolocation error:', error);
          if (error.code === 1) { 
            toast.error('Location permission denied. Please enable location access in your browser settings.');
          } else {
            toast.error(`Error getting location: ${error.message}`);
          }
          setLoading(false);
        }
      );
    } catch (error) {
      console.error('Error updating location:', error);
      toast.error('Failed to update location');
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleUpdateLocation}
      disabled={loading}
      className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:bg-blue-300 flex items-center justify-center"
    >
      {loading ? (
        <>
          <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
          Updating...
        </>
      ) : (
        <>
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className="h-5 w-5 mr-1" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" 
            />
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" 
            />
          </svg>
          Update My Location
        </>
      )}
    </button>
  );
}