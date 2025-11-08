"use client";

import { format, differenceInDays, startOfToday } from "date-fns";
import { IconTrash, IconShare, IconShareOff, IconHandGrab } from "@tabler/icons-react"; 

interface FoodItem {
  id: string;
  name: string;
  expiry_date: Date;
  category: string;
  quantity: number;
  shareable: boolean;
  user_id: string;
  isSharedByOthers?: boolean;
}

interface FoodItemCardProps {
  item: FoodItem;
  onDelete: (id: string) => void;
  onToggleShare: (id: string, currentStatus: boolean) => void;
  onRequest: (item: FoodItem) => void; 
  currentUserId?: string | null;
}

export default function FoodItemCard({ 
  item, 
  onDelete, 
  onToggleShare, 
  onRequest, 
  currentUserId 
}: FoodItemCardProps) {
  
  const today = startOfToday(); 
  const expiryDate = new Date(item.expiry_date);
  const daysUntilExpiry = differenceInDays(expiryDate, today);

  let statusClass = "";
  let statusText = "";

  if (daysUntilExpiry < 0) {
    statusClass = "bg-red-100 text-red-800";
    statusText = "Expired";
  } else if (daysUntilExpiry <= 3) {
    statusClass = "bg-yellow-100 text-yellow-800";

    statusText = daysUntilExpiry === 0 ? "Expires today" : `Expires in ${daysUntilExpiry} day${daysUntilExpiry !== 1 ? 's' : ''}`;
  } else {
    statusClass = "bg-green-100 text-green-800";
    statusText = `Expires in ${daysUntilExpiry} days`;
  }

  const isMyItem = item.user_id === currentUserId;

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200 flex flex-col justify-between">
      <div className="p-4">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-bold text-lg">{item.name}</h3>
            <p className="text-gray-600 text-sm">{item.category}</p>
            {item.isSharedByOthers && (
              <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full mt-1 inline-block">
                Shared by another user
              </span>
            )}

            {isMyItem && item.shareable && (
              <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full mt-1 inline-block">
                You're sharing
              </span>
            )}
          </div>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusClass}`}>
            {statusText}
          </span>
        </div>

        <div className="mt-4">
          <p className="text-sm">
            <span className="font-medium">Quantity:</span> {item.quantity}
          </p>
          <p className="text-sm">
            <span className="font-medium">Expiry Date:</span> {format(expiryDate, 'MMM dd, yyyy')}
          </p>
        </div>
      </div>

      <div className="mt-4 p-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
        
        {isMyItem && (
          <>
            <button
              onClick={() => onToggleShare(item.id, item.shareable)}
              className={`flex items-center gap-1 text-sm px-3 py-1 rounded-md ${item.shareable ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}
            >
              {item.shareable ? (
                <><IconShareOff size={16} /> Stop Sharing</>
              ) : (
                <><IconShare size={16} /> Share</>
              )}
            </button>
            <button
              onClick={() => onDelete(item.id)}
              className="text-red-600 hover:text-red-800"
              aria-label="Delete item"
            >
              <IconTrash size={18} />
            </button>
          </>
        )}

        {!isMyItem && item.shareable && (
          <button
            onClick={() => onRequest(item)}
            className="flex w-full items-center justify-center gap-2 text-sm px-3 py-2 rounded-md bg-green-600 text-white hover:bg-green-700"
          >
            <IconHandGrab size={16} />
            Request This Item
          </button>
        )}

        {!isMyItem && !item.shareable && (
           <span className="text-sm text-gray-400">Not available for sharing</span>
        )}

      </div>
    </div>
  );
}