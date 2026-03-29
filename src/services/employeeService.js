const { pool } = require("../config/dbConfig");
const { createEmployeeBasicInfoModel, getDesignationWithLevModel } = require("../models/employeeModel");
const { generateRandomPassword, hashPassword } = require("../utils/bcrypt");



const createBasicInfoService = async (data, created_by) => {
    // 1. Generate password
    const plainPassword = generateRandomPassword();

    console.log("plainPassword", plainPassword);


    // 2. Hash password
    const hashedPassword = await hashPassword(plainPassword);

    console.log("plainPassword", hashedPassword);

    // 3. Prepare data
    const userData = {
        ...data,
        password_hash: hashedPassword

    };

    console.log("Koller Thoughts", userData);

    // 4. Save user
    const employeeId = await createEmployeeBasicInfoModel(userData, created_by);

    if (!employeeId) {
        console.log("Fail to create employee basic info");
    }

    // 5. Return password (for email/SMS)
    return {
        employeeId
    };
}

const getDesignationWithLevService = async (id) => {

    const designationList = await getDesignationWithLevModel(id);

    if (!designationList.length) return [];

    const levelOrder = ["MANAGER", "LEAD", "SENIOR", "JUNIOR"];

    // ✅ Step 1: Group by designation_title
    const grouped = {};

    for (let row of designationList) {
        const title = row.designation_title;

        if (!grouped[title]) {
            grouped[title] = [];
        }

        grouped[title].push(row);
    }

    // ✅ Step 2: Order each group by level
    const result = [];

    for (let title in grouped) {
        const group = grouped[title];

        levelOrder.forEach(level => {
            const match = group.find(
                item => item.level_name === level
            );

            if (match) {
                result.push({
                    designation_id: match.designation_id,
                    designation_title: `${level} ${title}`
                });
            }
        });
    }

    return result;
}

module.exports = {

    createBasicInfoService,
    getDesignationWithLevService,

};