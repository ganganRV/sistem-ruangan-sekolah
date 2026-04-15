const db = require('../helpers/db');
const bcrypt = require('bcrypt');

exports.getLogin = (req, res) => {
  res.render('auth/login', { title: 'Login', layout: 'layouts/auth' });
};

exports.postLogin = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    req.flash('error', 'Username dan password harus diisi.');
    return res.redirect('/login');
  }

  try {
    const [rows] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);

    if (rows.length === 0) {
      req.flash('error', 'Username atau password salah.');
      return res.redirect('/login');
    }

    const user = rows[0];
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      req.flash('error', 'Username atau password salah.');
      return res.redirect('/login');
    }

    // Simpan session
    req.session.userId = user.id;
    req.session.role = user.role;

    switch (user.role) {
      case 'siswa':
        res.redirect('/siswa/dashboard');
        break;
      case 'guru':
        res.redirect('/guru/dashboard');
        break;
      case 'juru_kunci':
        res.redirect('/juru-kunci/dashboard');
        break;
      default:
        res.redirect('/');
    }
  } catch (err) {
    console.error(err);
    req.flash('error', 'Terjadi kesalahan server.');
    res.redirect('/login');
  }
};

exports.getRegister = (req, res) => {
  res.render('auth/register', { title: 'Daftar', layout: 'layouts/auth' });
};

exports.postRegister = async (req, res) => {
  let { nama, username, password, unit } = req.body;

  if (!nama || !username || !password) {
    req.flash('error', 'Nama, username, dan password harus diisi.');
    return res.redirect('/register');
  }

  if (nama.length < 3 || nama.length > 100) {
    req.flash('error', 'Nama harus antara 3 hingga 100 karakter.');
    return res.redirect('/register');
  }

  if (username.length < 3 || username.length > 50) {
    req.flash('error', 'Username harus antara 3 hingga 50 karakter.');
    return res.redirect('/register');
  }

  if (password.length < 6) {
    req.flash('error', 'Password minimal 6 karakter.');
    return res.redirect('/register');
  }

  if (!/[a-zA-Z]/.test(nama)) {
    req.flash('error', 'Nama harus mengandung setidaknya satu huruf.');
    return res.redirect('/register');
  }

  nama = nama.trim();
  username = username.trim();
  if (unit) {
    unit = unit.trim();
  }

  try {
    const [existingUsers] = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
    if (existingUsers.length > 0) {
      req.flash('error', 'Username sudah digunakan.');
      return res.redirect('/register');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.execute(
      'INSERT INTO users (nama, username, password, role, unit) VALUES (?, ?, ?, ?, ?)',
      [nama, username, hashedPassword, 'siswa', unit || null]
    );

    req.flash('success', 'Akun berhasil dibuat. Silakan login.');
    res.redirect('/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Terjadi kesalahan saat mendaftar. Silakan coba lagi.');
    res.redirect('/register');
  }
};

exports.logout = (req, res) => {
  req.flash('info', 'Anda telah logout.');

  req.session.destroy((err) => {
    if (err) {
      console.error(err);
      return res.redirect('/login');
    }
    res.redirect('/login');
  });
};