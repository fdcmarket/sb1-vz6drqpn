import { supabase } from '../supabase';
import type { FeedSchedule, FeedScheduleFormData, FeedLog, Notification } from '../types';

export async function getFeedSchedules(options?: {
  status?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}) {
  try {
    let query = supabase
      .from('feed_schedules')
      .select(`
        *,
        livestock:livestock_id (
          id,
          nama,
          kode_ternak,
          spesies,
          lokasi_kandang
        )
      `)
      .order('tanggal', { ascending: false })
      .order('waktu_pemberian', { ascending: false });

    if (options?.status) {
      query = query.eq('status', options.status);
    }

    if (options?.startDate) {
      query = query.gte('tanggal', options.startDate);
    }

    if (options?.endDate) {
      query = query.lte('tanggal', options.endDate);
    }

    const { data, error } = await query;

    if (error) throw error;

    let schedules = data as FeedSchedule[];

    if (options?.search && schedules) {
      const searchLower = options.search.toLowerCase();
      schedules = schedules.filter((schedule) => {
        const livestock = schedule.livestock as any;
        return (
          livestock?.nama?.toLowerCase().includes(searchLower) ||
          livestock?.kode_ternak?.toLowerCase().includes(searchLower) ||
          livestock?.lokasi_kandang?.toLowerCase().includes(searchLower) ||
          schedule.jenis_pakan?.toLowerCase().includes(searchLower)
        );
      });
    }

    return { data: schedules, error: null };
  } catch (error) {
    console.error('Error fetching feed schedules:', error);
    return { data: null, error };
  }
}

export async function getFeedSchedule(id: string) {
  try {
    const { data, error } = await supabase
      .from('feed_schedules')
      .select(`
        *,
        livestock:livestock_id (
          id,
          nama,
          kode_ternak,
          spesies,
          lokasi_kandang
        )
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return { data: data as FeedSchedule | null, error: null };
  } catch (error) {
    console.error('Error fetching feed schedule:', error);
    return { data: null, error };
  }
}

export async function createFeedSchedule(scheduleData: FeedScheduleFormData) {
  try {
    const { data, error } = await supabase
      .from('feed_schedules')
      .insert([{
        livestock_id: scheduleData.livestock_id,
        livestock_code: scheduleData.livestock_code,
        tanggal: scheduleData.tanggal,
        waktu_pemberian: scheduleData.waktu_pemberian,
        jumlah_pakan: scheduleData.jumlah_pakan,
        jenis_pakan: scheduleData.jenis_pakan,
        catatan: scheduleData.catatan,
        device_id: scheduleData.device_id,
        status: 'scheduled'
      }])
      .select()
      .single();

    if (error) throw error;
    return { data: data as FeedSchedule, error: null };
  } catch (error) {
    console.error('Error creating feed schedule:', error);
    return { data: null, error };
  }
}

export async function updateFeedSchedule(id: string, scheduleData: Partial<FeedScheduleFormData>) {
  try {
    const updateData: any = {};

    if (scheduleData.livestock_id) updateData.livestock_id = scheduleData.livestock_id;
    if (scheduleData.livestock_code !== undefined) updateData.livestock_code = scheduleData.livestock_code;
    if (scheduleData.tanggal) updateData.tanggal = scheduleData.tanggal;
    if (scheduleData.waktu_pemberian) updateData.waktu_pemberian = scheduleData.waktu_pemberian;
    if (scheduleData.jumlah_pakan !== undefined) updateData.jumlah_pakan = scheduleData.jumlah_pakan;
    if (scheduleData.jenis_pakan !== undefined) updateData.jenis_pakan = scheduleData.jenis_pakan;
    if (scheduleData.catatan !== undefined) updateData.catatan = scheduleData.catatan;
    if (scheduleData.device_id !== undefined) updateData.device_id = scheduleData.device_id;

    const { data, error } = await supabase
      .from('feed_schedules')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return { data: data as FeedSchedule, error: null };
  } catch (error) {
    console.error('Error updating feed schedule:', error);
    return { data: null, error };
  }
}

export async function deleteFeedSchedule(id: string) {
  try {
    const { error } = await supabase
      .from('feed_schedules')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { data: true, error: null };
  } catch (error) {
    console.error('Error deleting feed schedule:', error);
    return { data: null, error };
  }
}

export async function markScheduleCompleted(
  scheduleId: string,
  options?: {
    actual_quantity?: number;
    notes?: string;
    device_id?: string;
    payload?: Record<string, any>;
  }
) {
  try {
    const { data: schedule, error: scheduleError } = await supabase
      .from('feed_schedules')
      .select('*, livestock:livestock_id(nama, kode_ternak)')
      .eq('id', scheduleId)
      .single();

    if (scheduleError) throw scheduleError;

    const { error: updateError } = await supabase
      .from('feed_schedules')
      .update({ status: 'completed' })
      .eq('id', scheduleId);

    if (updateError) throw updateError;

    const { error: logError } = await supabase
      .from('feed_logs')
      .insert([{
        schedule_id: scheduleId,
        livestock_id: schedule.livestock_id,
        status: 'completed',
        actual_quantity: options?.actual_quantity || schedule.jumlah_pakan,
        notes: options?.notes,
        device_id: options?.device_id,
        payload: options?.payload,
        executed_at: new Date().toISOString()
      }]);

    if (logError) throw logError;

    const livestock = schedule.livestock as any;
    await createNotification({
      type: 'feed_completed',
      title: 'Pemberian Pakan Selesai',
      message: `Pakan untuk ${livestock?.nama || 'ternak'} (${livestock?.kode_ternak || '-'}) telah diberikan sebanyak ${options?.actual_quantity || schedule.jumlah_pakan} kg`,
      reference_id: scheduleId,
      reference_type: 'feed_schedule'
    });

    return { data: true, error: null };
  } catch (error) {
    console.error('Error marking schedule as completed:', error);
    return { data: null, error };
  }
}

export async function markScheduleSkipped(
  scheduleId: string,
  notes?: string
) {
  try {
    const { data: schedule, error: scheduleError } = await supabase
      .from('feed_schedules')
      .select('*, livestock:livestock_id(nama, kode_ternak)')
      .eq('id', scheduleId)
      .single();

    if (scheduleError) throw scheduleError;

    const { error: updateError } = await supabase
      .from('feed_schedules')
      .update({ status: 'skipped' })
      .eq('id', scheduleId);

    if (updateError) throw updateError;

    const { error: logError } = await supabase
      .from('feed_logs')
      .insert([{
        schedule_id: scheduleId,
        livestock_id: schedule.livestock_id,
        status: 'skipped',
        notes: notes || 'Dilewati',
        executed_at: new Date().toISOString()
      }]);

    if (logError) throw logError;

    const livestock = schedule.livestock as any;
    await createNotification({
      type: 'feed_skipped',
      title: 'Jadwal Pakan Dilewati',
      message: `Jadwal pakan untuk ${livestock?.nama || 'ternak'} (${livestock?.kode_ternak || '-'}) telah dilewati. ${notes || ''}`,
      reference_id: scheduleId,
      reference_type: 'feed_schedule'
    });

    return { data: true, error: null };
  } catch (error) {
    console.error('Error marking schedule as skipped:', error);
    return { data: null, error };
  }
}

export async function getFeedLogs(scheduleId: string) {
  try {
    const { data, error } = await supabase
      .from('feed_logs')
      .select('*')
      .eq('schedule_id', scheduleId)
      .order('executed_at', { ascending: false });

    if (error) throw error;
    return { data: data as FeedLog[], error: null };
  } catch (error) {
    console.error('Error fetching feed logs:', error);
    return { data: null, error };
  }
}

export async function createNotification(notificationData: {
  type: string;
  title: string;
  message: string;
  reference_id?: string;
  reference_type?: string;
  user_id?: string;
}) {
  try {
    const { error } = await supabase
      .from('notifications')
      .insert([{
        ...notificationData,
        is_read: false
      }]);

    if (error) throw error;
    return { data: true, error: null };
  } catch (error) {
    console.error('Error creating notification:', error);
    return { data: null, error };
  }
}

export async function getNotifications(options?: {
  isRead?: boolean;
  limit?: number;
}) {
  try {
    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });

    if (options?.isRead !== undefined) {
      query = query.eq('is_read', options.isRead);
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error) throw error;
    return { data: data as Notification[], error: null };
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return { data: null, error };
  }
}

export async function markNotificationAsRead(id: string) {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);

    if (error) throw error;
    return { data: true, error: null };
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return { data: null, error };
  }
}

export function formatScheduleDateTime(date: string, time: string): string {
  try {
    const dateObj = new Date(`${date}T${time}`);
    return dateObj.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return `${date} ${time}`;
  }
}
