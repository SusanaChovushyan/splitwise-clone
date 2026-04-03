function getEnv(name, fallback) {
  const value = process.env[name];
  if (value === undefined || value === null || value === "") return fallback;
  return value;
}

const PORT = Number(getEnv("PORT", 3000));
const JWT_SECRET = getEnv("JWT_SECRET", "dev_change_me");
const CORS_ORIGIN = getEnv("CORS_ORIGIN", "http://localhost:3000");

module.exports = {
  PORT,
  JWT_SECRET,
  CORS_ORIGIN,
};

