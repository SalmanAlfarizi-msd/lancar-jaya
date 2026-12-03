import { test } from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../apps/api/db";
import { Service } from "../apps/api/service";
import { businessDefaults } from "../apps/api/commerce";
import { authenticate } from "../apps/api/auth";
test("billing guards, receipt ownership, payment verification and ordered fulfillment", async () => {
  const db = await createDatabase();
  try {
    const s = new Service(db);
    const a = { owner: "admin", role: "admin" },
      c = { owner: "customer", role: "guest" },
      other = { owner: "stranger", role: "guest" };
    const call = (who: any, path: string, body: any = {}, method = "POST") =>
      s.handle(method, path, body, new URLSearchParams(), who);
    const o = await s.put(
      "customOrder",
      { status: "approved", revisions: [{ decision: { status: "approved", amount: 1000000 } }] },
      c.owner,
    );
    const root = `commerce/orders/customOrder/${o.id}`,
      ar = "admin/" + root;
    await assert.rejects(call(other, root, {}, "GET"), /tidak ditemukan/);
    await assert.rejects(call(c, ar, {}, "GET"), /pengelola/);
    await assert.rejects(
      call(a, ar + "/billing", {
        version: 0,
        shipping: 0,
        installation: 0,
        depositPercent: 30,
        note: "",
      }),
      /rekening/,
    );
    await call(a, "admin/commerce/settings", {
      ...businessDefaults,
      depositPercent: 30,
      bank: "BANK UJI",
      accountNumber: "000TEST",
      accountName: "Akun Pengujian",
    });
    let state = await call(a, ar + "/billing", {
      version: 0,
      shipping: 100000,
      installation: 0,
      depositPercent: 30,
      note: "Pengiriman disepakati",
    });
    assert.equal(state.billing.total, 1100000);
    assert.equal(state.billing.deposit, 330000);
    await assert.rejects(
      call(a, ar + "/progress", {
        version: state.version,
        stage: "producing",
        note: "Mulai kerja",
      }),
      /DP/,
    );
    const file = await call(c, "custom-orders/attachments", {
      name: "transfer.pdf",
      mime: "application/pdf",
      base64: Buffer.from("%PDF-test").toString("base64"),
    });
    await assert.rejects(
      call(other, "custom-orders", {
        customer: "Orang lain",
        specification: {},
      }),
    );
    state = await call(c, root + "/payment", {
      version: state.version,
      amount: 330000,
      attachmentIds: [file.id],
      note: "DP",
    });
    await assert.rejects(
      call(c, root + "/verify", {
        version: state.version,
        id: state.payments[0].id,
        status: "verified",
        note: "Palsu",
      }),
      /tidak tersedia/,
    );
    state = await call(a, ar + "/verify", {
      version: state.version,
      id: state.payments[0].id,
      status: "verified",
      note: "Dana sudah masuk",
    });
    state = await call(a, ar + "/progress", {
      version: state.version,
      stage: "producing",
      note: "Mulai produksi",
    });
    await assert.rejects(
      call(a, ar + "/progress", {
        version: state.version,
        stage: "completed",
        note: "Lewati tahap",
      }),
      /urutan/,
    );
    state = await call(a, ar + "/progress", {
      version: state.version,
      stage: "ready",
      note: "Produksi selesai",
    });
    await assert.rejects(
      call(a, ar + "/progress", {
        version: state.version,
        stage: "shipped",
        note: "Kirim barang",
      }),
      /Pelunasan/,
    );
    state = await call(c, root + "/delivery", {
      version: state.version,
      method: "pickup",
      name: "Pelanggan",
      phone: "08123456789",
      address: "Ambil di bengkel besok",
    });
    state = await call(c, root + "/payment", {
      version: state.version,
      amount: 770000,
      attachmentIds: [file.id],
      note: "Pelunasan",
    });
    state = await call(a, ar + "/verify", {
      version: state.version,
      id: state.payments[1].id,
      status: "verified",
      note: "Lunas sesuai rekening",
    });
    state = await call(a, ar + "/progress", {
      version: state.version,
      stage: "shipped",
      note: "Diserahkan ke pelanggan",
      tracking: "Ambil langsung",
    });
    state = await call(a, ar + "/progress", {
      version: state.version,
      stage: "completed",
      note: "Diterima dengan baik",
    });
    assert.equal(state.stage, "completed");
    await assert.rejects(
      call(c, root + "/delivery", {
        version: state.version,
        method: "delivery",
        name: "Orang lain",
        phone: "0812345678",
        address: "Alamat lainnya",
      }),
      /dikunci/,
    );
    const output = await call(c, root, {}, "GET");
    assert.ok(!JSON.stringify(output).includes("internalNote"));
  } finally {
    await db.close();
  }
});
test("saved addresses and one-use recovery invalidate previous sessions", async () => {
  const db = await createDatabase();
  try {
    const s = new Service(db),
      guest = await s.session();
    const body = {
      email: "recovery@example.com",
      password: "password-test123",
      name: "Pemilik",
    };
    const token = await authenticate(
      s,
      "register",
      body,
      guest.identity,
      guest.token,
    );
    const user = (await s.session(token)).identity;
    const call = (path: string, b: any, who = user) =>
      s.handle("POST", path, b, new URLSearchParams(), who);
    await call("commerce/profile", {
      name: "Nama Baru",
      addresses: [
        {
          label: "Rumah",
          name: "Nama Baru",
          phone: "0812345678",
          address: "Dusun Contoh",
          city: "Kecamatan Contoh",
          postcode: "61181",
        },
      ],
    });
    const profile = await s.handle(
      "GET",
      "commerce/profile",
      {},
      new URLSearchParams(),
      user,
    );
    assert.equal(profile.addresses.length, 1);
    const { code } = await call("commerce/security", {
      password: body.password,
    });
    await assert.rejects(
      call(
        "commerce/recover",
        {
          email: body.email,
          code: "a".repeat(48),
          password: "new-password123",
        },
        guest.identity,
      ),
    );
    await call(
      "commerce/recover",
      { email: body.email, code, password: "new-password123" },
      guest.identity,
    );
    assert.equal((await s.session(token)).fresh, true);
    await assert.rejects(
      call(
        "commerce/recover",
        { email: body.email, code, password: "new-password123" },
        guest.identity,
      ),
    );
  } finally {
    await db.close();
  }
});

test("ready stock and confirmed prices cannot be bypassed by stale quotes or duplicate checkout", async()=> {
 const db=await createDatabase();try{
 const s=new Service(db), customer={owner:"stock-user",role:"guest"};const call=(method:string,path:string,b:any={},key?:string)=>s.handle(method,path,b,new URLSearchParams(),customer,key);
 const {defaultConfig}=await import("../packages/domain");const product=(await s.list("product"))[0];
 await s.update("product",product.id,{...product,verified:true,saleMode:"ready",confirmedPrice:990000,stock:1});
 const quote=await call("POST","quotes",{configuration:defaultConfig(product)});assert.equal(quote.total,990000);
 const item=await call("POST","cart/items",{quoteId:quote.id,configurationHash:quote.configurationHash,quantity:2},"add-stock");
 const body={contact:{name:"Pelanggan",email:"stock@example.com",address:"Dusun Contoh",city:"Gresik",postcode:"61181"},assembly:false,coupon:"",giftCode:""};
 await assert.rejects(call("POST","checkout",body,"checkout-stock"),/Stok/);
 await call("PATCH","cart/items/"+item.id,{quantity:1});const order=await call("POST","checkout",body,"checkout-stock");
 assert.equal((await s.get("product",product.id)).stock,0);
 assert.equal((await call("POST","checkout",body,"checkout-stock")).id,order.id);
 assert.equal((await s.get("product",product.id)).stock,0);
 await assert.rejects(call("POST","quotes",{configuration:defaultConfig(product)}),/habis/);
 }finally{await db.close();}
});
