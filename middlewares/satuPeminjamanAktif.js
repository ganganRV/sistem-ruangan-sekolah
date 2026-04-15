const db = require('../helpers/db');

module.exports = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      'SELECT COUNT(*) as count FROM peminjaman WHERE user_id = ? AND status NOT IN (?, ?)',
      [req.user.id, 'selesai', 'ditolak']
    );

    const totalAktif = rows[0].count;

    if (totalAktif > 0) {
      req.flash('error', 'Anda masih memiliki peminjaman aktif. Tidak bisa mengajukan pinjaman baru.');
      return res.redirect('/siswa/jadwal');
    }

    next();
  } catch (err) {
    console.error(err);
    req.flash('error', 'Terjadi kesalahan saat memeriksa status peminjaman.');
    res.redirect('/siswa/jadwal');
  }
};