const AppError = require("./AppError");

function handleControllerError(res, error, contextLabel) {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      message: error.message,
    });
  }

  console.error(`${contextLabel} error:`, error.message);
  return res.status(500).json({
    message: "Internal server error",
  });
}

module.exports = { handleControllerError };
