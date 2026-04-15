module.exports = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(403).send('Akses ditolak: Belum login.');
    }

    if (!Array.isArray(allowedRoles)) {
      allowedRoles = [allowedRoles];
    }

    if (!allowedRoles.includes(req.user.role)) {
      req.flash('error', 'Anda tidak memiliki akses ke halaman ini.');
      return res.redirect('/');
    }

    next();
  };
};