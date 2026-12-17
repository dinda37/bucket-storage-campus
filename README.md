BucketSpace

1. Deskripsi Aplikasi

BucketSpace merupakan aplikasi web simulasi Cloud Bucket Storage yang dikembangkan untuk memenuhi tugas Ujian Akhir Semester (UAS) mata kuliah Cloud Computing Program Studi Sistem Informasi.

Aplikasi ini dirancang untuk membantu pengguna mengelola penyimpanan dokumen secara terstruktur melalui layanan cloud storage.

2. Tujuan Pembuatan

Tujuan pengembangan BucketSpace adalah memahami penerapan teknologi cloud storage melalui pengelolaan bucket, penyimpanan file, pembuatan folder, serta pencarian dokumen berbasis web.

3. Fitur Aplikasi

Manajemen Bucket: Mengelola lima bucket penyimpanan akademik.

Manajemen Folder: Membuat dan membuka folder penyimpanan.

Upload File: Mengunggah dokumen melalui tombol Upload File.

Drag and Drop: Mengunggah file dengan cara menarik dan melepaskannya ke area upload.

Lihat File: Membuka file yang telah tersimpan.

Hapus File: Menghapus dokumen dari penyimpanan.

Global Search: Mencari file berdasarkan nama atau kata kunci hingga ke subfolder dalam bucket yang dipilih.

Dynamic Greeting: Menampilkan sapaan berdasarkan waktu.

Dark Mode dan Light Mode: Mengubah tampilan aplikasi sesuai preferensi pengguna.

4. Teknologi yang Digunakan

Teknologi

Kegunaan

React.js

Membangun antarmuka aplikasi

Vite

Development server dan build aplikasi

Supabase Storage

Menyimpan dan mengelola file berbasis cloud

CSS

Mengatur tampilan dan desain aplikasi

Vercel

Platform deployment aplikasi

5. Instalasi dan Menjalankan Project

Langkah 1. Clone Repository

git clone URL_REPOSITORY

Ganti URL_REPOSITORY dengan alamat repository GitHub BucketSpace.

Langkah 2. Masuk ke Folder Project

cd bucket-storage-unpam

Langkah 3. Install Dependencies

npm install

Langkah 4. Jalankan Aplikasi

npm run dev

Setelah berhasil dijalankan, buka alamat lokal berikut melalui browser:

http://localhost:5173

6. Konfigurasi Environment Variables

Aplikasi membutuhkan konfigurasi Supabase agar dapat terhubung dengan layanan penyimpanan cloud.

Buat file .env pada direktori utama project, kemudian masukkan konfigurasi berikut:

VITE_SUPABASE_URL=URL_PROJECT_SUPABASE
VITE_SUPABASE_ANON_KEY=SUPABASE_PUBLISHABLE_KEY