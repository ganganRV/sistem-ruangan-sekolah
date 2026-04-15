const db = require('../helpers/db');
const dayjs = require('dayjs');

// Variabel untuk menyimpan ID timeout agar bisa di-clear jika diperlukan
let pollingTimeoutId = null;

// Fungsi untuk mengupdate status peminjaman yang sudah lewat waktu
const updateStatusSelesaiInternal = async () => {
  try {
    // Query untuk mengupdate peminjaman yang statusnya 'disetujui' atau 'menunggu'
    // dan waktunya sudah lewat (tanggal < hari ini ATAU (tanggal = hari ini DAN jam_selesai < jam sekarang))
    const result = await db.execute(`
      UPDATE peminjaman
      SET status = 'selesai'
      WHERE status IN ('disetujui', 'menunggu')
      AND (
        tanggal < CURDATE()
        OR
        (tanggal = CURDATE() AND jam_selesai < CURTIME())
      )
    `);

    const affectedRows = result[0].affectedRows;
    if (affectedRows > 0) {
      console.log(`[Auto Update] ${affectedRows} peminjaman diupdate menjadi 'selesai'.`);
    } else {
      console.log('[Auto Update] Tidak ada peminjaman yang perlu diupdate saat ini.');
    }
  } catch (err) {
    console.error('Gagal update status selesai:', err);
  }
};

// Fungsi polling utama (menggunakan setTimeout rekursif)
const startPolling = async () => {
  // Clear timeout sebelumnya jika ada (sebagai jaga-jaga)
  if (pollingTimeoutId) {
    clearTimeout(pollingTimeoutId);
  }

  try {
    // Jalankan update terlebih dahulu
    await updateStatusSelesaiInternal();

    // Cek apakah masih ada peminjaman yang statusnya 'disetujui' atau 'menunggu'
    const [activePeminjaman] = await db.execute(`
      SELECT COUNT(*) as count
      FROM peminjaman
      WHERE status IN ('disetujui', 'menunggu')
    `);

    const countActive = activePeminjaman[0].count;

    if (countActive > 0) {
      console.log(`[Polling] Masih ada ${countActive} peminjaman aktif ('disetujui'/'menunggu'). Melanjutkan polling setiap 30 detik.`);
      // Jika masih ada peminjaman aktif, jadwalkan polling berikutnya dalam 30 detik
      pollingTimeoutId = setTimeout(startPolling, 30000); // 30000 ms = 30 detik
    } else {
      console.log('[Polling] Tidak ada peminjaman aktif tersisa. Polling dihentikan.');
      // Jika tidak ada peminjaman aktif, polling berhenti.
      // pollingTimeoutId akan menjadi null setelah fungsi ini selesai dan tidak masuk ke setTimeout
    }
  } catch (err) {
    console.error('Error saat mengecek peminjaman aktif untuk polling:', err);
    // Jika terjadi error saat pengecekan, polling tetap dijadwalkan ulang
    // untuk mencegah polling berhenti secara permanen karena error sementara.
    pollingTimeoutId = setTimeout(startPolling, 30000);
  }
};

// Ekspor fungsi-fungsi yang mungkin berguna
exports.updateStatusSelesai = updateStatusSelesaiInternal; // Tetap ekspor jika fungsi ini digunakan di tempat lain
exports.startPolling = startPolling;

// Panggil startPolling saat file ini dimuat (ini akan memulai polling pertama kali)
// Kita panggil di sini agar polling dimulai saat server dijalankan
try {
  startPolling();
} catch (err) {
  console.error('Error saat memulai polling di peminjamanController:', err);
}