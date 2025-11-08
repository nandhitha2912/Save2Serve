export interface Profile {
  id: string;
  full_name: string | null;
  address: string | null;
  pincode: string | null;
  created_at: string;
}

export interface LocationData {
  address: string;
  pincode: string;
}