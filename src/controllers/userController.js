const { getCurrentUserById } = require("../models/userModel");

const getCurrentUserController = async (req, res) => {
    try {
        const userID = req.user.userId;

        const getUser = await getCurrentUserById(userID)

        if (!getUser) return res.error('User not found', 404);

        return res.success({
            id: getUser.id,
            employeeCode: getUser.employee_code,
            name: getUser.emp_first_name,
            email: getUser.emp_email,
            gender: getUser.emp_gender,
            role: getUser.role_name,
            profileImage: getUser.profile_image
        }, 'User fetched successfully');


    } catch (err) {
        console.log(err, 'Error fetching current user');
        return res.error('Internal Server Error', 500);
    }
}

module.exports = {
    getCurrentUserController
}