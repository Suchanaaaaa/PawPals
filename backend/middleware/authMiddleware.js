
const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
  const token = req.cookies?.accessToken;

  if (!token) {
    return res.status(401).json({
      message: 'Authentication required'
    });
  }

  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured');
    }

    const verified = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: verified.id,
      role: verified.role
    };

    next();
  } catch (err) {
    return res.status(401).json({
      message: 'Invalid or expired session'
    });
  }
};
