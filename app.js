require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const flash = require('connect-flash');
const ejsLayouts = require('express-ejs-layouts');

const db = require('./helpers/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware dasar
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Session & Flash
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false }
}));

app.use(flash());

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(ejsLayouts);
app.set('layout', 'layouts/main');

// Middleware global untuk flash message & user
app.use(async (req, res, next) => {
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.info = req.flash('info');

  // Set user ke res.locals agar bisa diakses di semua view termasuk partial
  if (req.session.userId) {
    try {
      const [rows] = await db.execute('SELECT id, nama, username, role, unit FROM users WHERE id = ?', [req.session.userId]);
      if (rows.length > 0) {
        res.locals.user = rows[0];
        req.user = rows[0]; // agar bisa digunakan di middleware auth
      } else {
        res.locals.user = null;
        // Opsional: hapus session jika user tidak ditemukan
        // req.session.destroy();
      }
    } catch (err) {
      console.error(err);
      res.locals.user = null;
    }
  } else {
    res.locals.user = null;
  }

  next();
});

const peminjamanController = require('./controllers/peminjamanController');

// Routes
const authRoutes = require('./routes/auth');
const siswaRoutes = require('./routes/siswa');
const guruRoutes = require('./routes/guru');
const juruKunciRoutes = require('./routes/juruKunci');
const calendarRoutes = require('./routes/calendar');

app.use('/', authRoutes);
app.use('/siswa', siswaRoutes);
app.use('/guru', guruRoutes);
app.use('/juru-kunci', juruKunciRoutes);
app.use('/calendar', calendarRoutes);

// 404 Handler
//app.use((req, res) => {
  //res.status(404).render('partials/404', { title: 'Halaman Tidak Ditemukan' });
//});

// Error Handler (optional, tapi bagus untuk portofolio)
//app.use((err, req, res, next) => {
  //console.error(err.stack);
  //res.status(500).render('partials/500', { title: 'Server Error' });
//});

app.listen(PORT, () => {
  console.log(`✅ Server berjalan di http://localhost:${PORT}`);
});