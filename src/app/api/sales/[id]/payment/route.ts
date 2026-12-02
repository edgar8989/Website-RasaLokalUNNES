
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import type {
  RowDataPacket,
  PoolConnection,
} from 'mysql2/promise';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// =====================================================
// TYPES
// =====================================================

interface PaymentRow extends RowDataPacket {
  id_pesanan: number;
  tanggal: string;
  total_tagihan: number;
  total: number;
  id_bayar: number | null;
}

// =====================================================
// PATCH PAYMENT
// =====================================================

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: raw } = await context.params;

  const id = Number(raw);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: 'ID pesanan tidak valid.' },
      { status: 400 }
    );
  }

  let c: PoolConnection | undefined;

  try {
    c = await db.getConnection();

    await c.beginTransaction();

    // Ambil data pesanan dan kunci baris selama transaksi
    const [rows] = await c.execute<PaymentRow[]>(
      `SELECT
        ps.id_pesanan,
        ps.tanggal,
        ps.total_tagihan,
        COALESCE(
          NULLIF(ps.total_tagihan, 0),
          SUM(d.jumlah * d.harga_satuan),
          0
        ) AS total,
        pay.id_bayar
      FROM pesanan ps
      LEFT JOIN detail_pesanan d
        ON d.id_pesanan = ps.id_pesanan
      LEFT JOIN pembayaran pay
        ON pay.id_pesanan = ps.id_pesanan
      WHERE ps.id_pesanan = ?
      GROUP BY
        ps.id_pesanan,
        ps.tanggal,
        ps.total_tagihan,
        pay.id_bayar
      FOR UPDATE`,
      [id]
    );

    // Pesanan tidak ditemukan
    if (rows.length === 0) {
      await c.rollback();

      return NextResponse.json(
        { error: 'Pesanan tidak ditemukan.' },
        { status: 404 }
      );
    }

    // Pesanan sudah lunas
    if (rows[0].id_bayar !== null) {
      await c.rollback();

      return NextResponse.json(
        {
          error: 'Pesanan sudah Lunas dan tidak dapat diubah kembali.',
        },
        { status: 409 }
      );
    }

    // Simpan pembayaran
    await c.execute(
      `INSERT INTO pembayaran
        (id_pesanan, total, metode, tgl_bayar)
       VALUES (?, ?, ?, ?)`,
      [
        id,
        Number(rows[0].total),
        'tunai',
        new Date().toISOString().slice(0, 10),
      ]
    );

    // Update status pesanan
    await c.execute(
      `UPDATE pesanan
       SET status = 'selesai'
       WHERE id_pesanan = ?`,
      [id]
    );

    // Commit transaksi
    await c.commit();

    return NextResponse.json({
      ok: true,
      id,
      payment: 'Lunas',
    });

  } catch (error) {
    if (c) {
      try {
        await c.rollback();
      } catch (rollbackError) {
        console.error('Payment rollback error:', rollbackError);
      }
    }

    console.error('Payment PATCH error:', error);

    return NextResponse.json(
      {
        error: 'Gagal menyimpan pembayaran ke MySQL.',
      },
      { status: 500 }
    );

  } finally {
    c?.release();
  }
}
