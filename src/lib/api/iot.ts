import { supabase } from '../supabase';
import type { IoTDevice, IoTDeviceFormData, IoTLog } from '../types';

export async function getDeviceList() {
  try {
    const { data, error } = await supabase
      .from('iot_devices')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data: data as IoTDevice[], error: null };
  } catch (error) {
    console.error('Error fetching devices:', error);
    return { data: null, error };
  }
}

export async function getDevice(idOrDeviceId: string) {
  try {
    const { data, error } = await supabase
      .from('iot_devices')
      .select('*')
      .or(`id.eq.${idOrDeviceId},device_id.eq.${idOrDeviceId}`)
      .maybeSingle();

    if (error) throw error;
    return { data: data as IoTDevice | null, error: null };
  } catch (error) {
    console.error('Error fetching device:', error);
    return { data: null, error };
  }
}

export async function createDevice(deviceData: IoTDeviceFormData) {
  try {
    const { data: existing } = await supabase
      .from('iot_devices')
      .select('device_id')
      .eq('device_id', deviceData.device_id)
      .maybeSingle();

    if (existing) {
      return {
        data: null,
        error: { message: 'Device ID sudah terdaftar. Gunakan Device ID yang berbeda.' }
      };
    }

    const { data, error } = await supabase
      .from('iot_devices')
      .insert([{
        device_id: deviceData.device_id,
        name: deviceData.name,
        nama_device: deviceData.name,
        device_type: deviceData.device_type,
        tipe_sensor: deviceData.device_type ? [deviceData.device_type] : null,
        location: deviceData.location,
        lokasi: deviceData.location,
        metadata: deviceData.metadata,
        status: 'offline',
        status_online: false,
        last_seen: null,
        last_ping: null
      }])
      .select()
      .single();

    if (error) throw error;
    return { data: data as IoTDevice, error: null };
  } catch (error) {
    console.error('Error creating device:', error);
    return { data: null, error };
  }
}

export async function updateDevice(id: string, deviceData: Partial<IoTDeviceFormData>) {
  try {
    const updateData: any = {};

    if (deviceData.name) {
      updateData.name = deviceData.name;
      updateData.nama_device = deviceData.name;
    }
    if (deviceData.device_type !== undefined) {
      updateData.device_type = deviceData.device_type;
      updateData.tipe_sensor = deviceData.device_type ? [deviceData.device_type] : null;
    }
    if (deviceData.location !== undefined) {
      updateData.location = deviceData.location;
      updateData.lokasi = deviceData.location;
    }
    if (deviceData.metadata !== undefined) {
      updateData.metadata = deviceData.metadata;
    }

    const { data, error } = await supabase
      .from('iot_devices')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return { data: data as IoTDevice, error: null };
  } catch (error) {
    console.error('Error updating device:', error);
    return { data: null, error };
  }
}

export async function deleteDevice(id: string) {
  try {
    const { error } = await supabase
      .from('iot_devices')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { data: true, error: null };
  } catch (error) {
    console.error('Error deleting device:', error);
    return { data: null, error };
  }
}

export async function setDeviceStatus(
  deviceId: string,
  status: 'online' | 'offline',
  lastSeen?: string
) {
  try {
    const timestamp = lastSeen || new Date().toISOString();
    const updateData: any = {
      status,
      status_online: status === 'online',
      last_seen: timestamp,
      last_ping: timestamp
    };

    const { data, error } = await supabase
      .from('iot_devices')
      .update(updateData)
      .eq('device_id', deviceId)
      .select()
      .single();

    if (error) throw error;
    return { data: data as IoTDevice, error: null };
  } catch (error) {
    console.error('Error setting device status:', error);
    return { data: null, error };
  }
}

export async function getDeviceLogs(
  deviceId: string,
  options?: { limit?: number; since?: string }
) {
  try {
    let query = supabase
      .from('iot_logs')
      .select('*')
      .eq('device_id', deviceId)
      .order('received_at', { ascending: false });

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    if (options?.since) {
      query = query.gte('received_at', options.since);
    }

    const { data, error } = await query;

    if (error) throw error;
    return { data: data as IoTLog[], error: null };
  } catch (error) {
    console.error('Error fetching device logs:', error);
    return { data: null, error };
  }
}

export async function checkOfflineDevices(thresholdMinutes: number = 15) {
  try {
    const thresholdDate = new Date();
    thresholdDate.setMinutes(thresholdDate.getMinutes() - thresholdMinutes);

    const { data, error } = await supabase
      .from('iot_devices')
      .update({
        status: 'offline',
        status_online: false
      })
      .lt('last_seen', thresholdDate.toISOString())
      .neq('status', 'offline')
      .select();

    if (error) throw error;
    return { data: data as IoTDevice[], error: null };
  } catch (error) {
    console.error('Error checking offline devices:', error);
    return { data: null, error };
  }
}

export function formatLastSeen(lastSeen?: string): string {
  if (!lastSeen) return 'Tidak pernah';

  const date = new Date(lastSeen);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Baru saja';
  if (diffMins < 60) return `${diffMins} menit lalu`;
  if (diffHours < 24) return `${diffHours} jam lalu`;
  if (diffDays < 7) return `${diffDays} hari lalu`;

  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
