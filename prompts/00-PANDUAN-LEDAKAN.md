# PANDUAN: Cara Menulis Prompt Ledakan yang Tidak Terlihat "AI"

Bagian ini berlaku untuk semua film di folder ini. Setiap shot ledakan di file lain sudah ditulis memakai anatomi di bawah.

## 1. Pecah ledakan menjadi 4 fase, satu fase per klip
Model video AI hampir selalu gagal kalau diminta membuat ledakan utuh dalam satu klip. Bagi menjadi:

| Fase | Durasi | Isi |
|---|---|---|
| **A. Pemicu** | 1–2 dtk | percikan, kabel terbakar, sumbu mendesis, kilatan kecil. Ketegangan. |
| **B. Inisiasi** | 0,5–1 dtk | kilatan putih-biru yang membutakan, dan semua bayangan menghilang sesaat |
| **C. Ekspansi** | 2–3 dtk | bola api oranye-kuning berubah menjadi asap hitam di tepinya, lalu cincin gelombang kejut dan puing |
| **D. Sisa ledakan** | 2–4 dtk | bara melayang, asap bergulung, api kecil, debu turun, telinga berdenging |

## 2. Kosakata yang membuat ledakan terlihat nyata
Gunakan istilah-istilah ini di prompt (dalam bahasa Inggris):
- **Bola api:** `rolling fireball`, `turbulent flame front`, `fire curling inward at the edges`, `black soot smoke wrapping around the fireball`, `mushroom-shaped plume`
- **Warna:** `white-hot core fading to orange then deep red at the edges`, `electric blue arc flash` (ledakan listrik), `sodium-yellow` (gas)
- **Gelombang kejut:** `visible shockwave ring kicking up dust`, `puddles rippling outward`, `glass shattering outward`, `trees bending away from the blast`
- **Puing:** `debris arcs with smoke trails`, `glowing embers`, `sparks bouncing on wet ground`, `splinters spinning`
- **Kamera:** `camera shake from the blast`, `shot at 120fps slow motion`, `lens flare from the flash`, `heat haze distortion`
- **Cahaya:** `explosion light washing over faces in orange`, `long shadows thrown backward`, `strobing light`

## 3. Tujuh aturan agar tidak terlihat seperti CGI
1. **Satu sumber ledakan per shot.** Ledakan beruntun dibuat dengan potongan, bukan dalam satu frame.
2. **Selalu ada benda latar depan** (pagar, daun, bahu tokoh) supaya skala terbaca.
3. **Jangan pernah membuat ledakan simetris dan bulat sempurna.** Tulis `asymmetric`, `irregular`, `chaotic`.
4. **Asap harus lebih banyak daripada api.** Ledakan nyata cepat berubah menjadi asap hitam dan abu-abu.
5. **Wajah tokoh jangan di tengah ledakan.** Wajah paling rawan berubah bentuk. Tempatkan tokoh membelakangi atau sebagai siluet.
6. **Tambahkan reaksi lingkungan:** burung beterbangan, alarm mobil, kaca bergetar.
7. **Setelah ledakan, beri 1–2 detik keheningan** sebelum suara kembali (lihat prompt audio di tiap file).

## 4. Negative prompt khusus ledakan (tambahkan ke negative umum)
```
symmetrical explosion, perfect sphere fireball, cartoon explosion, clean CGI fire, video game explosion, glowing neon fire, fire without smoke, floating debris frozen in air, flames passing through objects, face inside fire, melting faces
```

## 5. Urutan kerja yang disarankan
1. Generate **gambar referensi tokoh** (front, 3/4, back) dan **gambar referensi lokasi** dulu.
2. Generate image tiap shot memakai referensi itu.
3. Image-to-video per shot. Untuk shot ledakan, generate 4–6 variasi lalu pilih yang fisikanya paling masuk akal.
4. Di editing: shot ledakan dipotong pada **frame flash putih**. Potongan di kilatan menyembunyikan sambungan antar-klip.
5. Tambahkan lapisan efek sungguhan (stock footage percikan, bara, debu) di atas klip AI untuk realisme ekstra.

## Daftar file
| File | Film | Ledakan utama |
|---|---|---|
| `01-hostile.md` | HOSTILE | ledakan trafo listrik, lalu reaksi berantai semua bangku |
| `02-mimic.md` | MIMIC | dinamit meledakkan truk penebang |
| `03-migration.md` | MIGRATION | petir meledakkan lemari dan pohon mati di tengah badai |
| `04-spin-down.md` | SPIN-DOWN | kembang api zero-gravity dan tangki air yang pecah |
| `05-telling-the-bees.md` | TELLING THE BEES | ledakan debu tepung di toko roti |
