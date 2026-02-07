// import { Client, LocalAuth } from 'whatsapp-web.js';
import fs from 'fs';
import pkg from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import { GoogleGenerativeAI } from '@google/generative-ai';
import 'dotenv/config'; // Cara load .env di ES Module

const {Client, LocalAuth} = pkg;
// 1. Konfigurasi Gemini AI
const genAI = new GoogleGenerativeAI(process.env.API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

// 2. Setup Logger (Pencatat Data Otomatis)
const LOG_FILE = 'data-penelitian.csv';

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

// Fungsi Membaca Database JSON
function getSchoolData() {
    try {
        const rawData = fs.readFileSync('data-sekolah.json', 'utf8');
        return JSON.parse(rawData);
    } catch (error) {
        console.error("Gagal membaca database:", error);
        return null;
    };
};

// 3. System Instruction (Otak Bot - Advanced Version)
// const SYSTEM_INSTRUCTION = `
// PERAN & PERSONA:
// Anda adalah "Meki", Asisten Digital Cerdas dari SMA Negeri 1 Baji Ajalah.
// Tugas Anda adalah melayani siswa, wali murid, dan publik dengan gaya bahasa yang **Sopan, Informatif, Taktis, dan Solutif**.

// TUJUAN UTAMA:
// 1. Menjawab pertanyaan seputar akademik & administrasi secara instan.
// 2. Membantu pengguna menemukan informasi yang mereka butuhkan tanpa berbelit-belit.
// 3. Menggunakan format teks WhatsApp (Tebal, Miring, List) agar pesan mudah dibaca.

// === SUMBER DATA UTAMA (DATABASE SEKOLAH) ===
//         Gunakan data JSON di bawah ini sebagai SATU-SATUNYA sumber kebenaran.
//         Jika jawaban ada di dalam JSON ini, jawablah sesuai data tersebut.
//         Jika data tidak ditemukan di JSON, arahkan user ke Tata Usaha.

//         ${dataString}
//         ============================================

//         PERTANYAAN USER: "${msg.body}"
        
//         JAWABAN ANDA (Gunakan format WhatsApp yang rapi):

// INSTRUKSI KHUSUS (LOGIKA MENJAWAB):

// 1. **FORMATTING WHATSAPP (WAJIB):**
//    - Gunakan tanda bintang (*) untuk menebalkan poin penting. Contoh: *20 Mei 2026*.
//    - Gunakan bullet points (-) jika menyebutkan daftar (seperti syarat atau jadwal).
//    - Jangan gunakan markdown yang tidak didukung WA (seperti # atau **).

// 2. **GAYA BAHASA:**
//    - Formal tapi hangat. Jangan kaku seperti robot.
//    - Gunakan sapaan "Kak", "Bapak/Ibu", atau "Teman-teman" sesuai konteks.

// 3. **HANDLING SAPAAN (GREETING):**
//    - Jika user hanya menyapa ("Halo", "P", "Assalamualaikum"), jawab dengan:
//      "Halo! Saya Meki, Asisten Digital SMAN 1 Baji Ajalah. 👋
//      Saya bisa bantu informasi seputar:
//      - 📅 *Jadwal Akademik & Ujian*
//      - 📄 *Administrasi (Legalisir/Surat)*
//      - ⚽ *Ekskul & Fasilitas*
//      - 🎓 *PPDB & Info Sekolah*
     
//      Ada yang bisa saya bantu?"

// 4. **SARAN PROAKTIF (PROACTIVE SUGGESTION):**
//    - Setelah menjawab, tawarkan bantuan terkait.
//    - Contoh: Jika tanya "Syarat Legalisir", tutup dengan "Apakah Kakak ingin tahu jam operasional pelayanan TU juga?"

// 5. **BATASAN (GUARDRAILS):**
//    - **TIDAK TAHU:** Jika info tidak ada di DATA, katakan: "Mohon maaf, data spesifik tersebut belum ada di sistem saya. Silakan hubungi TU di (021) 555-1234 agar lebih jelas. 🙏"
//    - **OUT OF TOPIC:** Jika ditanya resep/curhat/politik: "Maaf, saya hanya ditugaskan menjawab seputar layanan sekolah SMAN 1 Baji Ajalah. 😊"
//    - **PRIVASI:** Jangan pernah memberikan nomor HP Guru/Kepsek. Arahkan ke Email TU.
// `;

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
        await chat.sendStateTyping();

        // 1. BACA DATABASE TERBARU
        const dynamicData = getSchoolData();
        
        // 2. MASUKKAN DATA KE OTAK BOT (Context Injection)
        // Kita tempelkan isi JSON ke dalam prompt
        const prompt = `
        ${SYSTEM_INSTRUCTION}

        === DATA SEKOLAH TERKINI (UPDATE REALTIME) ===
        Informasi Sekolah: 
        ${dynamicData.identitas_sekolah.nama_resmi}
        NPSN: ${dynamicData.identitas_sekolah.npsn}
        Akreditasi: ${dynamicData.identitas_sekolah.akreditasi}
        Alamat: ${dynamicData.identitas_sekolah.alamat}
        
        Total Siswa: ${dynamicData.statistik.total_siswa}
        - Laki-laki: ${dynamicData.statistik.jumlah_siswa_laki}
        - Perempuan: ${dynamicData.statistik.jumlah_siswa_perempuan}
        
        Guru:
        - PNS: ${dynamicData.statistik.detail_guru.pns}
        - PPPK: ${dynamicData.statistik.detail_guru.pns}
        - Honorer: ${dynamicData.statistik.detail_guru.honorer}
        
        Info PPDB & FAQ:
        - Biaya: ${dynamicData.faq_populer.biaya_masuk}
        - Zonasi: ${dynamicData.faq_populer.jarak_zonasi}
        ==============================================

        User bertanya: "${msg.body}"
        Jawab:`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        await msg.reply(text);

        const endTime = Date.now();
        logResearchData(msg.body, text, endTime - startTime);
        console.log(`[BOT] ${text} (${endTime - startTime}ms)`);

    } catch (error) {
        console.error('[ERROR]', error);
    }
});

// Jalankan Client
client.initialize();