  require('dotenv').config();
const app = require('./app');
const pool = require('./config/dbConfig');

const PORT = process.env.PORT || 3050;

console.log('ENV CHECK:', {
  DB_USER: process.env.DB_USER,
  DB_NAME: process.env.DB_NAME,
  DB_HOST: process.env.DB_HOST
});

// console.log("CLOUD_NAME:", process.env.CLOUD_NAME);
// console.log("API_KEY:", process.env.API_KEY);
// console.log("API_SECRET:", process.env.API_SECRET);



(async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ MySQL Connected');
    connection.release();

    app.listen(PORT,"0.0.0.0", () => {
      console.log(`🚀 Cloudynest Backend running on http://localhost:${PORT}`);
    });

  } catch (err) {
    console.error('❌ Error connecting to MySQL:', err.message);
    process.exit(1);
  }
})();
