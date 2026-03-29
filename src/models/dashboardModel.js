const pool = require('../config/dbConfig');

const getTotalEmployees = async () => {
    const sql = `SELECT COUNT(*) AS employee_count FROM users;`;

    const [rows] = await pool.execute(sql);
    return rows[0].employee_count;
};


module.exports = {
    getTotalEmployees
}