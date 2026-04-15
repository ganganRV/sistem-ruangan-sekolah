
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const calendarController = require('../controllers/calendarController');

// Semua route di sini butuh login
router.use(auth);

router.get('/', calendarController.getMonthView);
router.get('/day', calendarController.getDayView);
router.get('/week', calendarController.getWeekView);
router.get('/month', calendarController.getMonthView);

module.exports = router;