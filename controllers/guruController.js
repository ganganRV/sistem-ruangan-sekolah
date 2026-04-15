const db = require('../helpers/db');
const dayjs = require('dayjs');

exports.getDashboard = async (req, res) => {
  try {
    const [stats] = await db.execute(`
      SELECT 
        (SELECT COUNT(*) FROM peminjaman WHERE status = 'menunggu') as pending,
        (SELECT COUNT(*) FROM peminjaman WHERE status = 'disetujui') as approved,
        (SELECT COUNT(*) FROM peminjaman WHERE status = 'ditolak') as rejected,
        (SELECT COUNT(*) FROM peminjaman WHERE status_kunci = 'dipinjam') as kunci_dipinjam
    `);

    const [recent] = await db.execute(`
      SELECT p.*, r.nama_ruangan, u.nama as pengaju
      FROM peminjaman p
      JOIN ruangan r ON p.ruangan_id = r.id
      JOIN users u ON p.user_id = u.id
      ORDER BY p.created_at DESC
      LIMIT 5
    `);

    res.render('guru/dashboard', {
      title: 'Dashboard Guru',
      stats: stats[0],
      recent: recent,
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal memuat dashboard.');
    res.redirect('/');
  }
};

exports.getApprovalList = async (req, res) => {
  try {
    const [peminjaman] = await db.execute(`
      SELECT p.*, r.nama_ruangan, u.nama as pengaju, u.unit
      FROM peminjaman p
      JOIN ruangan r ON p.ruangan_id = r.id
      JOIN users u ON p.user_id = u.id
      WHERE p.status = 'menunggu'
      ORDER BY p.created_at ASC
    `);

    res.render('guru/approval', {
      title: 'Approval Peminjaman',
      peminjaman: peminjaman,
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal memuat daftar peminjaman.');
    res.redirect('/');
  }
};

exports.approvePeminjaman = async (req, res) => {
  const { id } = req.params;

  try {
    const [existing] = await db.execute(
      'SELECT id, status FROM peminjaman WHERE id = ?',
      [id]
    );

    if (existing.length === 0 || existing[0].status !== 'menunggu') {
      req.flash('error', 'Peminjaman tidak ditemukan atau sudah diproses.');
      return res.redirect('/guru/approve');
    }

    await db.execute(
      'UPDATE peminjaman SET status = ?, approved_by = ? WHERE id = ?',
      ['disetujui', req.user.id, id]
    );

    req.flash('success', 'Peminjaman berhasil disetujui.');
    res.redirect('/guru/approve');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal menyetujui peminjaman.');
    res.redirect('/guru/approve');
  }
};

exports.tolakPeminjaman = async (req, res) => {
  const { id } = req.params;

  try {
    const [existing] = await db.execute(
      'SELECT id, status FROM peminjaman WHERE id = ?',
      [id]
    );

    if (existing.length === 0 || existing[0].status !== 'menunggu') {
      req.flash('error', 'Peminjaman tidak ditemukan atau sudah diproses.');
      return res.redirect('/guru/approve');
    }

    await db.execute(
      'UPDATE peminjaman SET status = ? WHERE id = ?',
      ['ditolak', id]
    );

    req.flash('info', 'Peminjaman berhasil ditolak.');
    res.redirect('/guru/approve');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal menolak peminjaman.');
    res.redirect('/guru/approve');
  }
};

exports.getJadwalUmum = async (req, res) => {
  try {
    const [peminjaman] = await db.execute(`
      SELECT p.*, r.nama_ruangan, u.nama as pengaju, u.unit
      FROM peminjaman p
      JOIN ruangan r ON p.ruangan_id = r.id
      JOIN users u ON p.user_id = u.id
      WHERE p.status IN ('disetujui', 'menunggu')
      ORDER BY p.tanggal ASC, p.jam_mulai ASC
    `);

    res.render('guru/jadwal', {
      title: 'Jadwal Umum Ruangan',
      peminjaman: peminjaman,
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal memuat jadwal umum.');
    res.redirect('/');
  }
};

exports.getStatusKunci = async (req, res) => {
  try {
    const [peminjaman] = await db.execute(`
      SELECT p.*, r.nama_ruangan, u.nama as pengaju, u.unit
      FROM peminjaman p
      JOIN ruangan r ON p.ruangan_id = r.id
      JOIN users u ON p.user_id = u.id
      WHERE p.status = 'disetujui' AND p.status_kunci IN ('dipinjam', 'belum_diambil')
      ORDER BY p.tanggal ASC, p.jam_mulai ASC
    `);

    // Format tanggal
    peminjaman.forEach(p => {
      if (p.tanggal instanceof Date) {
        p.tanggal = p.tanggal.toISOString().split('T')[0];
      }
    });

    res.render('guru/kunci', {
      title: 'Monitoring Status Kunci',
      peminjaman: peminjaman,
    });
  } catch (err) {
    console.error('Error di getStatusKunci:', err);
    req.flash('error', 'Gagal memuat status kunci.');
    res.redirect('/');
  }
};