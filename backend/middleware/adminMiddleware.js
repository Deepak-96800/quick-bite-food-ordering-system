
const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.is_admin !== true) {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin privileges required.",
    });
  }

  next();
};

module.exports = adminMiddleware;
