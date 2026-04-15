
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const kunciController = require('../controllers/kunciController');

router.use(auth, role(['juru_kunci']));

router.get('/dashboard', kunciController.getDashboard);

router.get('/kunci', kunciController.getKelolaKunci);

router.post('/kunci/:id/ambil', kunciController.updateAmbilKunci);
router.post('/kunci/:id/kembali', kunciController.updateKembaliKunci);

router.post('/kunci/:id/selesaikan-kunci', kunciController.selesaikanKunci);

module.exports = router;