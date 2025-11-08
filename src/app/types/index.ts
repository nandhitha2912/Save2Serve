import { User } from '@supabase/supabase-js';

export interface NewFoodItem {
  name: string;
  expiry_date: string | Date;
  category: string;
  quantity: number;
  shareable: boolean;
  address?: string | null;
  pincode?: string | null;
  photo_url?: string | null;
}

export interface FoodItem extends NewFoodItem {
  expiry_date: Date;
  id: string;
  user_id: string;
  isSharedByOthers?: boolean;
}

export interface SupabaseFoodItem extends Omit<FoodItem, 'expiry_date'> {
  expiry_date: string; 
  created_at: string; 
}

export interface DashboardProps {
  user: User | null | undefined;
}

export interface FoodItemCardProps {
  item: FoodItem;
  onDelete: (id: string) => Promise<void>;
  onToggleShare: (id: string, currentStatus: boolean) => Promise<void>;
}

export interface AddFoodItemProps {
  onClose: () => void;
  onAdd: (item: NewFoodItem) => Promise<FoodItem | null>;
}

export interface RecipeSuggestionsProps {
  ingredients: string[];
}

export type FilterType =
  | 'all'
  | 'expiring-soon'
  | 'expired'
  | 'available-to-share'
  | 'shared-by-others'
  | 'my-items'
  | 'others-items';

export interface AppState {
  foodItems: FoodItem[];
  loading: boolean;
  error: Error | null;
}


export interface Recipe {
  id: number;
  title: string;
  image: string;
  missedIngredientCount: number;
  usedIngredientCount: number;
  sourceUrl: string;
}