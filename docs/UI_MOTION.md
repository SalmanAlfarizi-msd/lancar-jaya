# Interaksi dan animasi Lancar Jaya

18 Oktober 2026 — berdasarkan permintaan pengguna agar UI lebih interaktif.

- Elemen halaman masuk dengan transisi saat terlihat pada viewport, satu kali per kunjungan.
- Hero merespons posisi pointer dengan pergeseran foto yang dibatasi. Listener pasif, update melalui requestAnimationFrame, hanya pada perangkat dengan pointer presisi.
- Kartu produk terangkat dan sedikit miring saat hover; tombol, ikon favorit, kategori, dan panah memberi respons terhadap interaksi.
- Kipas material membuka dan kartu hadiah bergerak ketika hover atau fokus keyboard.
- Enam tombol warna mengganti diagram Senada secara langsung, mengumumkan pilihan melalui aria-live, dan menyediakan tautan katalog dengan filter sesuai warna. Foto konsep tetap bisa ditampilkan kembali.

Tidak ada scroll hijacking, animasi loop tanpa henti, atau konten yang disembunyikan sambil menunggu JavaScript. Reduced motion mematikan entrance, parallax, tilt, dan animasi dekoratif; perubahan preferensi saat halaman terbuka juga ditangani. Observer, animation, listener, dan animation frame dibersihkan ketika komponen dilepas.

Pengujian baru mencakup pemilihan warna melalui Enter, status pressed, perubahan diagram dan URL katalog, kembali ke foto, serta penghentian gerak ketika reduced motion diaktifkan. Bukti visual pada `evidence/interactive-color-1440.png` dan `evidence/interactive-color-390.png`.
