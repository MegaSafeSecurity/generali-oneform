# Generali OneForm

Portal permohonan insurans Generali untuk Customer, Agent dan HQ.

## Struktur projek

- `index.html` — paparan portal, login, borang, semakan dan upload.
- `app.js` — aliran aplikasi, Supabase Auth, dashboard, pautan Customer dan operasi Agent/HQ.
- `background-removal.js` / `background-removal-worker.js` — pemprosesan latar belakang AI secara setempat dalam browser.
- `styles.css` — gaya responsif untuk desktop dan telefon.
- `liquid-nav.js` — navigasi portal.
- `form-schemas.js` — medan PI, PL dan GPA.
- `form-translations.js` — terjemahan Bahasa Melayu dan English.
- `biz-pa-plans.js` — pilihan pelan Biz PA.
- `supabase/functions/` — Customer Portal, PDF finalizer dan email notification.
- `supabase/migrations/` — perubahan skema yang dijejak dalam repository.
- `templates/` — PDF rasmi asal PI, PL dan Biz PA.

## Aliran semasa

- Customer boleh mengisi PI, PL atau GPA melalui pautan yang dikeluarkan oleh Agent/HQ.
- Maklumat syarikat yang sama boleh diisi semula secara automatik antara borang dan masih boleh disunting.
- Customer boleh membuka semula pautan yang masih sah untuk membetulkan permohonan selepas dihantar.
- Agent/HQ boleh menyemak, mengedit, menyimpan dan menghantar pautan pembetulan kepada Customer untuk tandatangan/cop.
- Fail tandatangan, cop dan dokumen sokongan mempunyai had 4MB setiap fail.
- PDF dijana menggunakan template rasmi. Semakan visual akhir bagi kedudukan tandatangan/cop masih perlu dibuat pada setiap jenis borang sebelum pengeluaran dokumen kepada pelanggan.
- Pembuangan latar belakang automatik untuk imej tandatangan pemohon dan cop syarikat menggunakan IS-Net General Use Q8 di browser. Tiada inference API, langganan, kredit atau caj setiap imej.
- Model Q8 (44.4MB) dan ONNX Runtime Web 1.26.0 kini disimpan dalam repository dan dihantar dari laman web sendiri. Tiada kebergantungan runtime kepada Hugging Face CDN atau jsDelivr CDN.
- Model dimuat turun dan dicache sekali pada browser; selepas itu pemprosesan berjalan pada peranti. Imej tidak dihantar ke servis AI luar. Jika AI gagal, pengguna boleh memilih untuk memuat naik imej asal.
- Hasil dipaparkan sebagai preview PNG lutsinar sebelum pilihan imej asal tersedia; fail asal kekal tidak diubah. Had muat naik 4MB masih berkuat kuasa.
- Lesen dan atribusi model/runtime direkodkan dalam `THIRD-PARTY-NOTICES.md`. Runtime ONNX dimuatkan daripada CDN awam yang dipinkan versinya; model daripada Hugging Face. Ini tiada caj API tetapi memerlukan sambungan internet pada penggunaan pertama.

## Konfigurasi dan keselamatan

- `config.js` mengandungi URL Supabase dan public/publishable key sahaja. Key ini memang digunakan oleh browser.
- Jangan masukkan Supabase service-role key, Gmail refresh token, Google client secret atau apa-apa secret ke dalam fail frontend atau repository.
- Role Agent dan HQ ditetapkan oleh pentadbir; pendaftaran awam tidak sepatutnya boleh memilih role atau mengaktifkan akaun sendiri.
- Storage dokumen perlu kekal private dan akses mesti disahkan melalui polisi serta Edge Functions.
- Sebelum penggunaan pelanggan sebenar, pemilik proses perlu mengesahkan notis privasi, tempoh simpanan dokumen, audit trail, backup, kawalan akses dan kelulusan Generali.

## Supabase

Projek menggunakan Supabase Auth, Postgres, Storage dan Edge Functions. Fungsi aktif:

- `customer-portal`
- `application-finalize`
- `email-notify`

Semak senarai migration sebenar di Supabase sebelum menjalankan sebarang migration. Jangan jalankan fail migration scaffold lama yang tidak wujud dalam folder `supabase/migrations/` repository ini. Jangan ubah secrets produksi semasa audit kod.

## Ujian

Jalankan dari root projek:

```bash
npm test
npm run test:smoke
```

GitHub Actions turut menjalankan pemeriksaan sintaks, ujian regresi dan `deno check` untuk ketiga-tiga Edge Functions.

## Hosting

Frontend statik diterbitkan melalui GitHub Pages:

https://megasafesecurity.github.io/generali-oneform/

Backend kekal di Supabase. Selepas perubahan frontend, tunggu GitHub Pages selesai deploy dan muat semula browser dengan `Ctrl + F5`.

## Nota operasi

- Jangan gunakan data pelanggan sebenar untuk ujian.
- Jangan padam indeks pangkalan data hanya kerana ia dilaporkan belum digunakan; sahkan dahulu corak query dan penggunaan produksi.
- Jangan anggap ujian endpoint negatif sebagai pengesahan penuh aliran pengguna. Ujian Customer, Agent dan HQ sebenar masih perlu dibuat dengan akaun ujian yang dibenarkan.
