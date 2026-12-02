(()=>{var a={};a.id=606,a.ids=[606],a.modules={846:a=>{"use strict";a.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},1204:a=>{"use strict";a.exports=require("string_decoder")},1645:a=>{"use strict";a.exports=require("net")},3033:a=>{"use strict";a.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},3053:a=>{"use strict";a.exports=require("node:diagnostics_channel")},3295:a=>{"use strict";a.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},4075:a=>{"use strict";a.exports=require("zlib")},4631:a=>{"use strict";a.exports=require("tls")},4735:a=>{"use strict";a.exports=require("events")},4870:a=>{"use strict";a.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},5069:(a,e,t)=>{"use strict";t.d(e,{db:()=>i});var r=t(6101);let i=globalThis.mysqlPool??r.createPool({host:process.env.DB_HOST||"127.0.0.1",port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||"root",password:process.env.DB_PASSWORD||"",database:process.env.DB_NAME||"rasa_lokal",waitForConnections:!0,connectionLimit:10,decimalNumbers:!0,dateStrings:!0})},5511:a=>{"use strict";a.exports=require("crypto")},6136:a=>{"use strict";a.exports=require("timers")},6470:(a,e,t)=>{"use strict";t.r(e),t.d(e,{patchFetch:()=>k,routeModule:()=>E,serverHooks:()=>S,workAsyncStorage:()=>_,workUnitAsyncStorage:()=>c});var r={};t.r(r),t.d(r,{GET:()=>m,PUT:()=>g,dynamic:()=>d,runtime:()=>u});var i=t(6559),n=t(8088),s=t(7719),o=t(2190),p=t(5069);let u="nodejs",d="force-dynamic",l=a=>/^\d{4}-\d{2}-\d{2}$/.test(a)?a:new Date().toISOString().slice(0,10);async function m(){try{let[a]=await p.db.query(`
      SELECT
        p.id_produk AS id,
        p.nama_produk AS name,
        k.nama_kategori AS category,
        p.harga AS price,
        p.tersedia AS available
      FROM produk p
      JOIN kategori k ON k.id_kategori = p.id_kategori
      ORDER BY p.id_produk
    `),[e]=await p.db.query(`
      SELECT
        id_bahan AS id,
        nama_bahan AS name,
        satuan AS unit,
        stok AS stock,
        stok_minimum AS minimum,
        harga_beli AS cost
      FROM bahan_baku
      ORDER BY id_bahan
    `),[t]=await p.db.query(`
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
    `),[r]=await p.db.query(`
      SELECT
        id_pengeluaran AS id,
        DATE_FORMAT(tanggal, '%Y-%m-%d') AS date,
        kategori AS category,
        keterangan AS note,
        jumlah AS amount
      FROM pengeluaran
      ORDER BY tanggal DESC, id_pengeluaran DESC
    `),[i]=await p.db.query(`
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
    `),[n]=await p.db.query(`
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
    `);return o.NextResponse.json({menu:a,ingredients:e,sales:t,expenses:r,suppliers:i,purchases:n})}catch(a){return console.error("MySQL GET error:",a),o.NextResponse.json({error:"Gagal membaca database Rasa Lokal. Periksa schema.sql dan koneksi MySQL."},{status:500})}}async function g(a){let e;try{let t=await a.json();for(let a of["menu","ingredients","sales","expenses","suppliers","purchases"])if(!Array.isArray(t[a]))return o.NextResponse.json({error:`Data ${a} tidak valid.`},{status:400});let r=e=await p.db.getConnection();await r.beginTransaction();let[i]=await r.query(`
      SELECT
        id_produk,
        id_bahan,
        jumlah_pakai
      FROM resep
    `),[n]=await r.query(`
      SELECT
        nama,
        no_hp,
        alamat
      FROM pelanggan
    `),s=new Map(n.map(a=>[String(a.nama),{no_hp:a.no_hp,alamat:a.alamat}]));await r.query("DELETE FROM pembayaran"),await r.query("DELETE FROM detail_pesanan"),await r.query("DELETE FROM pesanan"),await r.query("DELETE FROM pembelian"),await r.query("DELETE FROM pengeluaran"),await r.query("DELETE FROM resep"),await r.query("DELETE FROM produk"),await r.query("DELETE FROM bahan_baku"),await r.query("DELETE FROM pelanggan"),await r.query("DELETE FROM pemasok"),await r.query("DELETE FROM kategori");let u=new Map;for(let a of t.menu){let e=String(a.category||"Lainnya");if(!u.has(e)){let[a]=await r.execute(`INSERT INTO kategori (nama_kategori)
           VALUES (?)`,[e]);u.set(e,Number(a.insertId))}let t=u.get(e);if(void 0===t)throw Error(`ID kategori tidak ditemukan: ${e}`);await r.execute(`INSERT INTO produk
          (
            id_produk,
            id_kategori,
            nama_produk,
            harga,
            tersedia
          )
         VALUES (?, ?, ?, ?, ?)`,[a.id,t,a.name,Number(a.price),+!!a.available])}let d=new Map;for(let a of t.suppliers)await r.execute(`INSERT INTO pemasok
          (
            id_pemasok,
            nama_pemasok,
            no_hp
          )
         VALUES (?, ?, ?)`,[a.id,a.name,a.contact||null]),d.set(String(a.name),Number(a.id));let m=async()=>{let a=d.get("Pemasok umum");if(void 0!==a)return a;let[e]=await r.execute(`INSERT INTO pemasok
          (nama_pemasok, no_hp)
         VALUES (?, NULL)`,["Pemasok umum"]),t=Number(e.insertId);return d.set("Pemasok umum",t),t},g=new Map;for(let a of t.ingredients){let e;let i=t.suppliers.find(e=>String(e.item||"").split(",").map(a=>a.trim()).includes(String(a.name)));if(i){let a=d.get(String(i.name));e=void 0!==a?a:await m()}else e=await m();await r.execute(`INSERT INTO bahan_baku
          (
            id_bahan,
            id_pemasok,
            nama_bahan,
            satuan,
            stok,
            harga_beli,
            stok_minimum
          )
         VALUES (?, ?, ?, ?, ?, ?, ?)`,[a.id,e,a.name,a.unit,Number(a.stock),Number(a.cost),Number(a.minimum||0)]),g.set(String(a.name),Number(a.id))}let E=new Set(t.menu.map(a=>Number(a.id))),_=new Set(t.ingredients.map(a=>Number(a.id)));for(let a of i)E.has(Number(a.id_produk))&&_.has(Number(a.id_bahan))&&await r.execute(`INSERT INTO resep
            (
              id_produk,
              id_bahan,
              jumlah_pakai
            )
           VALUES (?, ?, ?)`,[a.id_produk,a.id_bahan,a.jumlah_pakai]);let c=new Map;for(let a of t.sales){let e=String(a.customer||"Pelanggan umum");if(!c.has(e)){let a=s.get(e),[t]=await r.execute(`INSERT INTO pelanggan
            (nama, no_hp, alamat)
           VALUES (?, ?, ?)`,[e,a?.no_hp||null,a?.alamat||null]);c.set(e,Number(t.insertId))}let t=c.get(e);if(void 0===t)throw Error(`ID pelanggan tidak ditemukan: ${e}`);let i=Number(a.total)||0,n="Lunas"===a.payment;for(let e of(await r.execute(`INSERT INTO pesanan
          (
            id_pesanan,
            id_pelanggan,
            tanggal,
            status,
            metode_antar,
            ringkasan,
            total_tagihan
          )
         VALUES (?, ?, ?, ?, ?, ?, ?)`,[a.id,t,l(a.date),n?"selesai":"diproses","ambil",String(a.items||""),i]),[...String(a.items||"").matchAll(/(\d+)\s*x\s*(.+?)(?=,\s*\d+\s*x\s*|$)/gi)])){let t=e[2]?.trim();if(!t)continue;let[i]=await r.execute(`SELECT
            id_produk,
            harga
           FROM produk
           WHERE nama_produk = ?
           LIMIT 1`,[t]);i.length>0&&await r.execute(`INSERT INTO detail_pesanan
              (
                id_pesanan,
                id_produk,
                jumlah,
                harga_satuan
              )
             VALUES (?, ?, ?, ?)`,[a.id,i[0].id_produk,Number(e[1]),Number(i[0].harga)])}n&&await r.execute(`INSERT INTO pembayaran
            (
              id_pesanan,
              total,
              metode,
              tgl_bayar
            )
           VALUES (?, ?, ?, ?)`,[a.id,i,"tunai",l(a.date)])}for(let a of t.purchases){let e=d.get(String(a.supplier)),t=void 0!==e?e:await m(),i=g.get(String(a.ingredient));void 0!==i&&await r.execute(`INSERT INTO pembelian
            (
              id_pembelian,
              tanggal,
              id_pemasok,
              id_bahan,
              jumlah,
              total
            )
           VALUES (?, ?, ?, ?, ?, ?)`,[a.id,l(a.date),t,i,Number(a.qty),Number(a.total)])}for(let a of t.expenses)await r.execute(`INSERT INTO pengeluaran
          (
            id_pengeluaran,
            tanggal,
            kategori,
            keterangan,
            jumlah
          )
         VALUES (?, ?, ?, ?, ?)`,[a.id,l(a.date),a.category,a.note,Number(a.amount)]);return await r.commit(),o.NextResponse.json({ok:!0,message:"Data berhasil disinkronkan."})}catch(a){if(e)try{await e.rollback()}catch(a){console.error("Rollback error:",a)}return console.error("MySQL PUT error:",a),o.NextResponse.json({error:"Gagal menyimpan data ke database. Periksa koneksi dan relasi tabel."},{status:500})}finally{e?.release()}}let E=new i.AppRouteRouteModule({definition:{kind:n.RouteKind.APP_ROUTE,page:"/api/data/route",pathname:"/api/data",filename:"route",bundlePath:"app/api/data/route"},resolvedPagePath:"C:\\Users\\edgar\\sim-rasa-lokal\\src\\app\\api\\data\\route.ts",nextConfigOutput:"",userland:r}),{workAsyncStorage:_,workUnitAsyncStorage:c,serverHooks:S}=E;function k(){return(0,s.patchFetch)({workAsyncStorage:_,workUnitAsyncStorage:c})}},6487:()=>{},7910:a=>{"use strict";a.exports=require("stream")},8303:a=>{function e(a){var e=Error("Cannot find module '"+a+"'");throw e.code="MODULE_NOT_FOUND",e}e.keys=()=>[],e.resolve=e,e.id=8303,a.exports=e},8335:()=>{},8354:a=>{"use strict";a.exports=require("util")},9294:a=>{"use strict";a.exports=require("next/dist/server/app-render/work-async-storage.external.js")},9428:a=>{"use strict";a.exports=require("buffer")},9551:a=>{"use strict";a.exports=require("url")},9771:a=>{"use strict";a.exports=require("process")}};var e=require("../../../webpack-runtime.js");e.C(a);var t=a=>e(e.s=a),r=e.X(0,[447,210],()=>t(6470));module.exports=r})();