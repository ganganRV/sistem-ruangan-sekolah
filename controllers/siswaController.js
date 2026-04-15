// controllers/siswaController.js
const db = require('../helpers/db');
const dayjs = require('dayjs');

exports.getDashboard = async (req, res) => {
  try {
    const [peminjaman] = await db.execute(`
      SELECT p.*, r.nama_ruangan, u.nama as pengaju
      FROM peminjaman p
      JOIN ruangan r ON p.ruangan_id = r.id
      JOIN users u ON p.user_id = u.id
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC
      LIMIT 3
    `, [req.user.id]);

    res.render('siswa/dashboard', {
      title: 'Dashboard Siswa',
      peminjaman: peminjaman,
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal memuat dashboard.');
    res.redirect('/');
  }
};

exports.getFormPinjam = async (req, res) => {
  try {
    const [ruangan] = await db.execute('SELECT * FROM ruangan ORDER BY nama_ruangan ASC');

    res.render('siswa/form-pinjam', {
      title: 'Ajukan Peminjaman',
      ruangan: ruangan,
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal memuat form peminjaman.');
    res.redirect('/siswa/jadwal');
  }
};

exports.postFormPinjam = async (req, res) => {
  const { ruangan_id, tanggal, jam_mulai_jam, jam_mulai_menit, jam_selesai_jam, jam_selesai_menit, keperluan } = req.body;

  // Gabungkan jam dan menit
  const jam_mulai = `${jam_mulai_jam}:${jam_mulai_menit}:00`;
  const jam_selesai = `${jam_selesai_jam}:${jam_selesai_menit}:00`;

  if (!ruangan_id || !tanggal || !jam_mulai_jam || !jam_mulai_menit || !jam_selesai_jam || !jam_selesai_menit || !keperluan) {
    req.flash('error', 'Semua field harus diisi.');
    return res.redirect('/siswa/pinjam');
  }

  // Validasi format tanggal & jam
  const today = dayjs().format('YYYY-MM-DD');
  if (dayjs(tanggal).isBefore(today)) {
    req.flash('error', 'Tanggal peminjaman tidak boleh kurang dari hari ini.');
    return res.redirect('/siswa/pinjam');
  }

  // Validasi jam_mulai < jam_selesai
  if (jam_mulai >= jam_selesai) {
    req.flash('error', 'Jam mulai harus lebih awal dari jam selesai.');
    return res.redirect('/siswa/pinjam');
  }

  try {
    // Cek apakah ruangan sudah dipakai pada tanggal & jam yang sama
    const [cekBentrok] = await db.execute(`
      SELECT id FROM peminjaman
      WHERE ruangan_id = ? AND tanggal = ? AND status != ?
      AND (
        (jam_mulai < ? AND jam_selesai > ?) OR
        (jam_mulai < ? AND jam_selesai > ?) OR
        (? <= jam_mulai AND jam_selesai <= ?)
      )
    `, [
      ruangan_id, tanggal, 'ditolak',
      jam_selesai, jam_mulai,           
      jam_selesai, jam_mulai,           
      jam_mulai, jam_selesai            
    ]);

    if (cekBentrok.length > 0) {
      req.flash('error', 'Ruangan sudah dipinjam pada tanggal dan jam tersebut. Silakan pilih waktu lain.');
      return res.redirect('/siswa/pinjam');
    }

    await db.execute(`
      INSERT INTO peminjaman (user_id, ruangan_id, tanggal, jam_mulai, jam_selesai, keperluan, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [req.user.id, ruangan_id, tanggal, jam_mulai, jam_selesai, keperluan, 'menunggu']);

    req.flash('success', 'Peminjaman berhasil diajukan. Menunggu approval dari guru.');
    res.redirect('/siswa/jadwal');

  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal mengajukan peminjaman.');
    res.redirect('/siswa/pinjam');
  }
};

exports.getJadwal = async (req, res) => {
  try {
    const [peminjaman] = await db.execute(`
      SELECT p.*, r.nama_ruangan
      FROM peminjaman p
      JOIN ruangan r ON p.ruangan_id = r.id
      WHERE p.user_id = ?
      ORDER BY p.tanggal ASC, p.jam_mulai ASC
    `, [req.user.id]);

    res.render('siswa/jadwal', {
      title: 'Jadwal Peminjaman Saya',
      peminjaman: peminjaman,
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal memuat jadwal.');
    res.redirect('/');
  }
};

exports.batalPeminjaman = async (req, res) => {
  const { id } = req.params;

  try {
    const [existing] = await db.execute(
      'SELECT id, status, user_id FROM peminjaman WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );

    if (existing.length === 0) {
      req.flash('error', 'Peminjaman tidak ditemukan atau bukan milik anda.');
      return res.redirect('/siswa/jadwal');
    }

    if (existing[0].status !== 'menunggu') {
      req.flash('error', 'Peminjaman tidak bisa dibatalkan karena sudah diproses.');
      return res.redirect('/siswa/jadwal');
    }

    await db.execute(
      'DELETE FROM peminjaman WHERE id = ?',
      [id]
    );

    req.flash('info', 'Peminjaman berhasil dibatalkan.');
    res.redirect('/siswa/jadwal');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal membatalkan peminjaman.');
    res.redirect('/siswa/jadwal');
  }
};