
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import type {
  RowDataPacket,
  ResultSetHeader,
  PoolConnection,
} from 'mysql2/promise';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// =====================================================
// TYPES
// =====================================================

type DbId = number | string;

interface MenuInput {
  id: DbId;
  name: string;
  category: string;
  price: number;
  available: boolean | number;
}

interface IngredientInput {
  id: DbId;
  name: string;
  unit: string;
  stock: number;
  minimum: number;
  cost: number;
}

interface SaleInput {
  id: DbId;
  date: string;
  customer: string;
  items: string;
  total: number;
  payment: string;
}

interface ExpenseInput {
  id: DbId;
  date: string;
  category: string;
  note: string;
  amount: number;
}

interface SupplierInput {
  id: DbId;
  name: string;
  contact?: string | null;
  item?: string;
}

interface PurchaseInput {
  id: DbId;
  date: string;
  supplier: string;
  ingredient: string;
  qty: number;
  total: number;
}

interface SyncPayload {
  menu: MenuInput[];
  ingredients: IngredientInput[];
  sales: SaleInput[];
  expenses: ExpenseInput[];
  suppliers: SupplierInput[];
  purchases: PurchaseInput[];
}

// =====================================================
// DATABASE ROW TYPES
// =====================================================

interface MenuRow extends RowDataPacket {
  id: number;
  name: string;
  category: string;
  price: number;
  available: number;
}

interface IngredientRow extends RowDataPacket {
  id: number;
  name: string;
  unit: string;
  stock: number;
  minimum: number;
  cost: number;
}

interface SalesRow extends RowDataPacket {
  id: number;
  date: string;
  customer: string;
  items: string;
  total: number;
  payment: string;
}

interface ExpenseRow extends RowDataPacket {
  id: number;
  date: string;
  category: string;
  note: string;
  amount: number;
}

interface SupplierRow extends RowDataPacket {
  id: number;
  name: string;
  contact: string;
  item: string;
}

interface PurchaseRow extends RowDataPacket {
  id: number;
  date: string;
  supplier: string;
  ingredient: string;
  qty: number;
  total: number;
}

interface RecipeRow extends RowDataPacket {
  id_produk: number;
  id_bahan: number;
  jumlah_pakai: number;
}

interface CustomerRow extends RowDataPacket {
  nama: string;
  no_hp: string | null;
  alamat: string | null;
}

interface ProductLookupRow extends RowDataPacket {
  id_produk: number;
  harga: number;
}

// =====================================================
// HELPER
// =====================================================

const asDate = (value: string): string => {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value
    : new Date().toISOString().slice(0, 10);
};

// =====================================================
// GET DATA
// =====================================================

export async function GET() {
  try {
    const [menu] = await db.query<MenuRow[]>(`
      SELECT
        p.id_produk AS id,
        p.nama_produk AS name,
        k.nama_kategori AS category,
        p.harga AS price,
        p.tersedia AS available
      FROM produk p
      JOIN kategori k ON k.id_kategori = p.id_kategori
      ORDER BY p.id_produk
    `);

    const [ingredients] = await db.query<IngredientRow[]>(`
      SELECT
        id_bahan AS id,
        nama_bahan AS name,
        satuan AS unit,
        stok AS stock,
        stok_minimum AS minimum,
        harga_beli AS cost
      FROM bahan_baku
      ORDER BY id_bahan
    `);

    const [sales] = await db.query<SalesRow[]>(`
      SELECT
        ps.id_pesanan AS id,
        DATE_FORMAT(ps.tanggal, '%Y-%m-%d') AS date,
        pl.nama AS customer,
        COALESCE(
          ps.ringkasan,
          GROUP_CONCAT(
            CONCAT(d.jumlah, 'x ', pr.nama_produk)
            ORDER BY d.id_detail SEPARATOR ', '
          ),
          'Pesanan'
        ) AS items,
        COALESCE(
          NULLIF(ps.total_tagihan, 0),
          SUM(d.jumlah * d.harga_satuan),
          0
        ) AS total,
        CASE
          WHEN pay.id_bayar IS NULL THEN 'Belum dibayar'
          ELSE 'Lunas'
        END AS payment
      FROM pesanan ps
      JOIN pelanggan pl
        ON pl.id_pelanggan = ps.id_pelanggan
      LEFT JOIN detail_pesanan d
        ON d.id_pesanan = ps.id_pesanan
      LEFT JOIN produk pr
        ON pr.id_produk = d.id_produk
      LEFT JOIN pembayaran pay
        ON pay.id_pesanan = ps.id_pesanan
      GROUP BY
        ps.id_pesanan,
        ps.tanggal,
        pl.nama,
        ps.ringkasan,
        ps.total_tagihan,
        pay.id_bayar
      ORDER BY ps.tanggal DESC, ps.id_pesanan DESC
    `);

    const [expenses] = await db.query<ExpenseRow[]>(`
      SELECT
        id_pengeluaran AS id,
        DATE_FORMAT(tanggal, '%Y-%m-%d') AS date,
        kategori AS category,
        keterangan AS note,
        jumlah AS amount
      FROM pengeluaran
      ORDER BY tanggal DESC, id_pengeluaran DESC
    `);

    const [suppliers] = await db.query<SupplierRow[]>(`
      SELECT
        p.id_pemasok AS id,
        p.nama_pemasok AS name,
        COALESCE(p.no_hp, '') AS contact,
        COALESCE(
          GROUP_CONCAT(DISTINCT b.nama_bahan SEPARATOR ', '),
          ''
        ) AS item
      FROM pemasok p
      LEFT JOIN bahan_baku b
        ON b.id_pemasok = p.id_pemasok
      GROUP BY
        p.id_pemasok,
        p.nama_pemasok,
        p.no_hp
      ORDER BY p.id_pemasok
    `);

    const [purchases] = await db.query<PurchaseRow[]>(`
      SELECT
        pb.id_pembelian AS id,
        DATE_FORMAT(pb.tanggal, '%Y-%m-%d') AS date,
        pm.nama_pemasok AS supplier,
        bb.nama_bahan AS ingredient,
        pb.jumlah AS qty,
        pb.total
      FROM pembelian pb
      JOIN pemasok pm
        ON pm.id_pemasok = pb.id_pemasok
      JOIN bahan_baku bb
        ON bb.id_bahan = pb.id_bahan
      ORDER BY pb.tanggal DESC, pb.id_pembelian DESC
    `);

    return NextResponse.json({
      menu,
      ingredients,
      sales,
      expenses,
      suppliers,
      purchases,
    });

  } catch (error) {
    console.error('MySQL GET error:', error);

    return NextResponse.json(
      {
        error:
          'Gagal membaca database Rasa Lokal. Periksa schema.sql dan koneksi MySQL.',
      },
      { status: 500 }
    );
  }
}

// =====================================================
// PUT DATA
// =====================================================

export async function PUT(request: Request) {
  let connection: PoolConnection | undefined;

  try {
    const data = (await request.json()) as SyncPayload;

    // =================================================
    // VALIDATION
    // =================================================

    const requiredArrays: (keyof SyncPayload)[] = [
      'menu',
      'ingredients',
      'sales',
      'expenses',
      'suppliers',
      'purchases',
    ];

    for (const key of requiredArrays) {
      if (!Array.isArray(data[key])) {
        return NextResponse.json(
          { error: `Data ${key} tidak valid.` },
          { status: 400 }
        );
      }
    }

    // =================================================
    // DATABASE CONNECTION
    // =================================================

    connection = await db.getConnection();

    // Simpan sebagai konstanta agar TypeScript mengetahui
    // bahwa koneksi sudah tersedia di seluruh fungsi PUT.
    const conn: PoolConnection = connection;

    await conn.beginTransaction();

    // =================================================
    // SAVE EXISTING RECIPES AND CUSTOMERS
    // =================================================

    const [savedRecipes] = await conn.query<RecipeRow[]>(`
      SELECT
        id_produk,
        id_bahan,
        jumlah_pakai
      FROM resep
    `);

    const [savedCustomers] = await conn.query<CustomerRow[]>(`
      SELECT
        nama,
        no_hp,
        alamat
      FROM pelanggan
    `);

    const customerDetails = new Map<
      string,
      {
        no_hp: string | null;
        alamat: string | null;
      }
    >(
      savedCustomers.map((x) => [
        String(x.nama),
        {
          no_hp: x.no_hp,
          alamat: x.alamat,
        },
      ])
    );

    // =================================================
    // DELETE OLD DATA
    // =================================================

    await conn.query('DELETE FROM pembayaran');
    await conn.query('DELETE FROM detail_pesanan');
    await conn.query('DELETE FROM pesanan');
    await conn.query('DELETE FROM pembelian');
    await conn.query('DELETE FROM pengeluaran');
    await conn.query('DELETE FROM resep');
    await conn.query('DELETE FROM produk');
    await conn.query('DELETE FROM bahan_baku');
    await conn.query('DELETE FROM pelanggan');
    await conn.query('DELETE FROM pemasok');
    await conn.query('DELETE FROM kategori');

    // =================================================
    // MENU DAN KATEGORI
    // =================================================

    const catIds = new Map<string, number>();

    for (const x of data.menu) {
      const cat = String(x.category || 'Lainnya');

      if (!catIds.has(cat)) {
        const [result] = await conn.execute<ResultSetHeader>(
          `INSERT INTO kategori (nama_kategori)
           VALUES (?)`,
          [cat]
        );

        catIds.set(cat, Number(result.insertId));
      }

      // Pastikan ID kategori tersedia
      const categoryId = catIds.get(cat);

      if (categoryId === undefined) {
        throw new Error(
          `ID kategori tidak ditemukan: ${cat}`
        );
      }

      await conn.execute(
        `INSERT INTO produk
          (
            id_produk,
            id_kategori,
            nama_produk,
            harga,
            tersedia
          )
         VALUES (?, ?, ?, ?, ?)`,
        [
          x.id,
          categoryId,
          x.name,
          Number(x.price),
          x.available ? 1 : 0,
        ]
      );
    }

    // =================================================
    // SUPPLIER
    // =================================================

    const supplierIds = new Map<string, number>();

    for (const s of data.suppliers) {
      await conn.execute(
        `INSERT INTO pemasok
          (
            id_pemasok,
            nama_pemasok,
            no_hp
          )
         VALUES (?, ?, ?)`,
        [
          s.id,
          s.name,
          s.contact || null,
        ]
      );

      supplierIds.set(
        String(s.name),
        Number(s.id)
      );
    }

    // =================================================
    // DEFAULT SUPPLIER
    // =================================================

    const defaultSupplier = async (): Promise<number> => {
      const existingId = supplierIds.get('Pemasok umum');

      if (existingId !== undefined) {
        return existingId;
      }

      const [result] = await conn.execute<ResultSetHeader>(
        `INSERT INTO pemasok
          (nama_pemasok, no_hp)
         VALUES (?, NULL)`,
        ['Pemasok umum']
      );

      const newId = Number(result.insertId);

      supplierIds.set('Pemasok umum', newId);

      return newId;
    };

    // =================================================
    // INGREDIENTS / BAHAN BAKU
    // =================================================

    const ingredientIds = new Map<string, number>();

    for (const x of data.ingredients) {
      const matchedSupplier = data.suppliers.find((s) =>
        String(s.item || '')
          .split(',')
          .map((v) => v.trim())
          .includes(String(x.name))
      );

      let sid: number;

      if (matchedSupplier) {
        const matchedId = supplierIds.get(
          String(matchedSupplier.name)
        );

        sid = matchedId !== undefined
          ? matchedId
          : await defaultSupplier();
      } else {
        sid = await defaultSupplier();
      }

      await conn.execute(
        `INSERT INTO bahan_baku
          (
            id_bahan,
            id_pemasok,
            nama_bahan,
            satuan,
            stok,
            harga_beli,
            stok_minimum
          )
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          x.id,
          sid,
          x.name,
          x.unit,
          Number(x.stock),
          Number(x.cost),
          Number(x.minimum || 0),
        ]
      );

      ingredientIds.set(
        String(x.name),
        Number(x.id)
      );
    }

    // =================================================
    // RESTORE RECIPES
    // =================================================

    const productIdSet = new Set(
      data.menu.map((x) => Number(x.id))
    );

    const ingredientIdSet = new Set(
      data.ingredients.map((x) => Number(x.id))
    );

    for (const recipe of savedRecipes) {
      if (
        productIdSet.has(Number(recipe.id_produk)) &&
        ingredientIdSet.has(Number(recipe.id_bahan))
      ) {
        await conn.execute(
          `INSERT INTO resep
            (
              id_produk,
              id_bahan,
              jumlah_pakai
            )
           VALUES (?, ?, ?)`,
          [
            recipe.id_produk,
            recipe.id_bahan,
            recipe.jumlah_pakai,
          ]
        );
      }
    }

    // =================================================
    // SALES / PENJUALAN
    // =================================================

    const customerIds = new Map<string, number>();

    for (const s of data.sales) {
      const customer = String(
        s.customer || 'Pelanggan umum'
      );

      if (!customerIds.has(customer)) {
        const details = customerDetails.get(customer);

        const [result] = await conn.execute<ResultSetHeader>(
          `INSERT INTO pelanggan
            (nama, no_hp, alamat)
           VALUES (?, ?, ?)`,
          [
            customer,
            details?.no_hp || null,
            details?.alamat || null,
          ]
        );

        customerIds.set(
          customer,
          Number(result.insertId)
        );
      }

      // Pastikan ID pelanggan tersedia
      const customerId = customerIds.get(customer);

      if (customerId === undefined) {
        throw new Error(
          `ID pelanggan tidak ditemukan: ${customer}`
        );
      }

      const total = Number(s.total) || 0;
      const paid = s.payment === 'Lunas';

      await conn.execute(
        `INSERT INTO pesanan
          (
            id_pesanan,
            id_pelanggan,
            tanggal,
            status,
            metode_antar,
            ringkasan,
            total_tagihan
          )
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          s.id,
          customerId,
          asDate(s.date),
          paid ? 'selesai' : 'diproses',
          'ambil',
          String(s.items || ''),
          total,
        ]
      );

      // =================================================
      // ORDER DETAILS
      // =================================================

      const summary = String(s.items || '');

      const matches = [
        ...summary.matchAll(
          /(\d+)\s*x\s*(.+?)(?=,\s*\d+\s*x\s*|$)/gi
        ),
      ];

      for (const m of matches) {
        const productName = m[2]?.trim();

        if (!productName) {
          continue;
        }

        const [rows] = await conn.execute<ProductLookupRow[]>(
          `SELECT
            id_produk,
            harga
           FROM produk
           WHERE nama_produk = ?
           LIMIT 1`,
          [productName]
        );

        if (rows.length > 0) {
          await conn.execute(
            `INSERT INTO detail_pesanan
              (
                id_pesanan,
                id_produk,
                jumlah,
                harga_satuan
              )
             VALUES (?, ?, ?, ?)`,
            [
              s.id,
              rows[0].id_produk,
              Number(m[1]),
              Number(rows[0].harga),
            ]
          );
        }
      }

      // =================================================
      // PAYMENT
      // =================================================

      if (paid) {
        await conn.execute(
          `INSERT INTO pembayaran
            (
              id_pesanan,
              total,
              metode,
              tgl_bayar
            )
           VALUES (?, ?, ?, ?)`,
          [
            s.id,
            total,
            'tunai',
            asDate(s.date),
          ]
        );
      }
    }

    // =================================================
    // PURCHASES / PEMBELIAN
    // =================================================

    for (const x of data.purchases) {
      const matchedSupplierId = supplierIds.get(
        String(x.supplier)
      );

      const sid = matchedSupplierId !== undefined
        ? matchedSupplierId
        : await defaultSupplier();

      const iid = ingredientIds.get(
        String(x.ingredient)
      );

      if (iid !== undefined) {
        await conn.execute(
          `INSERT INTO pembelian
            (
              id_pembelian,
              tanggal,
              id_pemasok,
              id_bahan,
              jumlah,
              total
            )
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            x.id,
            asDate(x.date),
            sid,
            iid,
            Number(x.qty),
            Number(x.total),
          ]
        );
      }
    }

    // =================================================
    // EXPENSES / PENGELUARAN
    // =================================================

    for (const x of data.expenses) {
      await conn.execute(
        `INSERT INTO pengeluaran
          (
            id_pengeluaran,
            tanggal,
            kategori,
            keterangan,
            jumlah
          )
         VALUES (?, ?, ?, ?, ?)`,
        [
          x.id,
          asDate(x.date),
          x.category,
          x.note,
          Number(x.amount),
        ]
      );
    }

    // =================================================
    // COMMIT TRANSACTION
    // =================================================

    await conn.commit();

    return NextResponse.json({
      ok: true,
      message: 'Data berhasil disinkronkan.',
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          'Rollback error:',
          rollbackError
        );
      }
    }

    console.error('MySQL PUT error:', error);

    return NextResponse.json(
      {
        error:
          'Gagal menyimpan data ke database. Periksa koneksi dan relasi tabel.',
      },
      { status: 500 }
    );

  } finally {
    connection?.release();
  }
}
