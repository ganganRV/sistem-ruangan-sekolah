// routes/guru.js
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const guruController = require('../controllers/guruController');

router.use(auth, role(['guru']));

router.get('/dashboard', guruController.getDashboard);

router.get('/approve', guruController.getApprovalList);
router.post('/approve/:id/setuju', guruController.approvePeminjaman);
router.post('/approve/:id/tolak', guruController.tolakPeminjaman);

router.get('/jadwal', guruController.getJadwalUmum);

router.get('/kunci', guruController.getStatusKunci);

module.exports = router;