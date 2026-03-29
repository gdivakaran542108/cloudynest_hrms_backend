const pool = require('../config/dbConfig');
const QRCode = require("qrcode");

// Create full employee with transaction Starts

const createEmployeeBasicInfoModel = async (data, created_by) => {

    const connection = await pool.getConnection();

    try {
        console.log(data);

        await connection.beginTransaction();

        const user = data;

        // 🔥 1. Generate employee code
        const employeeCode = await generateEmployeeCode(
            connection,
            user.company_id,
            user.employment_type_id
        );

        // 🔥 2. Insert into users

        const userQuery = `
            INSERT INTO users (
                employee_code,
                emp_first_name,
                emp_last_name,
                emp_nick_name,
                emp_email,
                emp_phone,
                password_hash,
                work_phone,
                emp_dob,
                emp_mother_tongue,
                emp_blood_group,
                company_id,
                delivery_centre_id,
                department_id,
                designation_id,
                manager_id,
                employment_type_id,
                referral_person_id,
                work_mode_id,
                user_status,
                emp_gender,
                emp_marital_status,
                source_of_hire,
                emp_experience_years,
                emp_joining_date,
                emp_probation_end_date,
                emergency_contact_name,
                emergency_contact_phone,
                emergency_contact_relation,
                social_link,
                payroll_frequency,
                created_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const userValue = [
            employeeCode,
            user.first_name,
            user.last_name,
            user.nick_name || null,
            user.email,
            user.phone,
            user.password_hash,
            user.work_phone || null,
            user.dob || null,
            user.mother_tongue || null,
            user.blood_group || null,
            user.company_id,
            user.delivery_centre_id || null,
            user.department_id || null,
            user.designation_id || null,
            user.manager_id || null,
            user.employment_type_id,
            user.referral_person_id || null,
            user.work_mode_id,
            10,
            user.gender,
            user.marital_status,
            user.source_of_hire,
            user.experience_years || 0,
            user.joining_date,
            user.probation_end_date || null,
            user.emergency_contact_name || null,
            user.emergency_contact_phone || null,
            user.emergency_contact_relation || null,
            user.social_link || null,
            user.payroll_frequency || "MONTHLY",
            created_by
        ];

        const [userResult] = await connection.execute(userQuery, userValue);

        const employee_id = userResult.insertId;

        const shiftSql = `
    INSERT INTO user_shift_link 
    (employee_id, shift_id, effective_from, effective_to, assigned_by) 
    VALUES (?, ?, ?, ?, ?)
`;

        await connection.execute(shiftSql, [
            employee_id,
            user.shift_id || null,
            user.effective_from,
            user.effective_to || null,
            created_by
        ]);

        const qrValue = employeeCode; // what QR contains

        const qrBase64 = await QRCode.toDataURL(qrValue);

        await connection.execute(`
    INSERT INTO employee_qr_codes 
    (employee_id, qr_value, generated_at)
    VALUES (?, ?, NOW())
`, [employee_id, qrBase64]);

        // ✅ COMMIT (only if everything success)
        await connection.commit();

        return userResult.insertId;

    } catch (error) {
        // ❌ ROLLBACK (counter also rollback)
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

const checkEmailOrPhoneExists = async (email, phone) => {
    const [rows] = await pool.execute(
        `
        SELECT emp_email, emp_phone 
        FROM users 
        WHERE emp_email = ? OR emp_phone = ?
        LIMIT 1
        `,
        [email, phone]
    );

    return rows[0] || null;
};

const updateEmployeePhotoModel = async (employeeId, logoUrl, fileKey) => {

    const sql = `
        UPDATE users
        SET profile_image_url = ?, 
            profile_image_file_key = ?
        WHERE id = ?
    `;


    const [result] = await pool.execute(sql, [
        logoUrl ?? null,
        fileKey ?? null,
        employeeId
    ]);

    return result.affectedRows > 0;
}

const generateEmployeeCode = async (connection, company_id, employment_type_id) => {

    const sql = `
        SELECT 
            ecc.last_sequence_number,
            et.code_length,
            et.code_prefix,
            c.employee_prefix
        FROM employee_code_counter ecc
        JOIN employment_type et 
            ON ecc.employment_type_id = et.id
        JOIN companies c
            ON c.id = ecc.company_id
        WHERE ecc.company_id = ?
        AND ecc.employment_type_id = ?
        FOR UPDATE
    `

    const [rows] = await pool.execute(sql, [company_id, employment_type_id]);

    if (rows.length === 0) {
        throw new Error("Counter not found for this company + employment type");
    }

    const {
        last_sequence_number,
        code_length,
        code_prefix,
        employee_prefix
    } = rows[0];

    const nextNumber = last_sequence_number + 1;
    const padded = String(nextNumber).padStart(code_length, "0");

    let employeeCode = employee_prefix;

    if (code_prefix) {
        employeeCode += code_prefix;
    }

    employeeCode += padded;

    // 🔥 update inside SAME transaction
    await connection.execute(`
        UPDATE employee_code_counter
        SET last_sequence_number = ?
        WHERE company_id = ?
        AND employment_type_id = ?
    `, [nextNumber, company_id, employment_type_id]);

    return employeeCode;
};

const createEmployeeAddressModel = async (address, employeeId) => {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        let presentAddressId = null;
        let permanentAddressId = null;

        // 🔹 PRESENT ADDRESS
        if (address.presentAddress) {
            const addr = address.presentAddress;

            const [result] = await connection.execute(`
                INSERT INTO employee_address (
                    employee_id, address_type, address_line, area, city, state, country, pincode
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                employeeId,
                "PRESENT",
                addr.address,
                addr.area,
                addr.city,
                addr.state,
                addr.country,
                addr.pincode
            ]);

            presentAddressId = result.insertId;
        }

        // 🔹 PERMANENT ADDRESS
        if (address.permanentAddress) {
            const addr = address.permanentAddress;

            const [result] = await connection.execute(`
                INSERT INTO employee_address (
                    employee_id, address_type, address_line, area, city, state, country, pincode
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                employeeId,
                "PERMANENT",
                addr.address,
                addr.area,
                addr.city,
                addr.state,
                addr.country,
                addr.pincode
            ]);

            permanentAddressId = result.insertId;
        }

        // ✅ COMMIT if everything succeeds
        await connection.commit();

        return {
            presentAddressId,
            permanentAddressId
        };

    } catch (error) {
        // ❌ ROLLBACK if anything fails
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const checkAddressDuplicateModel = async (employeeId, addressType) => {
    const [rows] = await pool.execute(`
        SELECT id 
        FROM employee_address 
        WHERE employee_id = ? AND address_type = ?
        LIMIT 1
    `, [employeeId, addressType]);

    return rows.length > 0;
};

const createAccountsDetailsModel = async (employeeId, account_holder_name, account_number, ifsc_code, bank_name, created_by) => {
    const sql = `
    INSERT INTO user_bank_details (
                    user_id, account_holder_name, account_number, ifsc_code, bank_name, created_by
                ) VALUES (?, ?, ?, ?, ?, ?)
    `

    const [result] = await pool.execute(sql, [employeeId, account_holder_name, account_number, ifsc_code, bank_name, created_by]);

    return result.insertId;
}

const checkAccountDetailModel = async (employeeId) => {
    const sql = `
        SELECT user_id 
        FROM user_bank_details 
        WHERE user_id = ? 
        LIMIT 1;
    `;

    const [rows] = await pool.execute(sql, [employeeId]);

    return rows.length > 0;
};

const createEmployeeStatutoryModel = async (employeeId, s) => {
    const sql = `
        INSERT INTO employee_statutory_details (
            employee_id,
            aadhaar_number,
            pan_number,
            uan_number,
            pf_number,
            esi_number,
            pf_applicable,
            esi_applicable,
            professional_tax_applicable,
            gratuity_applicable,
            tds_applicable
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        employeeId,
        s.aadhaar_number || null,
        s.pan_number || null,
        s.uan_number || null,
        s.pf_number || null,
        s.esi_number || null,
        s.pf_applicable ?? false,
        s.esi_applicable ?? false,
        s.professional_tax_applicable ?? false,
        s.gratuity_applicable ?? false,
        s.tds_applicable ?? false
    ];

    const [result] = await pool.execute(sql, values);

    return result.insertId;
};

const checkStatutoryExists = async (employeeId) => {
    const [rows] = await pool.execute(
        `SELECT id FROM employee_statutory_details WHERE employee_id = ? LIMIT 1`,
        [employeeId]
    );

    return rows.length > 0;
};

const insertUserDocumentModel = async ({
    employee_id,
    document_type,
    file_url,
    file_key,
    uploaded_by
}) => {
    try {
        const [result] = await pool.execute(
            `
      INSERT INTO user_document 
      (employee_id, document_type, file_url, file_key, uploaded_by)
      VALUES (?, ?, ?, ?, ?)
      `,
            [employee_id, document_type, file_url, file_key, uploaded_by]
        );

        return result;

    } catch (error) {
        console.error("Insert User Document Model Error:", error);
        throw error;
    }
};

const getUserDocumentByType = async (employee_id, document_type) => {
    const [rows] = await pool.execute(
        `SELECT * FROM user_document WHERE employee_id = ? AND document_type = ?`,
        [employee_id, document_type]
    );

    return rows[0] || null;
};

const updateEmployeeStatus = async (employeeId, user_status) => {
    const query = `
        UPDATE users 
        SET user_status = ? 
        WHERE id = ?
    `;

    const updatedId = await pool.execute(query, [user_status, employeeId]);

    return updatedId.affectedRows;
};

// Create full employee with transaction Ends

// Get API Starts

const getEmployeesListModel = async (page = 1, limit = 10, search = "") => {

    page = parseInt(page);
    limit = parseInt(limit);

    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = 10;

    const offset = (page - 1) * limit;

    let whereClause = `WHERE u.role_id != 1 AND u.user_status != 9`;
    let searchCondition = "";

    if (search) {
        searchCondition = `
        AND (
            u.emp_first_name LIKE '%${search}%'
            OR u.emp_last_name LIKE '%${search}%'
            OR u.employee_code LIKE '%${search}%'
            OR u.emp_phone LIKE '%${search}%'
            OR c.company_name LIKE '%${search}%'
            OR CONCAT(d.area, ', ', d.city) LIKE '%${search}%'
            OR dep.department_name LIKE '%${search}%'
            OR des.designation_title LIKE '%${search}%'
        )
    `;
    }

    const sql = `
        SELECT 
            u.id as employee_id,
            u.employee_code,
            CONCAT(u.emp_first_name, ' ', u.emp_last_name) AS emp_name,
            u.emp_email, 
            u.profile_image_url AS profile_img,
            u.emp_gender,
            u.emp_phone,
             c.company_name,
    concat(d.area ,', ', d.city) as location,
            es.employee_status AS emp_status,
            r.role_name,
            dep.department_name AS department, 
            des.designation_title AS designation,
            lvl.level_name,
            typ.employment_type

        FROM users AS u

INNER JOIN companies as c
on c.id = u.company_id

INNER JOIN delivery_centres as d
on d.id = u.delivery_centre_id

        INNER JOIN employee_status AS es
            ON es.id = u.user_status

        INNER JOIN department AS dep
            ON u.department_id = dep.id

        INNER JOIN designation AS des
            ON u.designation_id = des.id

        INNER JOIN designation_level AS lvl
            ON lvl.level_order = des.designation_level_id

        INNER JOIN employment_type AS typ
            ON typ.id = u.employment_type_id

        INNER JOIN roles AS r
            ON r.id = u.role_id 

        ${whereClause}
        ${searchCondition}

        ORDER BY u.id DESC
        LIMIT ${offset}, ${limit};
    `;

    const [rows] = await pool.execute(sql);

    // ✅ total count query (same filter)
    const [[{ total }]] = await pool.query(`
    SELECT COUNT(*) as total
    FROM users AS u

    INNER JOIN companies as c
        ON c.id = u.company_id

    INNER JOIN delivery_centres as d
        ON d.id = u.delivery_centre_id

    INNER JOIN department AS dep
        ON u.department_id = dep.id

    INNER JOIN designation AS des
        ON u.designation_id = des.id

    ${whereClause}
    ${searchCondition}
`);

    return {
        data: rows,
        pagination: {
            total,
            page,
            limit
        }
    };
};

const getLocationListwithComModel = async (id) => {
    const sql = `
        SELECT 
            c.id AS company_id,
            c.company_name,
            c.company_code,
            c.industry_type,
            d.id AS location_id,
            d.address,
            d.area,
            d.city,
            d.state,
            d.country,
            d.pincode
        FROM companies c
        INNER JOIN delivery_centres d
            ON c.id = d.company_id
        WHERE d.is_active = 1 AND d.company_id = ?
        ORDER BY c.id DESC;
    `;

    const [rows] = await pool.execute(sql, [id]);

    const locations = rows.map((row) => {
        const locationName = [
            row.address,
            row.area,
            row.city,
            row.state,
            row.country,
            row.pincode
        ]
            .filter(Boolean)
            .join(", ");

        return {
            location_id: row.location_id,
            location_name: locationName
        };
    });

    return locations;
};


const getCompaniesWithDepModel = async () => {
    const sql = `
        SELECT DISTINCT 
    c.id,
    c.company_name,
    c.company_code,
    c.industry_type
FROM companies c
INNER JOIN designation des 
    ON des.company_id = c.id

INNER JOIN delivery_centres as loc
ON loc.company_id = c.id
WHERE c.is_active = 1 
AND c.id != 1
ORDER BY c.id ASC;
    `;

    const [rows] = await pool.execute(sql);

    const companyMap = new Map();

    for (const row of rows) {
        if (!companyMap.has(row.id)) {
            companyMap.set(row.id, {
                id: row.id,
                company_name: row.company_name,
                company_code: row.company_code,
                industry_type: row.industry_type
            });
        }
    }

    return Array.from(companyMap.values());
}


const getDepartmentWithDesModel = async (id) => {
    const sql = `
    SELECT DISTINCT 
    d.id as department_id,d.department_name
FROM department as d
INNER JOIN designation des 
    ON des.department_id = d.id
WHERE des.company_id = ? AND d.is_active = 1 AND des.is_active = 1
ORDER BY d.id ASC;
    `

    const [rows] = await pool.execute(sql, [id]);

    return rows;
}

const getDesignationWithLevModel = async (id) => {
    const sql = `
SELECT 
    des.id AS designation_id,
    des.designation_title,
    lev.level_name
FROM designation AS des
INNER JOIN designation_level lev
    ON lev.id = des.designation_level_id
WHERE des.is_active = 1 
    AND des.department_id = ?
ORDER BY des.designation_level_id ASC;
    `
    const [rows] = await pool.execute(sql, [id]);

    return rows;
}

const getReferalUsersModel = async () => {
    const sql = `
    select id, employee_code from users 
where user_status = 1 AND is_system_admin != 1 AND role_id != 1; 
    `

    const [users] = await pool.execute(sql);

    return users
}

// Get API Ends

// Update Employee Starts

// get employee details starts

const getEmployeeDetailsModel = async (id) => {
    const sql = `
    select u.id as employee_id,
u.employee_code,
u.emp_first_name,
u.profile_image_url,
u.profile_image_file_key,
u.emp_last_name,
u.emp_nick_name,
u.emp_email,
u.emp_phone,
u.work_phone,
u.emp_dob,
u.emp_mother_tongue,
u.emp_blood_group,
u.company_id,
u.delivery_centre_id,
u.department_id,
u.designation_id,
u.manager_id,
u.employment_type_id,
u.referral_person_id,
u.work_mode_id,
u.user_status,
u.emp_gender,
u.emp_marital_status,
u.source_of_hire,
u.emp_experience_years,
u.emp_joining_date,
u.emp_probation_end_date,
u.emergency_contact_name,
u.emergency_contact_phone,
u.emergency_contact_relation,
u.social_link,
u.payroll_frequency,
q.qr_value,
shift.shift_id,
shift.effective_from,
shift.effective_to
from users u
inner join employee_qr_codes as q
on u.id = q.employee_id
inner join user_shift_link as shift 
on shift.employee_id = u.id
where u.id = ?;
    `

    const [result] = await pool.execute(sql, [id]);

    return result[0];
}

const getEmployeeAddressModel = async (id) => {

    const sql = `
    SELECT address_type, address_line, area, city, state, country, pincode 
    FROM employee_address 
    WHERE employee_id = ?;
    `;

    const [rows] = await pool.execute(sql, [id]);

    // ✅ FIX 1
    if (rows.length === 0) {
        return null;
    }

    const result = {
        presentAddress: null,
        permanentAddress: null
    };

    rows.forEach((item) => {
        const formatted = {
            address: item.address_line || null,
            area: item.area || null,
            city: item.city || null,
            state: item.state || null,
            country: item.country || null,
            pincode: item.pincode || null
        };

        if (item.address_type === "PRESENT") {
            result.presentAddress = formatted;
        }

        if (item.address_type === "PERMANENT") {
            result.permanentAddress = formatted;
        }
    });

    return result;
};


const getEmployeeAccountModel = async (id) => {
    const sql = `
    select account_holder_name, account_number, ifsc_code, bank_name from user_bank_details where user_id = ?;
    `

    const [rows] = await pool.execute(sql, [id]);

    return rows[0];
}


const getEmployeeStatutoryModel = async (id) => {

    const sql = `
    select aadhaar_number,
pan_number, 
uan_number,
pf_number,
esi_number,
pf_applicable,
esi_applicable,
professional_tax_applicable,
gratuity_applicable,
tds_applicable from employee_statutory_details where employee_id = ? ;
    `

    const [rows] = await pool.execute(sql, [id]);

    return rows[0];
}

const getEmployeeDocumentModel = async (id) => {

    const sql = `
   select document_type, file_url from user_document where employee_id = ? ;
    `

    const [rows] = await pool.execute(sql, [id]);

    // ✅ FIX 1
    if (rows.length === 0) {
        return null;
    }


    // ✅ Default structure
    const result = {
        aadhaar_pdf: null,
        bank_pdf: null,
        pan_pdf: null,
        resume_pdf: null,
        relieving_pdf: null,
        experience_pdf: null,
        payslip_pdf: null,
    };

    rows.forEach((item) => {
        if (item.document_type === "aadhaar_pdf") {
            result.aadhaar_pdf = item.file_url;
        }
        if (item.document_type === "bank_pdf") {
            result.bank_pdf = item.file_url;
        }
        if (item.document_type === "pan_pdf") {
            result.pan_pdf = item.file_url;
        }
        if (item.document_type === "resume_pdf") {
            result.resume_pdf = item.file_url;
        }
        if (item.document_type === "relieving_pdf") {
            result.relieving_pdf = item.file_url;
        }
        if (item.document_type === "experience_pdf") {
            result.experience_pdf = item.file_url;
        }
        if (item.document_type === "payslip_pdf") {
            result.payslip_pdf = item.file_url;
        }
    });

    return result;
}

// get employee details endss

const updateBasicInfoModel = async (employeeId, empData, updated_by) => {
    const fields = [];
    const values = [];

    const fieldMap = {
        first_name: "emp_first_name",
        last_name: "emp_last_name",
        nick_name: "emp_nick_name",
        email: "emp_email",
        phone: "emp_phone",
        dob: "emp_dob",
        mother_tongue: "emp_mother_tongue",
        blood_group: "emp_blood_group",
        gender: "emp_gender",
        marital_status: "emp_marital_status",
        joining_date: "emp_joining_date",
        probation_end_date: "emp_probation_end_date",
        experience_years: "emp_experience_years",

        work_phone: "work_phone",
        emergency_contact_name: "emergency_contact_name",
        emergency_contact_phone: "emergency_contact_phone",
        emergency_contact_relation: "emergency_contact_relation",
        social_link: "social_link",
        source_of_hire: "source_of_hire",
        payroll_frequency: "payroll_frequency",
    };

    Object.keys(empData).forEach((key) => {
        const dbField = fieldMap[key];

        // ❌ Skip unknown fields (important safety)
        if (!dbField) return;

        fields.push(`${dbField} = ?`);
        values.push(empData[key]);
    });

    if (fields.length === 0) return;

    values.push(updated_by);
    values.push(employeeId);

    const query = `
        UPDATE users 
        SET ${fields.join(", ")}, updated_by = ?, updated_at = NOW()
        WHERE id = ?
    `;

    return await pool.query(query, values);
};

const updateEmployeeShiftModel = async (
    employeeId,
    shift_id,
    effective_from,
    effective_to,
    updated_by
) => {
    const sql = `
        UPDATE user_shift_link
        SET 
            shift_id = COALESCE(?, shift_id),
            effective_from = COALESCE(?, effective_from),
            effective_to = COALESCE(?, effective_to),
            assigned_by = ?
        WHERE employee_id = ?
    `;

    return await pool.execute(sql, [
        shift_id || null,
        effective_from || null,
        effective_to || null,
        updated_by,
        employeeId
    ]);
};

const updateEmployeeAddressModel = async (address, employeeId) => {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        let presentAddressId = null;
        let permanentAddressId = null;

        // 🔍 Helper to check existing
        const checkExisting = async (type) => {
            const [rows] = await connection.execute(
                `SELECT id FROM employee_address 
                 WHERE employee_id = ? AND address_type = ? LIMIT 1`,
                [employeeId, type]
            );
            return rows[0] || null;
        };

        // ================= PRESENT =================
        if (address.presentAddress) {
            const addr = address.presentAddress;
            const existing = await checkExisting("PRESENT");

            if (existing) {
                // 🔥 UPDATE
                await connection.execute(`
                    UPDATE employee_address
                    SET address_line = ?, area = ?, city = ?, state = ?, country = ?, pincode = ?
                    WHERE id = ?
                `, [
                    addr.address,
                    addr.area,
                    addr.city,
                    addr.state,
                    addr.country,
                    addr.pincode,
                    existing.id
                ]);

                presentAddressId = existing.id;

            } else {
                // 🔥 INSERT
                const [result] = await connection.execute(`
                    INSERT INTO employee_address (
                        employee_id, address_type, address_line, area, city, state, country, pincode
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    employeeId,
                    "PRESENT",
                    addr.address,
                    addr.area,
                    addr.city,
                    addr.state,
                    addr.country,
                    addr.pincode
                ]);

                presentAddressId = result.insertId;
            }
        }

        // ================= PERMANENT =================
        if (address.permanentAddress) {
            const addr = address.permanentAddress;
            const existing = await checkExisting("PERMANENT");

            if (existing) {
                // 🔥 UPDATE
                await connection.execute(`
                    UPDATE employee_address
                    SET address_line = ?, area = ?, city = ?, state = ?, country = ?, pincode = ?
                    WHERE id = ?
                `, [
                    addr.address,
                    addr.area,
                    addr.city,
                    addr.state,
                    addr.country,
                    addr.pincode,
                    existing.id
                ]);

                permanentAddressId = existing.id;

            } else {
                // 🔥 INSERT
                const [result] = await connection.execute(`
                    INSERT INTO employee_address (
                        employee_id, address_type, address_line, area, city, state, country, pincode
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    employeeId,
                    "PERMANENT",
                    addr.address,
                    addr.area,
                    addr.city,
                    addr.state,
                    addr.country,
                    addr.pincode
                ]);

                permanentAddressId = result.insertId;
            }
        }

        await connection.commit();

        return {
            presentAddressId,
            permanentAddressId
        };

    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};


const updateAccountsDetailsModel = async (employeeData, userId) => {
    try {
        const allowedFields = [
            "account_holder_name",
            "account_number",
            "ifsc_code",
            "bank_name"
        ];

        const fields = [];
        const values = [];

        // ✅ Only allow specific fields (security fix)
        for (let key of allowedFields) {
            if (employeeData[key] !== undefined) {
                fields.push(`${key} = ?`);
                values.push(employeeData[key] ?? null);
            }
        }

        // ❌ No fields to update
        if (fields.length === 0) {
            return false;
        }

        const sql = `
            UPDATE user_bank_details
            SET ${fields.join(", ")}
            WHERE user_id = ?
        `;

        values.push(userId);

        const [result] = await pool.execute(sql, values);

        // ✅ Return clean boolean
        return result.affectedRows > 0;

    } catch (error) {
        console.error("Model Error (updateAccountsDetails):", error);
        throw error; // let controller handle it
    }
};


const updateEmployeeStatutoryModel = async (employeeId, statutoryData) => {
    try {
        const allowedFields = [
            "aadhaar_number",
            "pan_number",
            "uan_number",
            "pf_number",
            "esi_number",
            "pf_applicable",
            "esi_applicable",
            "professional_tax_applicable",
            "gratuity_applicable",
            "tds_applicable"
        ];

        const fields = [];
        const values = [];

        // ✅ Only update fields that are sent
        for (let key of allowedFields) {
            if (statutoryData[key] !== undefined) {
                fields.push(`${key} = ?`);
                values.push(statutoryData[key] ?? null);
            }
        }

        // ❌ No fields to update
        if (fields.length === 0) {
            return false;
        }

        const sql = `
            UPDATE employee_statutory_details
            SET ${fields.join(", ")}
            WHERE employee_id = ?
        `;

        values.push(employeeId);

        const [result] = await pool.execute(sql, values);

        return result.affectedRows > 0;

    } catch (error) {
        console.error("Model Error (updateEmployeeStatutory):", error);
        throw error;
    }
};

const updateUserDocumentModel = async ({
    employee_id,
    document_type,
    file_url,
    file_key,
    uploaded_by
}) => {
    try {
        const [result] = await pool.execute(
            `
            UPDATE user_document
            SET file_url = ?, file_key = ?, uploaded_by = ?
            WHERE employee_id = ? AND document_type = ?
            `,
            [file_url, file_key, uploaded_by, employee_id, document_type]
        );

        return result.affectedRows > 0;

    } catch (error) {
        console.error("Update User Document Model Error:", error);
        throw error;
    }
};

// Update Employee Ends

module.exports = {
    updateEmployeePhotoModel,
    createEmployeeBasicInfoModel,
    createEmployeeAddressModel,
    checkAddressDuplicateModel,
    checkEmailOrPhoneExists,
    createAccountsDetailsModel,
    checkAccountDetailModel,
    createEmployeeStatutoryModel,
    checkStatutoryExists,
    insertUserDocumentModel,
    getUserDocumentByType,
    getEmployeesListModel,
    getLocationListwithComModel,
    getCompaniesWithDepModel,
    getDepartmentWithDesModel,
    getDesignationWithLevModel,
    getReferalUsersModel,
    updateEmployeeStatus,
    getEmployeeDetailsModel,
    getEmployeeAddressModel,
    getEmployeeAccountModel,
    getEmployeeStatutoryModel,
    getEmployeeDocumentModel,
    updateBasicInfoModel,
    updateEmployeeShiftModel,
    updateEmployeeAddressModel,
    updateAccountsDetailsModel,
    updateEmployeeStatutoryModel,
    updateUserDocumentModel
};