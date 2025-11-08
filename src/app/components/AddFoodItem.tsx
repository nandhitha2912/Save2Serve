"use client";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  IconCamera,
  IconUpload,
  IconX,
  IconAlertCircle,
} from "@tabler/icons-react";
import { AddFoodItemProps } from "../types";
import { showError } from "../utils/toast";
import Image from "next/image";
import { supabase } from "../supabase";

import { parse, isValid, format } from "date-fns"; 
import { showSuccess } from "../utils/toast";
import { useSupabaseAuth } from "../hooks/useSupabaseAuth";
import { useLocation } from "../hooks/useLocation";
import type { Worker } from "tesseract.js"; 

const categories = [
  "Dairy",
  "Fruits",
  "Vegetables",
  "Meat",
  "Seafood",
  "Bakery",
  "Canned Goods",
  "Dry Goods",
  "Frozen Foods",
  "Beverages",
  "Snacks",
  "Other",
];

const formatIfValid = (dateString: string): string | null => {
  const formats = [
    'dd/MM/yyyy', 'd/M/yyyy', 'dd-MM-yyyy', 'd-M-yyyy', 
    'yyyy-MM-dd', 'd MMM yyyy', 'dd MMM yyyy', 'dd/MM/yy', 'd/M/yy'
  ];
  
  for (const f of formats) {
    try {
      const parsed = parse(dateString, f, new Date());

      const today = new Date(new Date().setHours(0, 0, 0, 0));
      if (isValid(parsed) && parsed >= today) {
        return format(parsed, 'yyyy-MM-dd');
      }
    } catch (e) { /* ignore parse error */ }
  }
  return null;
};
const extractDateStringFromLine = (line: string): string | null => {
  const dateRegex = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})|(\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})|(\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i;
  const match = line.match(dateRegex);
  if (match) {
    return match[0]; 
  }
  return null;
};


const findExpiryDate = (ocrText: string): string | null => {
  const lines = ocrText.split('\n');
  const expiryKeywords = [
    'exp', 'expiry', 'use by', 'best before', 'best by'
  ];
  

  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    
  
    const hasExpiryKeyword = expiryKeywords.some(kw => lowerLine.includes(kw));
    
    if (hasExpiryKeyword) {
     
      const dateString = extractDateStringFromLine(line);
      if (dateString) {
        const formattedDate = formatIfValid(dateString);
        if (formattedDate) {
          return formattedDate; // SUCCESS: Found and parsed expiry date
        }
      }
    }
  }

  // --- Fallback Strategy ---
  // If no keywords were found, try to find a date that is NOT a packed date.
  const packedKeywords = ['pkd', 'mfg', 'packed', 'manufactured'];
  const allDates: string[] = [];
  const packedDates = new Set<string>();

  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    const dateString = extractDateStringFromLine(line);
    if (!dateString) continue;

    const formattedDate = formatIfValid(dateString);
    if (!formattedDate) continue;
    
    // Check if this line is a packed date
    const isPackedDate = packedKeywords.some(kw => lowerLine.includes(kw));
    if (isPackedDate) {
      packedDates.add(formattedDate);
    }
    
    allDates.push(formattedDate);
  }

  // Return the first valid date that is NOT in the packedDates set
  for (const date of allDates) {
    if (!packedDates.has(date)) {
      return date; // This is our best guess
    }
  }

  return null; // No reliable date found
};

// --- END: NEW DATE PARSING LOGIC ---


function AddFoodItem({ onClose, onAdd }: AddFoodItemProps) {
  const [name, setName] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [category, setCategory] = useState("Other");
  const [quantity, setQuantity] = useState(1);
  const [isShareable, setIsShareable] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrText, setOcrText] = useState<string | null>(null);
  const [userAddress, setUserAddress] = useState<string | null>(null);
  const [userPincode, setUserPincode] = useState<string | null>(null);
  const [useCustomLocation, setUseCustomLocation] = useState(false);
  const [customAddress, setCustomAddress] = useState("");
  const [customPincode, setCustomPincode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    expiryDate?: string;
    quantity?: string;
  }>({});

  const [serverError, setServerError] = useState<string | null>(null);
  const [lastDebug, setLastDebug] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<string | null>(null);

  // local open state to animate entry/exit (flick)
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // --- OPTIMIZATION: Ref to hold the initialized Tesseract worker ---
  const workerRef = useRef<Worker | null>(null);
  const [isWorkerReady, setIsWorkerReady] = useState(false);

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const { user } = useSupabaseAuth();
  const { fetchSavedProfile } = useLocation(user?.id);

  useEffect(() => {
    (async () => {
      if (!user) return;
      const profile = await fetchSavedProfile();
      if (profile) {
        setUserAddress(profile.address ?? null);
        setUserPincode(profile.pincode ?? null);
        // --- UX FIX: Default to custom if no address is saved ---
        if (!profile.address) {
          setUseCustomLocation(true);
        }
      } else {
        // No profile found at all
        setUseCustomLocation(true);
      }
    })();
  }, [user, fetchSavedProfile]); // Added fetchSavedProfile to dependencies

  // mount on client and animate in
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

  // --- OPTIMIZATION: Initialize Tesseract worker on mount ---
  useEffect(() => {
    const initializeWorker = async () => {
      try {
        let createWorker: any = null;

        // Try dynamic import first
        try {
          const mod = await import('tesseract.js');
          createWorker = mod.createWorker ?? mod.default?.createWorker ?? mod.createWorker;
        } catch (impErr) {
          console.warn('Dynamic import of tesseract.js failed, will try CDN fallback', impErr);
        }

        // CDN fallback
        if (!createWorker) {
          await new Promise<void>((resolve, reject) => {
            if (typeof (window as any).Tesseract !== 'undefined') {
              createWorker = (window as any).Tesseract.createWorker;
              return resolve();
            }
            const s = document.createElement('script');
            s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.0.0/dist/tesseract.min.js';
            s.async = true;
            s.onload = () => {
              createWorker = (window as any).Tesseract?.createWorker;
              if (!createWorker) return reject(new Error('Tesseract loaded but createWorker not found'));
              resolve();
            };
            s.onerror = () => reject(new Error('Failed to load Tesseract CDN script'));
            document.head.appendChild(s);
          });
        }

        if (!createWorker) throw new Error('OCR engine unavailable');
        
        // --- API FIX: Pass 'eng' to createWorker (v5 API) ---
        const worker = await createWorker('eng'); 
        
        workerRef.current = worker;
        setIsWorkerReady(true);
        console.log('Tesseract worker initialized and ready.');
        
      } catch (err) {
        console.error('Failed to initialize Tesseract worker:', err);
        showError(new Error('Could not load OCR engine. Manual entry only.'));
      }
    };

    initializeWorker();

    // Cleanup: Terminate worker when component unmounts
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      setIsWorkerReady(false);
      console.log('Tesseract worker terminated.');
    };
  }, []); // Empty dependency array ensures this runs only once


  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (imagePreview) URL.revokeObjectURL(imagePreview); 
    setImagePreview(URL.createObjectURL(file));
    setSelectedFile(file);
    setPhotoUrl(null); 

    try {
      setIsUploadingImage(true);
      const fileName = `${Date.now()}_${file.name}`;
      const { data, error } = await supabase.storage
        .from('FOOD_IMAGES') 
        .upload(fileName, file, { cacheControl: '3600', upsert: false });

      if (error) {
        const errMsg = error.message ?? 'Unknown storage error';
        console.warn('Image upload failed (continuing with preview only):', errMsg);
        showError(new Error(`Upload failed: ${errMsg}. Check bucket name and policies.`));
        setIsUploadingImage(false);
        return;
      }

      const { data: publicData } = supabase.storage.from('FOOD_IMAGES').getPublicUrl(data?.path || fileName);
      setPhotoUrl(publicData?.publicUrl ?? null);
      showSuccess('Image uploaded successfully');
    } catch (err) {
      console.error('Error handling image file:', err);
      showError(new Error('Internal error during image handling.'));
    } finally {
      setIsUploadingImage(false);
    }
  };

  // --- OPTIMIZATION: Use the pre-initialized worker ---
  const handleScan = async () => {
    if (!selectedFile) {
      showError(new Error('No image selected to scan'));
      return;
    }

    if (!workerRef.current || !isWorkerReady) {
      showError(new Error('OCR engine is still loading, please wait...'));
      return;
    }

    setOcrRunning(true);
    setOcrText(null);
    try {
      // Just get the worker from the ref and use it
      const worker = workerRef.current;
      const { data } = await worker.recognize(selectedFile);
      // DO NOT terminate the worker here

      const text = data?.text ?? '';
      setOcrText(text);

      const lines = text.split('\n').map((l: string) => l.trim()).filter(Boolean);
      let probableName: string | null = null;
      for (const line of lines) {
        // Heuristics for finding a name
        if (/net quantity|batch no|mfg date|use by|exp|mrp|usp|license|pkd/i.test(line)) continue;
        if (line.length < 3) continue;
        if (extractDateStringFromLine(line) && line.length < 12) continue; // Skip lines that are just a date
        
        if (!probableName) {
            // Take the first reasonable-looking line as the name
            probableName = line;
        }
      }

      // --- PKD/EXP FIX: Call the new context-aware function ---
      const possibleDate = findExpiryDate(text);

      if (probableName) setName(prev => prev || probableName);
      if (possibleDate) {
        setExpiryDate(possibleDate);
      } else {
        showError(new Error('Could not find a valid expiry date. Please enter manually.'));
      }

      showSuccess('OCR scan completed (please verify fields)');
    } catch (err) {
      console.error('OCR failed:', err);
      const errorMessage = (err as Error).message.includes('Tesseract CDN') 
        ? 'Failed to load OCR files. Check network and CORS.' 
        : 'OCR failed. Please enter details manually.';
      showError(new Error(errorMessage));
    } finally {
      setOcrRunning(false);
    }
  };

  const validateForm = () => {
    const newErrors: { name?: string; expiryDate?: string; quantity?: string } =
      {};
    let isValid = true;

    if (!name.trim()) {
      newErrors.name = "Name is required";
      isValid = false;
    }

    if (!expiryDate) {
      newErrors.expiryDate = "Expiry date is required";
      isValid = false;
    }

    if (quantity <= 0) {
      newErrors.quantity = "Quantity must be greater than 0";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const address = useCustomLocation ? customAddress : userAddress;
      const pincode = useCustomLocation ? customPincode : userPincode;

      const newItem = {
        name,
        category,
        quantity,
        expiry_date: expiryDate,
        shareable: isShareable,
        address: address ?? null,
        pincode: pincode ?? null,
        photo_url: photoUrl,
      };

      if (!user) {
        showError('You must be signed in to save items');
        console.warn('Save attempted without user session');
        setIsSubmitting(false);
        return;
      }

      let result: any = null;
        try {
        if (typeof onAdd !== 'function') {
          const msg = 'Save handler unavailable';
          console.error('[AddFoodItem] onAdd is not a function', onAdd);
          setServerError(msg);
          showError(new Error(msg));
          setIsSubmitting(false);
          return;
        }

          try {
            setLastDebug(JSON.stringify(newItem, null, 2));
          } catch (e) {
            setLastDebug(String(newItem));
          }

          console.debug('[AddFoodItem] saving payload:', newItem);
          result = await onAdd(newItem);
          console.debug('[AddFoodItem] onAdd result:', result);
          try {
            setLastResult(JSON.stringify(result, null, 2));
          } catch (e) {
            setLastResult(String(result));
          }
      } catch (err) {
        console.error('onAdd threw an error:', err);
        const message = err instanceof Error ? err.message : String(err);
        setServerError(message);
        showError(message);
        setIsSubmitting(false);
        return;
      }

      if (!result) {
        const msg = 'Save failed: server rejected the insert. Check Supabase table permissions or console for details.';
        setServerError(msg);
        showError(msg);
        console.warn('onAdd returned null — insert likely failed or returned no data', { newItem });
        setIsSubmitting(false);
        return;
      }

      showSuccess('Item saved');
      // animate out then close
      setIsOpen(false);
      setTimeout(() => onClose(), 200);
    } catch (err) {
      console.error('Save failed', err);
      const message = err instanceof Error ? err.message : String(err);
      setServerError(message);
      showError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // When user clicks cancel or other close intents, animate out first
  const requestClose = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview); // Clean up preview URL
    setIsOpen(false);
    setTimeout(() => onClose(), 200);
  };

  if (!mounted) return null;

  return createPortal(
    <div
      onClick={requestClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: 16,
        transition: 'opacity 200ms',
        opacity: isOpen ? 1 : 0,
        pointerEvents: isOpen ? 'auto' : 'none'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          background: '#ffffff',
          borderRadius: 12,
          boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
          width: '100%',
          maxWidth: 480,
          maxHeight: '90vh',
          overflowY: 'auto',
          transform: isOpen ? 'translateY(0) scale(1)' : 'translateY(12px) scale(0.98)',
          transition: 'transform 200ms, opacity 200ms',
          opacity: isOpen ? 1 : 0,
        }}
      >
        <form onSubmit={handleSubmit} style={{ padding: 24 }}>
          {serverError && (
            <div style={{marginBottom:12,padding:12,background:'#fff1f2',border:'1px solid #fecaca',color:'#991b1b',borderRadius:6}}>
              {serverError}
            </div>
          )}
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:24}}>
            <h2 style={{fontSize:20,fontWeight:700}}>Add Food Item</h2>
          </div>

          <div className="mb-4">
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Name*</label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="e.g., Milk, Bread, Apples"
            />
            {errors.name && (
              <p className="text-red-500 text-xs mt-1 flex items-center">
                <IconAlertCircle size={14} className="mr-1" />
                {errors.name}
              </p>
            )}
          </div>

          <div className="mb-4">
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select id="category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500">
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="mb-4">
            <label htmlFor="expiryDate" className="block text-sm font-medium text-gray-700 mb-1">Expiry Date*</label>
            <input type="date" id="expiryDate" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500" />
            {errors.expiryDate && (
              <p className="text-red-500 text-xs mt-1 flex items-center">
                <IconAlertCircle size={14} className="mr-1" />
                {errors.expiryDate}
              </p>
            )}
          </div>

          <div className="mb-4">
            <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
            <input type="number" id="quantity" value={quantity} onChange={(e) => setQuantity(parseInt(e.target.value) || 0)} min="1" className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500" />
            {errors.quantity && (
              <p className="text-red-500 text-xs mt-1 flex items-center">
                <IconAlertCircle size={14} className="mr-1" />
                {errors.quantity}
              </p>
            )}
          </div>

          <div className="mb-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isShareable}
                onChange={(e) => setIsShareable(e.target.checked)}
                className="h-4 w-4"
              />
              <span className="text-sm text-gray-700">Available to share with others</span>
            </label>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
            <div className="flex items-center gap-3 mb-2">
              <label className="inline-flex items-center">
                <input type="radio" name="locationChoice" checked={!useCustomLocation} onChange={() => setUseCustomLocation(false)} className="h-4 w-4" />
                <span className="ml-2 text-sm">Use saved address</span>
              </label>
              <label className="inline-flex items-center">
                <input type="radio" name="locationChoice" checked={useCustomLocation} onChange={() => setUseCustomLocation(true)} className="h-4 w-4" />
                <span className="ml-2 text-sm">Enter custom address</span>
              </label>
            </div>

            {!useCustomLocation ? (
              <div className="text-sm text-gray-700 mb-2">
                {userAddress ? (
                  <div>
                    <div>{userAddress}</div>
                    <div className="text-xs text-gray-500">{userPincode}</div>
                  </div>
                ) : (
                  <div className="text-xs text-gray-500">No saved address. Please enter a custom address.</div>
                )}
              </div>
            ) : (
              <div className="grid gap-2">
                <input placeholder="Custom address" value={customAddress} onChange={(e) => setCustomAddress(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-md" />
                <input placeholder="Pincode" value={customPincode} onChange={(e) => setCustomPincode(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-md" />
              </div>
            )}
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Add Photo / Scan</label>
            <div className="flex items-center gap-3">
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              <button type="button" onClick={triggerFileInput} className="px-4 py-3 bg-gray-100 rounded-md">Upload</button>
              <button 
                type="button" 
                onClick={handleScan} 
                disabled={!selectedFile || ocrRunning || !isWorkerReady} 
                className="px-4 py-3 bg-blue-600 text-white rounded-md disabled:opacity-50"
              >
                {ocrRunning ? 'Scanning...' : (isWorkerReady ? 'Scan (OCR)' : 'OCR Loading...')}
              </button>
              {imagePreview && (<img src={imagePreview} alt="preview" className="w-20 h-20 object-cover rounded-md border" />)}
            </div>
            {ocrText && (
              <div className="mt-2 p-2 bg-gray-50 rounded text-xs text-gray-700">
                <strong>OCR Result:</strong>
                <pre className="whitespace-pre-wrap text-xs">{ocrText}</pre>
              </div>
            )}
            <p className="text-xs text-gray-500 mt-2">You can upload a label image to try OCR (manual review required).</p>
          </div>

          <div className="flex space-x-3">
            <button type="button" onClick={requestClose} className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200">Cancel</button>
            <button type="submit" className="flex-1 px-4 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-300" disabled={isSubmitting || !name || !expiryDate}>
              {isSubmitting ? 'Saving...' : 'Add Item'}
            </button>
          </div>

          {(lastDebug || lastResult) && (
            <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded text-xs">
              {lastDebug && (
                <div>
                  <strong>Last payload:</strong>
                  <pre className="whitespace-pre-wrap">{lastDebug}</pre>
                </div>
              )}
              {lastResult && (
                <div className="mt-2">
                  <strong>Last result:</strong>
                  <pre className="whitespace-pre-wrap">{lastResult}</pre>
                </div>
              )}
            </div>
          )}
        </form>
      </div>
    </div>, document.body
  );
}

export default AddFoodItem;