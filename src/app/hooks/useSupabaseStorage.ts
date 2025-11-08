"use client";

import { useState } from "react";
import { supabase } from "../supabase";
const uuidv4 = () => crypto.randomUUID();
import toast from "react-hot-toast";

export function useSupabaseStorage() {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const uploadImage = async (file: File, userId: string): Promise<string | null> => {
    if (!file || !userId) return null;
    
    setUploading(true);
    setError(null);
    
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${uuidv4()}.${fileExt}`;
      const filePath = `food-images/${fileName}`;
      
      const { error: uploadError } = await supabase.storage
        .from('food-images')
        .upload(filePath, file);
        
      if (uploadError) throw uploadError;
      
      const { data } = supabase.storage
        .from('food-images')
        .getPublicUrl(filePath);
        
      if (!data || !data.publicUrl) {
        throw new Error('Failed to get public URL for uploaded image');
      }
      
      toast.success('Image uploaded successfully');
      return data.publicUrl;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to upload image'));
      console.error('Error uploading image:', err);
      toast.error('Failed to upload image');
      return null;
    } finally {
      setUploading(false);
    }
  };
  
  const deleteImage = async (imageUrl: string): Promise<boolean> => {
    if (!imageUrl) return false;
    
    try {
      const urlParts = imageUrl.split('/');
      const fileName = urlParts[urlParts.length - 1];
      const userId = urlParts[urlParts.length - 2];
      const filePath = `food-images/${userId}/${fileName}`;
      
      const { error } = await supabase.storage
        .from('food-images')
        .remove([filePath]);
        
      if (error) throw error;
      
      toast.success('Image deleted successfully');
      return true;
    } catch (err) {
      console.error('Error deleting image:', err);
      toast.error('Failed to delete image');
      return false;
    }
  };
  
  return {
    uploadImage,
    deleteImage,
    uploading,
    error
  };
}