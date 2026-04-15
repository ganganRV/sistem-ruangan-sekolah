// routes/siswa.js
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const satuPeminjamanAktif = require('../middlewares/satuPeminjamanAktif');
const siswaController = require('../controllers/siswaController');

router.use(auth, role(['siswa']));

router.get('/dashboard', siswaController.getDashboard);

router.get('/pinjam', satuPeminjamanAktif, siswaController.getFormPinjam);
router.post('/pinjam', satuPeminjamanAktif, siswaController.postFormPinjam);

router.get('/jadwal', siswaController.getJadwal);

router.post('/pinjam/:id/batal', siswaController.batalPeminjaman);

module.exports = router;