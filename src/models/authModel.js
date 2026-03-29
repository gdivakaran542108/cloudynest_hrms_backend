const pool = require('../config/dbConfig');

const findUserForLogin = async (email) => {
  const sql = `
    SELECT 
      u.id,
      r. role_name,
      u.employee_code,
      u.emp_email,
      u.password_hash,
      u.is_system_admin,
      es.employee_status
    FROM users u
    INNER JOIN employee_status   es 
      ON u.user_status = es.id
    INNER JOIN roles as r
      ON u.role_id = r.id    
    WHERE u.emp_email = ?
    LIMIT 1
  `;

  const [rows] = await pool.execute(sql, [email]);
  return rows[0];
};

const findUserByEmail = async (email) => {
  const sql = `SELECT u.emp_email,u.id, es.employee_status
    FROM users as u
    INNER JOIN employee_status as es ON u.user_status = es.id
    WHERE u.emp_email = ? AND user_status
    Limit 1
    `;
  const [rows] = await pool.execute(sql, [email]);
  return rows[0];
}

const saveUserOtp = async (user_id, otp_code, expire_at) => {
  const sql = `
        INSERT INTO user_otp (user_id, otp_code, is_used, expire_at)
        VALUES (?, ?, 0, ?)
        ON DUPLICATE KEY UPDATE
        otp_code = VALUES(otp_code),
        is_used = 0,
        expire_at = VALUES(expire_at),
        created_at = CURRENT_TIMESTAMP;

  `;

  const [result] = await pool.execute(sql, [
    user_id,
    otp_code,
    expire_at
  ]);

  console.log("Inserted ID:", result.insertId);

  return result.insertId;
};

const getLastOtpForUser = async (user_id) => {

  const sql = `SELECT id, user_id, otp_code,is_used,expire_at, created_at
    FROM user_otp
    WHERE user_id = ?
    ORDER BY created_at DESC
    LIMIT 1
  `

  const [rows] = await pool.execute(sql, [user_id]);
  return rows[0];
};

const markOtpAsUsed = async (otp_id) => {
  const sql = `
    UPDATE user_otp
    SET is_used = 1
    WHERE id = ?
  `;

  const [row] = await pool.execute(sql, [otp_id]);

  console.log("Affected rows:", row.affectedRows);

  return row.affectedRows;
};

const resetPasswordModel = async (user_id, password_hash) => {
  const sql = `
    UPDATE users
    SET password_hash = ?
    WHERE id = ?
  `;

  const [result] = await pool.execute(sql, [
    password_hash,
    user_id
  ]);

  return result.affectedRows;
};

module.exports = {
  findUserForLogin,
  findUserByEmail,
  saveUserOtp,
  getLastOtpForUser,
  markOtpAsUsed,
  resetPasswordModel
};
