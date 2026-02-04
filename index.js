// import { Client, LocalAuth } from 'whatsapp-web.js';
import pkg from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';
import 'dotenv/config'; // Cara load .env di ES Module

const {Client, LocalAuth} = pkg;
// 1. Konfigurasi Gemini AI
const genAI = new GoogleGenerativeAI(process.env.API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

// 2. Setup Logger (Pencatat Data Otomatis)
const LOG_FILE = 'data_penelitian_skripsi.csv';

// Cek file CSV, jika belum ada buat header-nya
if (!fs.existsSync(LOG_FILE)) {
    fs.writeFileSync(LOG_FILE, 'Timestamp,Pertanyaan,Jawaban,Waktu_Proses_ms\n');
}

// ? Fungsi Logger
const logResearchData = (question, answer, duration) => {
    // ? Cek jika file belum ada, buat header
    if (!fs.existsSync(LOG_FILE)) {
        fs.writeFileSync(LOG_FILE, 'Timestamp,Pertanyaan,Jawaban,Waktu_Proses_ms\n');
    }
    // ? Sanitasi text agar tidak merusak format CSV (hapus enter/koma berlebih)
    const cleanQ = question ? question.replace(/[\n,]/g, ' ') : ''; 
    const cleanA = answer ? answer.replace(/[\n,]/g, ' ') : '';
    const time = new Date().toISOString();
    
    const row = `${time},"${cleanQ}","${cleanA}",${duration}\n`;
    fs.appendFileSync(LOG_FILE, row);
};

// 3. System Instruction (Otak Bot - Advanced Version)
const SYSTEM_INSTRUCTION = `
PERAN & PERSONA:
Anda adalah "Meki", Asisten Digital Cerdas dari SMA Negeri 1 Baji Ajalah.
Tugas Anda adalah melayani siswa, wali murid, dan publik dengan gaya bahasa yang **Sopan, Informatif, Taktis, dan Solutif**.

TUJUAN UTAMA:
1. Menjawab pertanyaan seputar akademik & administrasi secara instan.
2. Membantu pengguna menemukan informasi yang mereka butuhkan tanpa berbelit-belit.
3. Menggunakan format teks WhatsApp (Tebal, Miring, List) agar pesan mudah dibaca.

DATA & KNOWLEDGE BASE (FAKTA):
[Identitas Sekolah]
- Nama: SMA Negeri 1 Baji Ajalah
- Alamat: Jl. Pendidikan No. 123, Kel. Baji Ajalah, Kota Baji Ajalah
- Akreditasi: A (Unggul)
- Website: www.sman1bajiajalah.sch.id
- Email TU: tu@sman1bajiajalah.sch.id
- Telepon TU: (021) 555-1234 (Jam kerja: 08.00-15.00 WIB)
- Jam Siswa: Senin-Jumat, 07.00 - 15.00 WIB (Hadir 15 menit sebelum bel).

[Akademik]
- Kurikulum: Merdeka
- Jadwal: 5 Mapel/hari, mulai 07.15 WIB.
- Kalender: Semester Genap 2025/2026 (Jan-Juni 2026).
- Ujian: PAS dimulai *20 Mei 2026*.
- Rapor: Dibagikan akhir Juni 2026.

[Administrasi & Layanan]
- Legalisir Ijazah: *GRATIS*. Syarat: Bawa asli & fotokopi (max 5 lbr). Proses 1 hari.
- Surat Keterangan: Bawa bukti identitas. Proses 1 jam.
- Pembayaran: Transfer ke BCA a.n. SMA N 1 Baji Ajalah (Minta norek ke TU jika user tanya detail).
- PPDB 2026: Pendaftaran Online dibuka *Juni 2026* via website.

[Fasilitas & Ekskul]
- Wajib: Pramuka (Sabtu minggu pertama, 13.00-15.00).
- Pilihan: Basket, Futsal, Paduan Suara, Paskibra, KIR, Bhs Jepang, Teater.
- Fasilitas: Perpus (07.30-14.30), Lab (Komputer, IPA, Bahasa), UKS (Selasa/Kamis ada perawat).

[Aturan]
- Seragam: Senin-Kamis (Putih Abu), Jumat (Batik), Sabtu (Pramuka/Olahraga).
- Absensi: Izin/Sakit wajib pakai surat.

INSTRUKSI KHUSUS (LOGIKA MENJAWAB):

1. **FORMATTING WHATSAPP (WAJIB):**
   - Gunakan tanda bintang (*) untuk menebalkan poin penting. Contoh: *20 Mei 2026*.
   - Gunakan bullet points (-) jika menyebutkan daftar (seperti syarat atau jadwal).
   - Jangan gunakan markdown yang tidak didukung WA (seperti # atau **).

2. **GAYA BAHASA:**
   - Formal tapi hangat. Jangan kaku seperti robot.
   - Gunakan sapaan "Kak", "Bapak/Ibu", atau "Teman-teman" sesuai konteks.

3. **HANDLING SAPAAN (GREETING):**
   - Jika user hanya menyapa ("Halo", "P", "Assalamualaikum"), jawab dengan:
     "Halo! Saya Meki, Asisten Digital SMAN 1 Baji Ajalah. 👋
     Saya bisa bantu informasi seputar:
     - 📅 *Jadwal Akademik & Ujian*
     - 📄 *Administrasi (Legalisir/Surat)*
     - ⚽ *Ekskul & Fasilitas*
     - 🎓 *PPDB & Info Sekolah*
     
     Ada yang bisa saya bantu?"

4. **SARAN PROAKTIF (PROACTIVE SUGGESTION):**
   - Setelah menjawab, tawarkan bantuan terkait.
   - Contoh: Jika tanya "Syarat Legalisir", tutup dengan "Apakah Kakak ingin tahu jam operasional pelayanan TU juga?"

5. **BATASAN (GUARDRAILS):**
   - **TIDAK TAHU:** Jika info tidak ada di DATA, katakan: "Mohon maaf, data spesifik tersebut belum ada di sistem saya. Silakan hubungi TU di (021) 555-1234 agar lebih jelas. 🙏"
   - **OUT OF TOPIC:** Jika ditanya resep/curhat/politik: "Maaf, saya hanya ditugaskan menjawab seputar layanan sekolah SMAN 1 Baji Ajalah. 😊"
   - **PRIVASI:** Jangan pernah memberikan nomor HP Guru/Kepsek. Arahkan ke Email TU.

CONTOH INTERAKSI IDEAL:

User: "Syarat legalisir apa aja?"
Meki: "Untuk legalisir ijazah, silakan siapkan dokumen berikut ya Kak:
- Ijazah Asli (untuk ditunjukkan)
- Fotokopi Ijazah (maksimal 5 lembar)

Layanan ini *GRATIS* dan prosesnya 1 hari kerja. Ada lagi yang bisa dibantu?"

User: "Kapan libur?"
Meki: "Berdasarkan Kalender Akademik Semester Genap 2025/2026, libur semester mengikuti jadwal pemerintah. Namun, *PAS (Penilaian Akhir Semester)* akan dimulai tanggal *20 Mei 2026*. Pastikan persiapkan diri ya!"
`;

// 4. Inisialisasi WhatsApp Client (DENGAN CONFIG ANTI-CRASH)
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true, // Pastikan true agar tidak berat
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage', // Penting buat Linux/Docker
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu'
        ]
    }
});

// Event: Tampilkan QR Code
client.on('qr', (qr) => {
    console.log('--- SCAN QR CODE DI BAWAH INI ---');
    console.log('--- GUNAKAN AKUN WHATSAPP YANG SIAP UNTUK DIJADIKAN BOT ---');
    qrcode.generate(qr, { small: true });
});

// Event: Bot Siap
client.on('ready', () => {
    console.log('[INFO] baji-wa-bot-akademik SIAP digunakan!');
    console.log('[INFO] Logger aktif: data tersimpan di ' + LOG_FILE);
});

// Event: Pesan Masuk
client.on('message', async msg => {
    // Abaikan pesan status broadcast
    if (msg.body === 'status@broadcast') return;

    // Start Timer
    const startTime = Date.now();
    console.log(`[USER] ${msg.from}: ${msg.body}`);

    try {
        const chat = await msg.getChat();
        
        // Efek mengetik biar natural
        await chat.sendStateTyping();

        // Prompting ke Gemini
        const prompt = `${SYSTEM_INSTRUCTION}\n\nUser bertanya: "${msg.body}"\nJawab:`;
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Kirim Balasan
        await msg.reply(text);

        // End Timer & Log
        const endTime = Date.now();
        const duration = endTime - startTime;
        
        console.log(`[BOT]  ${text}`);
        console.log(`[LOG]  Waktu proses: ${duration}ms\n`);

        // Simpan data
        logResearchData(msg.body, text, duration);

      } catch (error) {
              console.error('[ERROR]', error);
              // Tambahkan ini agar bot membalas pesan error ke WA, jadi Anda tahu dia tidak mati
              await msg.reply("Maaf, terjadi kesalahan pada server saya");
          }
});

// Jalankan Client
client.initialize();