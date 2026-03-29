const { getTotalEmployees } = require("../models/dashboardModel");


const getTopStats = async (req, res) => {
    try {

        const totalEmployees = await getTotalEmployees();

        return res.success({ totalEmployees }, 'Dashboard stats fetched successfully');

    } catch (err) {
        console.error(err);
        return res.error(err.message || 'Internal Server Error', 500);
    }
}

module.exports = {
    getTopStats
}