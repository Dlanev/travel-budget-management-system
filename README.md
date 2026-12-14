# Travel Budget Management System — Tugas 11 (Childfree)

Aplikasi web sederhana untuk mengelola rencana perjalanan dan pengeluaran. Proyek ini meneruskan rancangan Tugas 9 dan 10.

## Stack
- Frontend: HTML, CSS, JavaScript
- Backend: Python Flask, REST API melalui HTTP
- Data: Python Dictionary (in-memory), tanpa database
- Deployment target: AWS EC2 Linux

## Entitas
1. `Trip`: `trip_id`, `trip_name`, `destination`, `start_date`, `end_date`, `total_budget`
2. `Category`: `category_id`, `category_name`, `description`
3. `Transaction`: `transaction_id`, `trip_id`, `category_id`, `description`, `amount`, `transaction_date`

API menyediakan operasi CRUD untuk ketiga entitas:
- `GET /api/trips`, `POST /api/trips`
- `GET /api/trips/<id>`, `PUT /api/trips/<id>`, `DELETE /api/trips/<id>`
- Endpoint serupa untuk `/api/categories` dan `/api/transactions`
- `GET /api/dashboard` untuk ringkasan anggaran dan pengeluaran
- `POST /api/register` dan `POST /api/login` untuk demonstrasi autentikasi

## Menjalankan di komputer lokal
Gunakan Python 3.10+.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Buka `http://localhost:5000`.

Untuk menjalankan dengan Gunicorn:
```bash
gunicorn --bind 0.0.0.0:5000 app:app
```

## Deploy ringkas ke AWS EC2
1. Buat EC2 instance Ubuntu Server LTS. Pilih tipe kecil sesuai kuota/budget (misalnya `t3.micro`, jika tersedia pada akun/region).
2. Gunakan EBS root volume **10 GB gp3** untuk OS, virtual environment, source code, dan log aplikasi demo.
3. Security Group: izinkan SSH TCP 22 hanya dari IP admin; untuk uji coba izinkan TCP 5000 dari IP yang diperlukan. Untuk penggunaan publik, tempatkan Nginx/HTTPS di depan Gunicorn dan batasi port aplikasi.
4. SSH ke instance, install Python dan Git:
   ```bash
   sudo apt update
   sudo apt install -y python3 python3-venv python3-pip git
   ```
5. Clone repository GitHub, lalu install requirements dan jalankan Gunicorn:
   ```bash
   cd travel-budget/backend
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   gunicorn --bind 0.0.0.0:5000 app:app
   ```
6. Akses `http://PUBLIC-IP:5000` selama aturan Security Group mengizinkan.

## Bash script
Script `scripts/system_monitor.sh` menampilkan waktu, hostname, uptime, load, penggunaan memori, disk, dan proses dengan CPU tertinggi. Hasilnya ditampilkan di terminal dan disimpan ke `~/travel-budget-logs/system-monitor.log`.

Jalankan:
```bash
chmod +x scripts/system_monitor.sh
./scripts/system_monitor.sh
```

## Batasan prototipe
Data disimpan di Dictionary sehingga akan kembali ke data awal ketika proses Flask berhenti/restart. Ini disengaja agar sesuai instruksi Tugas 9 yang melarang database. Login/register hanya demonstrasi pembelajaran; password belum di-hash dan belum cocok untuk penggunaan produksi. Jangan gunakan data pribadi/rahasia.

## Tugas 12 — Deployment frontend ke Vercel

Frontend sudah ditambahkan halaman **Our Team** untuk anggota kelompok Childfree:
- Fadhlan Anargya Agustian — 103012400006
- Hara Akmal Ardhani — 103012430031

### Mode demo (default, cocok untuk deployment frontend saja)
- Buka folder `frontend` sebagai Root Directory saat import repository ke Vercel.
- Framework Preset: `Other`.
- Build Command: kosongkan.
- Output Directory: kosongkan atau gunakan `.` jika dashboard meminta nilai.
- Deploy sebagai static site.
- Secara default `frontend/config.js` mengatur `window.API_BASE = ''`. Dalam kondisi ini, operasi CRUD dan autentikasi demonstrasi menggunakan `localStorage` browser. Data demo tersimpan pada browser/perangkat yang digunakan dan tidak tersinkron antar pengguna/perangkat.

### Menghubungkan ke backend Flask (opsional)
Jika backend Flask sudah di-host terpisah, ubah `frontend/config.js` menjadi:

```js
window.API_BASE = 'https://ALAMAT-BACKEND-ANDA/api';
```

Backend harus dapat diakses dari browser, mengizinkan CORS dari domain Vercel, dan menyediakan endpoint API yang dipakai frontend. Jangan mengisi URL contoh di atas secara literal.

### Catatan
Deployment frontend Vercel tidak otomatis men-deploy backend Flask. Mode demo ditujukan agar frontend dapat diperlihatkan dan diuji untuk kebutuhan Tugas 12 tanpa backend publik. Data backend yang masih disimpan dalam Python Dictionary juga bersifat sementara dan akan kembali ke kondisi awal ketika proses Flask dimulai ulang.


## Tugas 13 — Implementasi prinsip Twelve-Factor App

Proyek menerapkan tiga prinsip yang diminta pada nomor 4:

### a. Codebase
- Seluruh source code frontend dan backend disimpan dalam satu repository Git.
- Perubahan dilacak melalui Git commit sehingga versi kode dapat ditinjau dan dikembalikan.
- Struktur repository memisahkan `frontend/`, `backend/`, dan `scripts/`.

### b. Dependencies
- Dependensi Python dideklarasikan secara eksplisit pada `backend/requirements.txt`.
- Versi paket dikunci agar instalasi di komputer pengembang dan server lebih konsisten.
- Instalasi dilakukan di virtual environment agar paket proyek terisolasi dari Python sistem.

Instalasi dependensi:
```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
```

### c. Development Configuration
- Konfigurasi runtime backend dibaca dari environment variables (`HOST`, `PORT`, `FLASK_DEBUG`, dan `SECRET_KEY`).
- `backend/.env.example` menjadi template konfigurasi lokal. Salin menjadi `backend/.env`, lalu sesuaikan nilainya.
- File `.env` dikecualikan oleh `.gitignore` sehingga nilai rahasia tidak ikut masuk ke repository.
- `frontend/config.js` memuat `window.API_BASE` untuk URL API. Nilai ini adalah konfigurasi publik frontend, bukan tempat menyimpan password atau secret. Untuk mode demo Vercel, biarkan string kosong.

Menjalankan backend setelah dependensi terpasang:
```bash
python app.py
```

Untuk menjalankan dengan Gunicorn:
```bash
gunicorn --bind 0.0.0.0:${PORT:-5000} app:app
```

### Catatan keamanan dan batasan prototipe
Aplikasi ini masih prototipe pembelajaran. Data tetap disimpan di Python Dictionary (in-memory), dan autentikasi belum layak untuk produksi karena password demo belum di-hash. Jangan gunakan kredensial atau data pribadi sungguhan. `SECRET_KEY` contoh hanya untuk pengembangan dan harus diganti melalui environment variable jika diperlukan.
