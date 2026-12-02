(()=>{var e={};e.id=291,e.ids=[291],e.modules={846:e=>{"use strict";e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},1204:e=>{"use strict";e.exports=require("string_decoder")},1645:e=>{"use strict";e.exports=require("net")},3033:e=>{"use strict";e.exports=require("next/dist/server/app-render/work-unit-async-storage.external.js")},3053:e=>{"use strict";e.exports=require("node:diagnostics_channel")},3295:e=>{"use strict";e.exports=require("next/dist/server/app-render/after-task-async-storage.external.js")},4075:e=>{"use strict";e.exports=require("zlib")},4631:e=>{"use strict";e.exports=require("tls")},4735:e=>{"use strict";e.exports=require("events")},4870:e=>{"use strict";e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},5069:(e,r,t)=>{"use strict";t.d(r,{db:()=>s});var a=t(6101);let s=globalThis.mysqlPool??a.createPool({host:process.env.DB_HOST||"127.0.0.1",port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||"root",password:process.env.DB_PASSWORD||"",database:process.env.DB_NAME||"rasa_lokal",waitForConnections:!0,connectionLimit:10,decimalNumbers:!0,dateStrings:!0})},5511:e=>{"use strict";e.exports=require("crypto")},6136:e=>{"use strict";e.exports=require("timers")},6487:()=>{},7801:(e,r,t)=>{"use strict";t.r(r),t.d(r,{patchFetch:()=>g,routeModule:()=>l,serverHooks:()=>y,workAsyncStorage:()=>m,workUnitAsyncStorage:()=>x});var a={};t.r(a),t.d(a,{PATCH:()=>c,dynamic:()=>d,runtime:()=>u});var s=t(6559),n=t(8088),i=t(7719),o=t(2190),p=t(5069);let u="nodejs",d="force-dynamic";async function c(e,r){let t;let{id:a}=await r.params,s=Number(a);if(!Number.isSafeInteger(s)||s<=0)return o.NextResponse.json({error:"ID pesanan tidak valid."},{status:400});try{t=await p.db.getConnection(),await t.beginTransaction();let[e]=await t.execute(`SELECT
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
      FOR UPDATE`,[s]);if(0===e.length)return await t.rollback(),o.NextResponse.json({error:"Pesanan tidak ditemukan."},{status:404});if(null!==e[0].id_bayar)return await t.rollback(),o.NextResponse.json({error:"Pesanan sudah Lunas dan tidak dapat diubah kembali."},{status:409});return await t.execute(`INSERT INTO pembayaran
        (id_pesanan, total, metode, tgl_bayar)
       VALUES (?, ?, ?, ?)`,[s,Number(e[0].total),"tunai",new Date().toISOString().slice(0,10)]),await t.execute(`UPDATE pesanan
       SET status = 'selesai'
       WHERE id_pesanan = ?`,[s]),await t.commit(),o.NextResponse.json({ok:!0,id:s,payment:"Lunas"})}catch(e){if(t)try{await t.rollback()}catch(e){console.error("Payment rollback error:",e)}return console.error("Payment PATCH error:",e),o.NextResponse.json({error:"Gagal menyimpan pembayaran ke MySQL."},{status:500})}finally{t?.release()}}let l=new s.AppRouteRouteModule({definition:{kind:n.RouteKind.APP_ROUTE,page:"/api/sales/[id]/payment/route",pathname:"/api/sales/[id]/payment",filename:"route",bundlePath:"app/api/sales/[id]/payment/route"},resolvedPagePath:"C:\\Users\\edgar\\sim-rasa-lokal\\src\\app\\api\\sales\\[id]\\payment\\route.ts",nextConfigOutput:"",userland:a}),{workAsyncStorage:m,workUnitAsyncStorage:x,serverHooks:y}=l;function g(){return(0,i.patchFetch)({workAsyncStorage:m,workUnitAsyncStorage:x})}},7910:e=>{"use strict";e.exports=require("stream")},8303:e=>{function r(e){var r=Error("Cannot find module '"+e+"'");throw r.code="MODULE_NOT_FOUND",r}r.keys=()=>[],r.resolve=r,r.id=8303,e.exports=r},8335:()=>{},8354:e=>{"use strict";e.exports=require("util")},9294:e=>{"use strict";e.exports=require("next/dist/server/app-render/work-async-storage.external.js")},9428:e=>{"use strict";e.exports=require("buffer")},9551:e=>{"use strict";e.exports=require("url")},9771:e=>{"use strict";e.exports=require("process")}};var r=require("../../../../../webpack-runtime.js");r.C(e);var t=e=>r(r.s=e),a=r.X(0,[447,210],()=>t(7801));module.exports=a})();