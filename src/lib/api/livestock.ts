import { supabase } from '../supabase';
import type { Livestock, LivestockFormData } from '../types';

export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

export async function getLivestockList(peternak_id?: string): Promise<ApiResponse<Livestock[]>> {
  try {
    let query = supabase
      .from('livestock')
      .select('*');

    if (peternak_id) {
      query = query.eq('peternak_id', peternak_id);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) throw error;

    return { data: data || [] };
  } catch (error: any) {
    console.error('Error fetching livestock:', error);
    return { error: error.message || 'Gagal memuat data ternak' };
  }
}

export async function createLivestock(
  formData: LivestockFormData
): Promise<ApiResponse<Livestock>> {
  try {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return { error: 'User tidak terautentikasi' };
    }

    const livestockData = {
      peternak_id: user.id,
      nama: formData.nama,
      kode_ternak: formData.kode_ternak || null,
      spesies: formData.spesies,
      jenis_kelamin: formData.jenis_kelamin,
      tanggal_lahir: formData.tanggal_lahir,
      berat_badan: formData.berat_badan,
      status_kesehatan: formData.status_kesehatan,
      lokasi_kandang: formData.lokasi_kandang,
    };

    const { data, error } = await supabase
      .from('livestock')
      .insert([livestockData])
      .select()
      .single();

    if (error) {
      throw error;
    }

    return { data };
  } catch (error: any) {
    console.error('Error creating livestock:', error);
    return { error: error.message || 'Gagal menambahkan ternak' };
  }
}

export async function updateLivestock(
  id: string,
  formData: LivestockFormData
): Promise<ApiResponse<Livestock>> {
  try {
    const livestockData = {
      nama: formData.nama,
      kode_ternak: formData.kode_ternak || null,
      spesies: formData.spesies,
      jenis_kelamin: formData.jenis_kelamin,
      tanggal_lahir: formData.tanggal_lahir,
      berat_badan: formData.berat_badan,
      status_kesehatan: formData.status_kesehatan,
      lokasi_kandang: formData.lokasi_kandang,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('livestock')
      .update(livestockData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return { data };
  } catch (error: any) {
    console.error('Error updating livestock:', error);
    return { error: error.message || 'Gagal mengupdate ternak' };
  }
}

export async function getLivestockById(id: string): Promise<ApiResponse<Livestock>> {
  try {
    const { data, error } = await supabase
      .from('livestock')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return { error: 'Data ternak tidak ditemukan' };

    return { data };
  } catch (error: any) {
    console.error('Error fetching livestock:', error);
    return { error: error.message || 'Gagal memuat data ternak' };
  }
}

export async function deleteLivestock(id: string): Promise<ApiResponse<void>> {
  try {
    const { error } = await supabase
      .from('livestock')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return {};
  } catch (error: any) {
    console.error('Error deleting livestock:', error);
    return { error: error.message || 'Gagal menghapus ternak' };
  }
}
