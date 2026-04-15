const db = require('../helpers/db');

module.exports = async (req, res, next) => {
  if (!req.session.userId) {
    req.flash('error', 'Silakan login terlebih dahulu.');
    return res.redirect('/login');
  }

  try {
    const [rows] = await db.execute('SELECT id, nama, username, role, unit FROM users WHERE id = ?', [req.session.userId]);
    
    if (rows.length === 0) {
      req.session.destroy();
      req.flash('error', 'Sesi tidak valid. Silakan login kembali.');
      return res.redirect('/login');
    }

    req.user = rows[0];
    res.locals.user = req.user;

    next();
  } catch (err) {
    console.error(err);
    req.flash('error', 'Terjadi kesalahan server.');
    res.redirect('/login');
  }
};