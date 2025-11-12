import { supabase } from '../supabase';
import type {
  Listing,
  ListingFormData,
  Order,
  CreateOrderData,
  Payment,
  Escrow,
  Refund,
  BankAccount,
  PaymentProof,
  UploadPaymentProofData
} from '../types';

export async function getListings(options?: {
  page?: number;
  limit?: number;
  q?: string;
  sale_type?: string;
  status?: string;
  seller_id?: string;
}) {
  try {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('listings')
      .select(`
        *,
        livestock:livestock_id (
          id,
          nama,
          kode_ternak,
          spesies,
          jenis_kelamin,
          tanggal_lahir
        )
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (options?.seller_id) {
      query = query.eq('seller_id', options.seller_id);
      if (options?.status) {
        query = query.eq('status', options.status);
      }
    } else {
      if (options?.status) {
        query = query.eq('status', options.status);
      } else {
        query = query.eq('status', 'published');
      }
    }

    if (options?.sale_type) {
      query = query.eq('sale_type', options.sale_type);
    }

    if (options?.q) {
      query = query.or(`title.ilike.%${options.q}%,description.ilike.%${options.q}%`);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      data: data as Listing[],
      count: count || 0,
      page,
      limit,
      totalPages: count ? Math.ceil(count / limit) : 0,
      error: null
    };
  } catch (error) {
    console.error('Error fetching listings:', error);
    return { data: null, count: 0, page: 1, limit: 20, totalPages: 0, error };
  }
}

export async function getListing(id: string) {
  try {
    const { data, error } = await supabase
      .from('listings')
      .select(`
        *,
        livestock:livestock_id (
          id,
          nama,
          kode_ternak,
          spesies,
          jenis_kelamin,
          tanggal_lahir,
          berat_badan,
          lokasi_kandang
        )
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return { data: data as Listing | null, error: null };
  } catch (error) {
    console.error('Error fetching listing:', error);
    return { data: null, error };
  }
}

export async function createListing(listingData: ListingFormData) {
  try {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('User not authenticated');
    }

    const { data, error } = await supabase
      .from('listings')
      .insert([{
        seller_id: user.id,
        ...listingData,
        status: 'draft'
      }])
      .select()
      .single();

    if (error) throw error;
    return { data: data as Listing, error: null };
  } catch (error: any) {
    console.error('Error creating listing:', error);
    return { data: null, error };
  }
}

export async function updateListing(id: string, listingData: Partial<ListingFormData>) {
  try {
    const { data, error } = await supabase
      .from('listings')
      .update(listingData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return { data: data as Listing, error: null };
  } catch (error) {
    console.error('Error updating listing:', error);
    return { data: null, error };
  }
}

export async function publishListing(id: string) {
  try {
    const { data, error } = await supabase
      .from('listings')
      .update({ status: 'published' })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return { data: data as Listing, error: null };
  } catch (error) {
    console.error('Error publishing listing:', error);
    return { data: null, error };
  }
}

export async function unpublishListing(id: string) {
  try {
    const { data, error } = await supabase
      .from('listings')
      .update({ status: 'draft' })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return { data: data as Listing, error: null };
  } catch (error) {
    console.error('Error unpublishing listing:', error);
    return { data: null, error };
  }
}

export async function archiveListing(id: string) {
  try {
    const { data, error } = await supabase
      .from('listings')
      .update({ status: 'archived' })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return { data: data as Listing, error: null };
  } catch (error) {
    console.error('Error archiving listing:', error);
    return { data: null, error };
  }
}

export async function deleteListing(id: string) {
  try {
    const { error } = await supabase
      .from('listings')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { data: true, error: null };
  } catch (error) {
    console.error('Error deleting listing:', error);
    return { data: null, error };
  }
}

export async function createOrder(orderData: CreateOrderData) {
  try {
    const { data: listing, error: listingError } = await getListing(orderData.listing_id);

    if (listingError || !listing) {
      throw new Error('Listing not found');
    }

    if (listing.stock < orderData.quantity) {
      throw new Error('Insufficient stock');
    }

    const totalAmount = listing.price_idr * orderData.quantity;

    const { data, error } = await supabase
      .from('orders')
      .insert([{
        buyer_id: orderData.buyer_id,
        listing_id: orderData.listing_id,
        quantity: orderData.quantity,
        total_amount: totalAmount,
        currency: listing.price_currency,
        payment_method: orderData.payment_method,
        notes: orderData.notes,
        status: 'pending'
      }])
      .select()
      .single();

    if (error) throw error;

    const { error: itemError } = await supabase
      .from('order_items')
      .insert([{
        order_id: data.id,
        listing_id: orderData.listing_id,
        price: listing.price_idr,
        quantity: orderData.quantity,
        subtotal: totalAmount
      }]);

    if (itemError) throw itemError;

    const { error: stockError } = await supabase
      .from('listings')
      .update({
        stock: listing.stock - orderData.quantity
      })
      .eq('id', orderData.listing_id);

    if (stockError) throw stockError;

    await createNotification({
      type: 'order_created',
      title: 'Pesanan Baru Dibuat',
      message: `Pesanan untuk ${listing.title} telah dibuat. Total: Rp ${totalAmount.toLocaleString('id-ID')}`,
      reference_id: data.id,
      reference_type: 'order',
      user_id: orderData.buyer_id
    });

    return { data: data as Order, error: null };
  } catch (error: any) {
    console.error('Error creating order:', error);
    return { data: null, error };
  }
}

export async function getOrder(id: string) {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        listing:listing_id (
          id,
          title,
          description,
          price_idr,
          sale_type,
          images,
          seller_id
        ),
        escrow:escrow_id (*)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return { data: data as Order | null, error: null };
  } catch (error) {
    console.error('Error fetching order:', error);
    return { data: null, error };
  }
}

export async function getOrdersForUser(userId: string, options?: {
  role?: 'buyer' | 'seller';
  status?: string;
  page?: number;
  limit?: number;
}) {
  try {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('orders')
      .select(`
        *,
        listing:listing_id (
          id,
          title,
          price_idr,
          sale_type,
          images,
          seller_id
        )
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (options?.role === 'buyer') {
      query = query.eq('buyer_id', userId);
    } else if (options?.role === 'seller') {
      query = query.in('listing_id',
        supabase
          .from('listings')
          .select('id')
          .eq('seller_id', userId)
      );
    }

    if (options?.status) {
      query = query.eq('status', options.status);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      data: data as Order[],
      count: count || 0,
      page,
      limit,
      totalPages: count ? Math.ceil(count / limit) : 0,
      error: null
    };
  } catch (error) {
    console.error('Error fetching user orders:', error);
    return { data: null, count: 0, page: 1, limit: 20, totalPages: 0, error };
  }
}

export async function updateOrderStatus(orderId: string, status: string) {
  try {
    const { data, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', orderId)
      .select()
      .single();

    if (error) throw error;
    return { data: data as Order, error: null };
  } catch (error) {
    console.error('Error updating order status:', error);
    return { data: null, error };
  }
}

export async function cancelOrder(orderId: string, reason?: string) {
  try {
    const { data: order, error: orderError } = await getOrder(orderId);

    if (orderError || !order) {
      throw new Error('Order not found');
    }

    if (order.status !== 'pending') {
      throw new Error('Only pending orders can be cancelled');
    }

    const { data, error } = await supabase
      .from('orders')
      .update({
        status: 'cancelled',
        notes: reason || order.notes
      })
      .eq('id', orderId)
      .select()
      .single();

    if (error) throw error;

    const { data: listing } = await getListing(order.listing_id);
    if (listing) {
      await supabase
        .from('listings')
        .update({
          stock: listing.stock + order.quantity
        })
        .eq('id', order.listing_id);
    }

    return { data: data as Order, error: null };
  } catch (error) {
    console.error('Error cancelling order:', error);
    return { data: null, error };
  }
}

export async function getPaymentsForOrder(orderId: string) {
  try {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data: data as Payment[], error: null };
  } catch (error) {
    console.error('Error fetching payments:', error);
    return { data: null, error };
  }
}

export async function createEscrow(orderId: string, amount: number) {
  try {
    const { data, error } = await supabase
      .from('escrows')
      .insert([{
        order_id: orderId,
        amount,
        currency: 'IDR',
        status: 'held'
      }])
      .select()
      .single();

    if (error) throw error;

    await supabase
      .from('orders')
      .update({ escrow_id: data.id })
      .eq('id', orderId);

    return { data: data as Escrow, error: null };
  } catch (error) {
    console.error('Error creating escrow:', error);
    return { data: null, error };
  }
}

export async function releaseEscrow(escrowId: string, notes?: string) {
  try {
    const { data, error } = await supabase
      .from('escrows')
      .update({
        status: 'released',
        release_timestamp: new Date().toISOString(),
        notes
      })
      .eq('id', escrowId)
      .select()
      .single();

    if (error) throw error;

    const { data: escrow } = await supabase
      .from('escrows')
      .select('order_id')
      .eq('id', escrowId)
      .single();

    if (escrow) {
      await updateOrderStatus(escrow.order_id, 'completed');

      await createNotification({
        type: 'escrow_released',
        title: 'Dana Telah Dicairkan',
        message: `Escrow sebesar Rp ${data.amount.toLocaleString('id-ID')} telah dicairkan ke penjual`,
        reference_id: escrow.order_id,
        reference_type: 'order'
      });
    }

    return { data: data as Escrow, error: null };
  } catch (error) {
    console.error('Error releasing escrow:', error);
    return { data: null, error };
  }
}

export async function refundEscrow(escrowId: string, reason?: string) {
  try {
    const { data, error } = await supabase
      .from('escrows')
      .update({
        status: 'refunded',
        notes: reason
      })
      .eq('id', escrowId)
      .select()
      .single();

    if (error) throw error;

    const { data: escrow } = await supabase
      .from('escrows')
      .select('order_id')
      .eq('id', escrowId)
      .single();

    if (escrow) {
      await updateOrderStatus(escrow.order_id, 'refunded');

      await createNotification({
        type: 'refund_initiated',
        title: 'Pengembalian Dana Diproses',
        message: `Pengembalian dana sebesar Rp ${data.amount.toLocaleString('id-ID')} sedang diproses`,
        reference_id: escrow.order_id,
        reference_type: 'order'
      });
    }

    return { data: data as Escrow, error: null };
  } catch (error) {
    console.error('Error refunding escrow:', error);
    return { data: null, error };
  }
}

async function createNotification(notificationData: {
  type: string;
  title: string;
  message: string;
  reference_id?: string;
  reference_type?: string;
  user_id?: string;
}) {
  try {
    await supabase
      .from('notifications')
      .insert([{
        ...notificationData,
        is_read: false
      }]);
  } catch (error) {
    console.error('Error creating notification:', error);
  }
}

export function formatCurrency(amount: number, currency: string = 'IDR'): string {
  if (currency === 'IDR') {
    return `Rp ${amount.toLocaleString('id-ID')}`;
  }
  return `${currency} ${amount.toLocaleString()}`;
}

export function calculateOrderTotal(price: number, quantity: number, fees: number = 0): number {
  return (price * quantity) + fees;
}

export async function getBankAccounts() {
  try {
    const { data, error } = await supabase
      .from('bank_accounts')
      .select('*')
      .eq('is_active', true)
      .order('bank_name');

    if (error) throw error;
    return { data: data as BankAccount[], error: null };
  } catch (error) {
    console.error('Error fetching bank accounts:', error);
    return { data: null, error };
  }
}

export async function createPaymentRecord(orderId: string, bankAccountId?: string) {
  try {
    const { data: order } = await getOrder(orderId);
    if (!order) throw new Error('Order not found');

    const deadline = new Date();
    deadline.setHours(deadline.getHours() + 24);

    const instructions = `Silakan transfer ke rekening yang tertera dengan jumlah TEPAT ${formatCurrency(order.total_amount)}. Upload bukti transfer setelah pembayaran.`;

    await supabase
      .from('orders')
      .update({
        payment_deadline: deadline.toISOString(),
        payment_instructions: instructions,
        bank_account_id: bankAccountId
      })
      .eq('id', orderId);

    const { data, error } = await supabase
      .from('payments')
      .insert([{
        order_id: orderId,
        provider: 'manual_transfer',
        amount: order.total_amount,
        currency: order.currency,
        status: 'initiated'
      }])
      .select()
      .single();

    if (error) throw error;
    return { data: data as Payment, error: null };
  } catch (error) {
    console.error('Error creating payment record:', error);
    return { data: null, error };
  }
}

export async function uploadPaymentProof(proofData: UploadPaymentProofData) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('payment_proofs')
      .insert([{
        ...proofData,
        uploaded_by: user.id
      }])
      .select()
      .single();

    if (error) throw error;

    await supabase
      .from('payments')
      .update({
        status: 'pending_verification',
        payment_proof_url: proofData.image_url
      })
      .eq('id', proofData.payment_id);

    await supabase
      .from('orders')
      .update({ status: 'pending' })
      .eq('id', proofData.order_id);

    await createNotification({
      type: 'payment_proof_uploaded',
      title: 'Bukti Pembayaran Diunggah',
      message: 'Bukti pembayaran Anda sedang diverifikasi oleh admin',
      reference_id: proofData.order_id,
      reference_type: 'order',
      user_id: user.id
    });

    const { data: order } = await getOrder(proofData.order_id);
    if (order?.listing) {
      const { data: listing } = await getListing(order.listing_id);
      if (listing) {
        await createNotification({
          type: 'payment_proof_received',
          title: 'Bukti Pembayaran Diterima',
          message: `Pembeli telah mengupload bukti pembayaran untuk pesanan ${listing.title}`,
          reference_id: proofData.order_id,
          reference_type: 'order',
          user_id: listing.seller_id
        });
      }
    }

    return { data: data as PaymentProof, error: null };
  } catch (error: any) {
    console.error('Error uploading payment proof:', error);
    return { data: null, error };
  }
}

export async function verifyPaymentProof(proofId: string, approved: boolean, notes?: string) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data: proof, error: proofError } = await supabase
      .from('payment_proofs')
      .select('*, payment_id, order_id')
      .eq('id', proofId)
      .single();

    if (proofError || !proof) throw new Error('Payment proof not found');

    const { data, error } = await supabase
      .from('payment_proofs')
      .update({
        verified_by: user.id,
        verified_at: new Date().toISOString(),
        verification_notes: notes
      })
      .eq('id', proofId)
      .select()
      .single();

    if (error) throw error;

    if (approved) {
      await supabase
        .from('payments')
        .update({
          status: 'succeeded',
          verified_by: user.id,
          verified_at: new Date().toISOString(),
          processed_at: new Date().toISOString()
        })
        .eq('id', proof.payment_id);

      await supabase
        .from('orders')
        .update({ status: 'paid' })
        .eq('id', proof.order_id);

      const { data: order } = await getOrder(proof.order_id);
      if (order) {
        const { data: escrow } = await createEscrow(proof.order_id, order.total_amount);

        await createNotification({
          type: 'payment_verified',
          title: 'Pembayaran Terverifikasi',
          message: `Pembayaran Anda sebesar ${formatCurrency(order.total_amount)} telah diverifikasi. Pesanan sedang diproses.`,
          reference_id: proof.order_id,
          reference_type: 'order',
          user_id: order.buyer_id
        });
      }
    } else {
      await supabase
        .from('payments')
        .update({
          status: 'failed',
          verified_by: user.id,
          verified_at: new Date().toISOString()
        })
        .eq('id', proof.payment_id);

      await createNotification({
        type: 'payment_rejected',
        title: 'Pembayaran Ditolak',
        message: notes || 'Bukti pembayaran tidak valid. Silakan upload ulang dengan bukti yang benar.',
        reference_id: proof.order_id,
        reference_type: 'order'
      });
    }

    return { data: data as PaymentProof, error: null };
  } catch (error) {
    console.error('Error verifying payment proof:', error);
    return { data: null, error };
  }
}

export async function getPaymentProofsForOrder(orderId: string) {
  try {
    const { data, error } = await supabase
      .from('payment_proofs')
      .select(`
        *,
        bank_account:bank_account_id (*)
      `)
      .eq('order_id', orderId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data: data as PaymentProof[], error: null };
  } catch (error) {
    console.error('Error fetching payment proofs:', error);
    return { data: null, error };
  }
}

export async function getPendingPaymentProofs(options?: { page?: number; limit?: number }) {
  try {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const offset = (page - 1) * limit;

    const { data, error, count } = await supabase
      .from('payment_proofs')
      .select(`
        *,
        bank_account:bank_account_id (*)
      `, { count: 'exact' })
      .is('verified_by', null)
      .order('created_at', { ascending: true })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return {
      data: data as PaymentProof[],
      count: count || 0,
      page,
      limit,
      totalPages: count ? Math.ceil(count / limit) : 0,
      error: null
    };
  } catch (error) {
    console.error('Error fetching pending payment proofs:', error);
    return { data: null, count: 0, page: 1, limit: 20, totalPages: 0, error };
  }
}
