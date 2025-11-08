"use client";

import { format, differenceInDays, isBefore } from "date-fns";
import { FoodItem, FilterType } from "../types";

/**
 * Convert a Date or ISO date string to formatted display string
 */
export const formatDate = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, "MMM dd, yyyy");
};

/**
 * Calculate number of days until expiry
 */
export const getDaysUntilExpiry = (expiryDate: Date | string): number => {
  const dateObj = typeof expiryDate === 'string' ? new Date(expiryDate) : expiryDate;
  const today = new Date();
  return differenceInDays(dateObj, today);
};

/**
 * Check if a date is in the past
 */
export const isExpired = (expiryDate: Date | string): boolean => {
  const dateObj = typeof expiryDate === 'string' ? new Date(expiryDate) : expiryDate;
  return isBefore(dateObj, new Date());
};

/**
 * Check if item is expiring within next 3 days
 */
export const isExpiringSoon = (expiryDate: Date | string): boolean => {
  const dateObj = typeof expiryDate === 'string' ? new Date(expiryDate) : expiryDate;
  const daysUntilExpiry = getDaysUntilExpiry(dateObj);
  return daysUntilExpiry >= 0 && daysUntilExpiry <= 3;
};


export const filterFoodItems = (items: FoodItem[], filter: FilterType): FoodItem[] => {
  return items.filter((item) => {
    const expiryDate = new Date(item.expiry_date);

    switch (filter) {
      case "expiring-soon":
        return isExpiringSoon(expiryDate);
      case "expired":
        return isExpired(expiryDate);
      case "available-to-share":
        return item.shareable === true;
      case "all":
        return true;
      case "my-items":
      case "others-items":
      case "shared-by-others":
        return true;
      default: {
        const exhaustiveCheck: never = filter;
        return exhaustiveCheck;
      }
    }
  });
};
