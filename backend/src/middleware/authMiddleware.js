const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  const authorization = req.headers.authorization;

  if (typeof authorization !== "string") {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const bearerMatch = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!bearerMatch) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  let decoded;

  try {
    decoded = jwt.verify(bearerMatch[1], process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }

  req.user = decoded;
  return next();
};

module.exports = authMiddleware;