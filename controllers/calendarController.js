// controllers/calendarController.js
const db = require('../helpers/db');
const dayjs = require('dayjs');
const isSameOrBefore = require('dayjs/plugin/isSameOrBefore');
dayjs.extend(isSameOrBefore);

exports.getDayView = async (req, res) => {
  try {
    const date = req.query.date || dayjs().format('YYYY-MM-DD');
    const [peminjaman] = await db.execute(`
      SELECT p.*, r.nama_ruangan, u.nama as pengaju, u.unit
      FROM peminjaman p
      JOIN ruangan r ON p.ruangan_id = r.id
      JOIN users u ON p.user_id = u.id
      WHERE p.tanggal = ? AND p.status IN ('disetujui', 'menunggu')
      ORDER BY p.jam_mulai ASC
    `, [date]);

    res.render('calendar/day', {
      title: 'Calendar - Day View',
      date: date,
      peminjaman: peminjaman,
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal memuat calendar.');
    res.redirect('/');
  }
};

exports.getWeekView = async (req, res) => {
  try {
    const startOfWeek = req.query.start || dayjs().startOf('week').format('YYYY-MM-DD');
    const endOfWeek = dayjs(startOfWeek).add(6, 'days').format('YYYY-MM-DD');

    const [peminjaman] = await db.execute(`
      SELECT p.*, r.nama_ruangan, u.nama as pengaju, u.unit
      FROM peminjaman p
      JOIN ruangan r ON p.ruangan_id = r.id
      JOIN users u ON p.user_id = u.id
      WHERE p.tanggal BETWEEN ? AND ? AND p.status IN ('disetujui', 'menunggu')
      ORDER BY p.tanggal ASC, p.jam_mulai ASC
    `, [startOfWeek, endOfWeek]);

    const days = [];
    for (let i = 0; i < 7; i++) {
      days.push(dayjs(startOfWeek).add(i, 'day').format('YYYY-MM-DD'));
    }

    res.render('calendar/week', {
      title: 'Calendar - Week View',
      startOfWeek: startOfWeek,
      endOfWeek: endOfWeek,
      days: days,
      peminjaman: peminjaman,
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal memuat calendar.');
    res.redirect('/');
  }
};

exports.getMonthView = async (req, res) => {
  try {
    const month = req.query.month || dayjs().format('YYYY-MM');
    const startDate = `${month}-01`;
    const endDate = dayjs(startDate).endOf('month').format('YYYY-MM-DD');

    const [peminjaman] = await db.execute(`
      SELECT p.*, r.nama_ruangan, u.nama as pengaju, u.unit
      FROM peminjaman p
      JOIN ruangan r ON p.ruangan_id = r.id
      JOIN users u ON p.user_id = u.id
      WHERE p.tanggal BETWEEN ? AND ? AND p.status IN ('disetujui', 'menunggu')
      ORDER BY p.tanggal ASC, p.jam_mulai ASC
    `, [startDate, endDate]);

    const weeks = [];
    let currentStart = dayjs(startDate).startOf('week');

    while (currentStart.isSameOrBefore(endDate, 'day')) {
      const week = [];
      for (let i = 0; i < 7; i++) {
        const day = currentStart.add(1, 'day');
        week.push({
          date: day.format('YYYY-MM-DD'),
          isCurrentMonth: day.month() === dayjs(startDate).month(),
        });
      }
      weeks.push(week);
      currentStart = currentStart.add(1, 'day').startOf('week');
    }

    res.render('calendar/month', {
      title: 'Calendar - Month View',
      month: month,
      weeks: weeks,
      peminjaman: peminjaman,
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Gagal memuat calendar.');
    res.redirect('/');
  }
};