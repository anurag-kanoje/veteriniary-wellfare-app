import { supabase } from '../lib/supabaseClient';

export type Gaushala = {
  id: string;
  name: string;
  name_local: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  district: string | null;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
  capacity: number | null;
  current_count: number | null;
  accepts_donations: boolean;
  offers_adoption: boolean;
  verified: boolean;
  created_at: string;
  updated_at: string;
};

export type CreateGaushalaInput = {
  name: string;
  name_local?: string;
  phone?: string;
  email?: string;
  address?: string;
  district?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  capacity?: number;
  accepts_donations?: boolean;
  offers_adoption?: boolean;
};

export class GaushalaService {
  /**
   * Get all verified gaushalas
   */
  static async getGaushalas(): Promise<{ data: Gaushala[] | null; error: Error | null }> {
    try {
      // @ts-ignore - Supabase v2.x API compatibility
      const { data, error } = await supabase
        .from('gaushalas')
        .select('*')
        .eq('verified', true)
        .order('name', { ascending: true });

      if (error) {
        return { data: null, error: error as Error };
      }

      return { data: data as Gaushala[], error: null };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  }

  /**
   * Get gaushalas filtered by district
   */
  static async getGaushalasByDistrict(
    district: string
  ): Promise<{ data: Gaushala[] | null; error: Error | null }> {
    try {
      // @ts-ignore - Supabase v2.x API compatibility
      const { data, error } = await supabase
        .from('gaushalas')
        .select('*')
        .eq('verified', true)
        .ilike('district', `%${district}%`)
        .order('name', { ascending: true });

      if (error) {
        return { data: null, error: error as Error };
      }

      return { data: data as Gaushala[], error: null };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  }

  /**
   * Search gaushalas by name or address
   */
  static async searchGaushalas(
    query: string
  ): Promise<{ data: Gaushala[] | null; error: Error | null }> {
    try {
      // @ts-ignore - Supabase v2.x API compatibility
      const { data, error } = await supabase
        .from('gaushalas')
        .select('*')
        .eq('verified', true)
        .or(`name.ilike.%${query}%,name_local.ilike.%${query}%,address.ilike.%${query}%,district.ilike.%${query}%`)
        .order('name', { ascending: true });

      if (error) {
        return { data: null, error: error as Error };
      }

      return { data: data as Gaushala[], error: null };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  }

  /**
   * Get a single gaushala by ID
   */
  static async getGaushala(id: string): Promise<{ data: Gaushala | null; error: Error | null }> {
    try {
      // @ts-ignore - Supabase v2.x API compatibility
      const { data, error } = await supabase
        .from('gaushalas')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        return { data: null, error: error as Error };
      }

      return { data: data as Gaushala, error: null };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  }

  /**
   * Create a gaushala (admin only)
   */
  static async createGaushala(
    input: CreateGaushalaInput
  ): Promise<{ data: Gaushala | null; error: Error | null }> {
    try {
      // @ts-ignore - Supabase v2.x API compatibility
      const insertResult = await supabase
        .from('gaushalas')
        .insert({
          name: input.name,
          name_local: input.name_local || null,
          phone: input.phone || null,
          email: input.email || null,
          address: input.address || null,
          district: input.district || null,
          state: input.state || 'Chhattisgarh',
          latitude: input.latitude || null,
          longitude: input.longitude || null,
          capacity: input.capacity || null,
          accepts_donations: input.accepts_donations ?? true,
          offers_adoption: input.offers_adoption ?? true,
          verified: false,
        })
        .select()
        .single();

      // @ts-ignore - Supabase v2.x API compatibility
      const { data, error } = insertResult;

      if (error) {
        return { data: null, error: error as Error };
      }

      return { data: data as Gaushala, error: null };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  }
}
