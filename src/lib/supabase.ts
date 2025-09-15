import { createClient } from '@supabase/supabase-js';

// ⚠️ Claves embebidas (no usaremos secrets en Vercel)
const supabaseUrl = 'https://hqrobbmdvanuozzhjdun.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhxcm9iYm1kdmFudW96emhqZHVuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4MjY0ODgsImV4cCI6MjA2NjQwMjQ4OH0.Pv6RDwe1-1rlxDPdEw-hD_kuxRDQsEwG4MK41QSzTdc';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase configuration');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      vacation_requests: {
        Row: {
          id: string;
          created_at: string;
          full_name: string;
          email: string;
          status_while_away: 'OOO' | 'WFH' | 'Partial-Day' | 'Sick' | 'Parental-Leave' | 'Other';
          start_date: string;
          end_date: string;
          manager_email: string;
          manager_name: string | null;
          comments: string | null;
          inserted_by: string | null;
          ack_method: string | null;
          ack_status: string | null;
          ack_url: string | null;
          ack_recorded_at: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          full_name: string;
          email: string;
          status_while_away: 'OOO' | 'WFH' | 'Partial-Day' | 'Sick' | 'Parental-Leave' | 'Other';
          start_date: string;
          end_date: string;
          manager_email: string;
          manager_name?: string | null;
          comments?: string | null;
          inserted_by?: string | null;
          ack_method?: string | null;
          ack_status?: string | null;
          ack_url?: string | null;
          ack_recorded_at?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          full_name?: string;
          email?: string;
          status_while_away?: 'OOO' | 'WFH' | 'Partial-Day' | 'Sick' | 'Parental-Leave' | 'Other';
          start_date?: string;
          end_date?: string;
          manager_email?: string;
          manager_name?: string | null;
          comments?: string | null;
          inserted_by?: string | null;
          ack_method?: string | null;
          ack_status?: string | null;
          ack_url?: string | null;
          ack_recorded_at?: string | null;
        };
      };
      travel_notifications: {
        Row: {
          id: string;
          created_at: string;
          full_name: string;
          email: string;
          division: string;
          start_date: string;
          end_date: string;
          destination: string;
          purpose: string;
          additional_expenses_needed: boolean;
          additional_expenses_explanation: string | null;
          additional_expenses_budget: number | null;
          emergency_contact: string | null;
          emergency_contact_phone: string | null;
          flight_info: string | null;
          hotel_booking: string | null;
          inserted_by: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          full_name: string;
          email: string;
          division: string;
          start_date: string;
          end_date: string;
          destination: string;
          purpose: string;
          additional_expenses_needed: boolean;
          additional_expenses_explanation?: string | null;
          additional_expenses_budget?: number | null;
          emergency_contact?: string | null;
          emergency_contact_phone?: string | null;
          flight_info?: string | null;
          hotel_booking?: string | null;
          inserted_by?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          full_name?: string;
          email?: string;
          division?: string;
          start_date?: string;
          end_date?: string;
          destination?: string;
          purpose?: string;
          additional_expenses_needed?: boolean;
          additional_expenses_explanation?: string | null;
          additional_expenses_budget?: number | null;
          emergency_contact?: string | null;
          emergency_contact_phone?: string | null;
          flight_info?: string | null;
          hotel_booking?: string | null;
          inserted_by?: string | null;
        };
      };
      it_equipment_requests: {
        Row: {
          id: string;
          created_at: string;
          requester: string;
          email: string;
          equipment: 'Laptop' | 'Monitor' | 'Keyboard' | 'Mouse' | 'Headset' | 'Dock' | 'Cable' | 'Adapter' | 'Other';
          notes: string | null;
          inserted_by: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          requester: string;
          email: string;
          equipment: 'Laptop' | 'Monitor' | 'Keyboard' | 'Mouse' | 'Headset' | 'Dock' | 'Cable' | 'Adapter' | 'Other';
          notes?: string | null;
          inserted_by?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          requester?: string;
          email?: string;
          equipment?: 'Laptop' | 'Monitor' | 'Keyboard' | 'Mouse' | 'Headset' | 'Dock' | 'Cable' | 'Adapter' | 'Other';
          notes?: string | null;
          inserted_by?: string | null;
        };
      };
    };
  };
};