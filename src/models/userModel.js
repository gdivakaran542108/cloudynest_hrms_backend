const pool = require('../config/dbConfig');

const getCurrentUserById = async (userId) => {
    const sql = `select u.id, u.employee_code, u.emp_first_name, u.emp_email,u.emp_gender, r.role_name, u.profile_image_url as profile_image from users as u
    inner join roles as r
    on u.role_id = r.id where u.id = ?
    limit 1;`;

    const [rows] = await pool.execute(sql, [userId]);

    return rows[0];
}

module.exports = {
    getCurrentUserById
}