const db = require('../helpers/db');

exports.getDashboard = async (req, res) => {
  try {
    const [stats] = await db.execute(`
      SELECT 
        (SELECT COUNT(*) FROM peminjaman WHERE status_kunci = 'belum_diambil') as belum_ambil,
        (SELECT COUNT(*) FROM peminjaman WHERE status_kunci = 'dipinjam') as sedang_dipinjam,
        (SELECT COUNT(*) FROM peminjaman WHERE status_kunci = 'dikembalikan') as sudah_kembali
    `);

    const [recent] = await db.execute(`
      SELECT p.*, r.nama_ruangan, u.nama as pengaju, u.unit
      FROM peminjaman p
      JOIN ruangan r ON p.ruangan_id = r.id
      JOIN users u ON p.user_id = u.id
      WHERE p.status_kunci IN ('belum_diambil', 'dipinjam')
      ORDER BY p.tanggal ASC, p.jam_mulai ASC
      LIMIT 5
    `);

    res.render('juruKunci/dashboard', {
      title: 'Dashboard Juru Kunci',
      stats: stats[0],
      recent: recent,
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal memuat dashboard.');
    res.redirect('/');
  }
};

exports.getKelolaKunci = async (req, res) => {
  try {
    const [peminjaman] = await db.execute(`
      SELECT p.*, r.nama_ruangan, u.nama as pengaju, u.unit
      FROM peminjaman p
      JOIN ruangan r ON p.ruangan_id = r.id
      JOIN users u ON p.user_id = u.id
      WHERE p.status_kunci IN ('belum_diambil', 'dipinjam')
      ORDER BY p.tanggal ASC, p.jam_mulai ASC
    `);

    // Format tanggal
    peminjaman.forEach(p => {
      if (p.tanggal instanceof Date) {
        p.tanggal = p.tanggal.toISOString().split('T')[0];
      }
    });

    res.render('juruKunci/kelola', {
      title: 'Kelola Status Kunci',
      peminjaman: peminjaman,
    });
  } catch (err) {
    console.error('Error di getKelolaKunci:', err);
    req.flash('error', 'Gagal memuat daftar kunci.');
    res.redirect('/');
  }
};

exports.updateAmbilKunci = async (req, res) => {
  const { id } = req.params;

  try {
    const [existing] = await db.execute(
      'SELECT id, status_kunci FROM peminjaman WHERE id = ?',
      [id]
    );

    if (existing.length === 0 || existing[0].status_kunci !== 'belum_diambil') {
      req.flash('error', 'Status kunci tidak bisa diupdate.');
      return res.redirect('/juru-kunci/kunci');
    }

    await db.execute(
      'UPDATE peminjaman SET status_kunci = ?, waktu_ambil_kunci = NOW() WHERE id = ?',
      ['dipinjam', id]
    );

    req.flash('success', 'Status kunci diupdate: Dipinjam.');
    res.redirect('/juru-kunci/kunci');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal mengupdate status kunci.');
    res.redirect('/juru-kunci/kunci');
  }
};

exports.updateKembaliKunci = async (req, res) => {
  const { id } = req.params;

  try {
    // Cek apakah peminjaman ada dan status kuncinya dipinjam
    const [existing] = await db.execute(
      'SELECT id, status_kunci FROM peminjaman WHERE id = ?',
      [id]
    );

    if (existing.length === 0 || existing[0].status_kunci !== 'dipinjam') {
      req.flash('error', 'Status kunci tidak bisa diupdate.');
      return res.redirect('/juru-kunci/kunci');
    }

    await db.execute(
      'UPDATE peminjaman SET status_kunci = ?, waktu_kembali_kunci = NOW() WHERE id = ?',
      ['dikembalikan', id]
    );

    req.flash('success', 'Status kunci diupdate: Dikembalikan.');
    res.redirect('/juru-kunci/kunci');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal mengupdate status kunci.');
    res.redirect('/juru-kunci/kunci');
  }
};

exports.selesaikanKunci = async (req, res) => {
  const { id } = req.params;

  try {
    // Cek apakah peminjaman ada, statusnya selesai, dan kuncinya belum diambil
    const [existing] = await db.execute(
      'SELECT id, status, status_kunci FROM peminjaman WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      req.flash('error', 'Peminjaman tidak ditemukan.');
      return res.redirect('/juru-kunci/kunci');
    }

    const peminjaman = existing[0];

    if (peminjaman.status !== 'selesai') {
      req.flash('error', 'Peminjaman belum selesai. Tidak bisa menyelesaikan kunci.');
      return res.redirect('/juru-kunci/kunci');
    }

    if (peminjaman.status_kunci !== 'belum_diambil') {
      req.flash('error', 'Status kunci tidak bisa diupdate secara langsung.');
      return res.redirect('/juru-kunci/kunci');
    }

    await db.execute(
      'UPDATE peminjaman SET status_kunci = ?, waktu_kembali_kunci = NOW() WHERE id = ?',
      ['dikembalikan', id]
    );

    req.flash('success', 'Status kunci diupdate: Kunci diselesaikan.');
    res.redirect('/juru-kunci/kunci');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal mengupdate status kunci.');
    res.redirect('/juru-kunci/kunci');
  }
};