const pool = require('../config/dbConfig');


// Organisation Creation Starts

const getOrganisationDetails = async () => {
    const sql = `
        SELECT 
            id,
            organisation_name,
            org_logo_url,
            org_logo_file_key,
            org_website,
            org_email,
            org_phone,
            is_Active
        FROM organisation 
        WHERE id != 1 AND is_active = 1 
        LIMIT 1;
    `;

    const [rows] = await pool.execute(sql);
    return rows[0];
};

const createOrganisation = async (orgData) => {
    const {
        organisation_name,
        org_logo_url,
        org_logo_file_key,
        org_website,
        org_email,
        org_phone,
        is_Active
    } = orgData;

    const sql = `
        INSERT INTO organisation 
        (
            organisation_name,
            org_logo_url,
            org_logo_file_key,
            org_website,
            org_email,
            org_phone,
            is_Active
        ) 
        VALUES (?, ?, ?, ?, ?, ?, ?);
    `;

    const [result] = await pool.execute(sql, [
        organisation_name,
        org_logo_url || null,
        org_logo_file_key || null,
        org_website,
        org_email,
        org_phone,
        is_Active
    ]);

    return result.insertId;
};

const updateOrganisation = async (id, orgData) => {

    const {
        organisation_name,
        org_logo_url,
        org_logo_file_key,
        org_website,
        org_email,
        org_phone,
        is_Active
    } = orgData;

    let sql = `
        UPDATE organisation
        SET organisation_name = ?,
            org_website = ?,
            org_email = ?,
            org_phone = ?,
            is_Active = ?
    `;

    const values = [
        organisation_name,
        org_website,
        org_email,
        org_phone,
        is_Active
    ];

    // 🔥 Only update logo if new one provided
    if (org_logo_url && org_logo_file_key) {
        sql += `,
            org_logo_url = ?,
            org_logo_file_key = ?
        `;
        values.push(org_logo_url, org_logo_file_key);
    }

    sql += ` WHERE id = ?;`;
    values.push(id);

    const [result] = await pool.execute(sql, values);

    return result.affectedRows > 0;
};

// Organisation Creation Ends


// Company Creation Start

const getLastCompanyCode = async () => {
    const sql = `
    select company_code from companies order by id desc limit 1`;
    const [rows] = await pool.execute(sql);
    return rows.length ? rows[0].company_code : null;
}

const createCompany = async (companyData) => {

    const {
        organisation_id,
        company_code,
        company_name,
        company_logo_url = null,
        com_logo_file_key = null,
        company_type,
        industry_type,
        gst_number,
        pan_number,
        employee_prefix,
        reg_date,
        is_active = 2
    } = companyData;

    const sql = `
INSERT INTO companies (
    organisation_id,
    company_code,
    company_name,
    company_logo_url,
    com_logo_file_key,
    company_type,
    industry_type,
    gst_number,
    pan_number,
    employee_prefix,
    reg_date,
    is_active
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
`

    const [result] = await pool.execute(sql, [
        organisation_id,
        company_code,
        company_name,
        company_logo_url,
        com_logo_file_key,
        company_type,
        industry_type,
        gst_number,
        pan_number,
        employee_prefix,
        reg_date,
        is_active
    ]);





    return result.insertId;
}

const checkCompanyDuplicates = async ({
    company_name,
    gst_number,
    pan_number,
    employee_prefix = null,
    exclude_id = null
}) => {

    let query = `
        SELECT id, company_name, gst_number, pan_number, employee_prefix
        FROM companies
        WHERE (
            company_name = ?
            OR gst_number = ?
            OR pan_number = ?
    `;

    const params = [company_name, gst_number, pan_number];

    // ✅ Only check prefix if provided
    if (employee_prefix) {
        query += ` OR employee_prefix = ?`;
        params.push(employee_prefix);
    }

    query += ` )`;

    // ✅ Exclude current record for update
    if (exclude_id) {
        query += ` AND id != ?`;
        params.push(exclude_id);
    }

    const [rows] = await pool.execute(query, params);

    if (rows.length === 0) return null;

    const result = rows[0];

    return {
        name_match: result.company_name === company_name,
        gst_match: result.gst_number === gst_number,
        pan_match: result.pan_number === pan_number,
        prefix_match: employee_prefix
            ? result.employee_prefix === employee_prefix
            : false
    };
};

const createCompanyEmpLastDegit = async (newCompanyId) => {
    const lastDigit = 0;

    const sql = `
        INSERT INTO employee_code_counter 
        (company_id, employment_type_id, last_sequence_number) 
        VALUES 
        (?, 1, ?),
        (?, 2, ?),
        (?, 3, ?),
        (?, 4, ?)
    `;

    const values = [
        newCompanyId, lastDigit,
        newCompanyId, lastDigit,
        newCompanyId, lastDigit,
        newCompanyId, lastDigit
    ];

    const [result] = await pool.execute(sql, values);

    return result.affectedRows;
};

const updateCompany = async (companyData, id) => {

    const fields = [];
    const values = [];

    for (let key in companyData) {

        // skip undefined values
        if (companyData[key] !== undefined) {
            fields.push(`${key} = ?`);
            values.push(companyData[key] ?? null);
        }
    }

    if (fields.length === 0) {
        return false;
    }

    const sql = `
        UPDATE companies
        SET ${fields.join(", ")}
        WHERE id = ?
    `;

    values.push(id);

    const [result] = await pool.execute(sql, values);

    return result.affectedRows > 0;
};

const updateCompanyLogo = async (companyId, logoUrl, fileKey) => {

    const sql = `
        UPDATE companies
        SET company_logo_url = ?, 
            com_logo_file_key = ?
        WHERE id = ?
    `;

    const [result] = await pool.execute(sql, [
        logoUrl ?? null,
        fileKey ?? null,
        companyId
    ]);

    return result.affectedRows > 0;
};

const getCompanyById = async (id) => {

    const sql = `
        SELECT 
            id,
            organisation_id,
            company_code,
            company_name,
            company_logo_url,
            com_logo_file_key,
            company_type,
            industry_type,
            gst_number,
            pan_number,
            employee_prefix,
            reg_date,
            is_active
        FROM companies
        WHERE id = ?
        LIMIT 1
    `;

    const [rows] = await pool.execute(sql, [id]);

    return rows.length ? rows[0] : null;
};

const getCompaniesList = async (page = 1, limit = 10, search = "") => {

    page = parseInt(page);
    limit = parseInt(limit);

    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = 10;

    const offset = (page - 1) * limit;

    let whereClause = `WHERE company_code != "SYS"`;
    let searchCondition = "";

    if (search) {
        searchCondition = `
            AND (
                company_name LIKE '%${search}%'
                OR company_code LIKE '%${search}%'
                OR industry_type LIKE '%${search}%'
            )
        `;
    }

    const orderBY = `ORDER BY id ${search ? "ASC" : "DESC"}`;


    const sql = `
        SELECT 
            id,
            company_code,
            company_name,
            company_logo_url,
            company_type,
            industry_type,
            gst_number,
            reg_date,
            is_active
        FROM companies
        ${whereClause}
        ${searchCondition}
        ${orderBY}
        LIMIT ${offset}, ${limit}
    `;

    const [rows] = await pool.execute(sql);

    const [[{ total }]] = await pool.query(`
        SELECT COUNT(*) as total
        FROM companies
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



// Company Creation End

// Company Location Creation Starts

const fetchCompanyDetails = async () => {
    const sql = `
        SELECT id, company_name, company_code, industry_type 
        FROM companies 
        WHERE is_active = 1 AND id != 1
        ORDER BY id ASC;
    `;

    const [rows] = await pool.execute(sql);
    return rows;
};

const checkLocationExists = async ({
    company_id,
    address,
    area,
    city,
    pincode
}) => {

    const sql = `
        SELECT id
        FROM delivery_centres
        WHERE company_id = ?
        AND address = ?
        AND area = ?
        AND city = ?
        AND pincode = ?
        LIMIT 1
    `;

    const [rows] = await pool.execute(sql, [
        company_id,
        address,
        area,
        city,
        pincode
    ]);

    return rows.length > 0;
};

const createCompanyLocation = async (companyLocations) => {

    const { company_id, address, area, city, state, country, pincode } = companyLocations;

    const sql = `
    insert delivery_centres(company_id, address, area, city, state, country, pincode) values 
(?,?, ?, ?, ?, ?, ?);`

    const [result] = await pool.execute(sql, [company_id, address, area, city, state, country, pincode]);

    return result.insertId;

};


const CompanyLocationList = async () => {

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
        WHERE d.is_active = 1
        ORDER BY c.id DESC;
    `;

    const [rows] = await pool.execute(sql);

    // 🔹 Group by company_id
    const groupedData = {};

    for (let row of rows) {

        if (!groupedData[row.company_id]) {
            groupedData[row.company_id] = {
                company_id: row.company_id,
                company_name: row.company_name,
                company_code: row.company_code,
                industry_type: row.industry_type,
                locations: []
            };
        }

        const location = [
            row.address,
            row.area,
            row.city,
            row.state,
            row.country,
            row.pincode
        ]
            .filter(Boolean)       // removes null / undefined / empty
            .join(", ");           // join with comma

        groupedData[row.company_id].locations.push({
            location_id: row.location_id,
            location_name: location
        });
    }

    return Object.values(groupedData);
};

const SingleCompanyLocation = async (id) => {

    const sql = `
    select d.id as location_id,c.company_name, c.company_code, c.industry_type, d.address, d.area, d.city, d.state, d.country, d.pincode, d.is_active
from companies as c
inner join
delivery_centres as d
on c.id = d.company_id
where d.id = ?
limit 1;
    `

    const result = await pool.execute(sql, [id]);

    return result[0];
}

const updateCompanyLocation = async (companyLocationData, company_id) => {
    const fields = [];
    const values = [];

    const allowedFields = ["address", "area", "city", "state", "country", "pincode"];

    for (let key in companyLocationData) {
        if (allowedFields.includes(key)) {
            fields.push(`${key} = ?`);
            values.push(companyLocationData[key]);
        }
    }

    if (Object.keys(companyLocationData).length === 0) {
        return res.error("No fields provided for update", 400);
    }

    const sql = `
        UPDATE delivery_centres 
        SET ${fields.join(", ")} 
        WHERE id = ?;
    `;

    values.push(company_id);

    const [result] = await pool.execute(sql, values);

    return result.affectedRows;
};
const removeCompanyLocation = async (is_active, location_id) => {

    const sql = `
        UPDATE delivery_centres 
        SET is_active = ? 
        WHERE id = ?;
    `;

    const [result] = await pool.execute(sql, [is_active, location_id]);

    return result.affectedRows;
};

const getLocationById = async (location_id) => {
    const sql = `
        SELECT 
            id,
            company_id,
            address,
            area,
            city,
            state,
            country,
            pincode
        FROM delivery_centres
        WHERE id = ?
    `;

    const [rows] = await pool.execute(sql, [location_id]);

    return rows.length > 0 ? rows[0] : null;
};

const searchCompanyLocations = async (search) => {

    const sql = `
    SELECT 
        c.id AS company_id,
        c.company_name,
        c.company_code,
        c.industry_type,
        d.id as location_id,
        d.address,
        d.area,
        d.city,
        d.state,
        d.country,
        d.pincode
    FROM companies c
    INNER JOIN delivery_centres d
        ON c.id = d.company_id
    WHERE 
        (c.company_name LIKE ?
        OR c.company_code LIKE ?)
        AND d.is_active = 1
    ORDER BY c.id DESC
`;

    const searchTerm = `${search}%`;

    const [rows] = await pool.execute(sql, [searchTerm, searchTerm]);

    const groupedData = {};

    for (let row of rows) {

        if (!groupedData[row.company_id]) {
            groupedData[row.company_id] = {
                company_id: row.company_id,
                company_name: row.company_name,
                company_code: row.company_code,
                industry_type: row.industry_type,
                locations: []
            };
        }

        const location = [
            row.address,
            row.area,
            row.city,
            row.state,
            row.country,
            row.pincode
        ]
            .filter(Boolean)       // removes null / undefined / empty
            .join(", ");           // join with comma

        groupedData[row.company_id].locations.push({
            location_id: row.location_id,
            location_name: location
        });
    }

    return Object.values(groupedData);
};

// Company Location Creation Ends



// Department and Designations Starts

const getCompanyDepartmentList = async (page = 1, limit = 10, search = "") => {

    page = parseInt(page);
    limit = parseInt(limit);

    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = 10;

    const offset = (page - 1) * limit;

    let whereClause = `WHERE c.company_code != "SYS" AND c.is_active = 1`;
    let params = [];

    if (search) {
        whereClause += `
            AND (
                c.company_name LIKE ?
                OR c.company_code LIKE ?
                OR c.industry_type LIKE ?
            )
        `;

        const searchValue = `%${search}%`;
        params.push(searchValue, searchValue, searchValue);
    }

    const sql = `
    SELECT 
        c.id AS company_id,
        c.company_name,
        c.company_code,
        c.industry_type,
        c.is_active,

        (
            SELECT COUNT(*) 
            FROM department dep
            WHERE dep.company_id = c.id
            AND dep.is_deleted = 1
            AND dep.is_active != 2
        ) AS department_count,

        (
            SELECT COUNT(*) 
            FROM designation des
            INNER JOIN department dep2 
                ON dep2.id = des.department_id
            WHERE dep2.company_id = c.id
            AND des.is_deleted = 1
            AND des.is_active != 2
        ) AS designation_count

    FROM companies AS c

    ${whereClause}

    ORDER BY c.id DESC
    LIMIT ${offset}, ${limit}
`;
    const [rows] = await pool.execute(sql, params);

    const countSql = `
        SELECT COUNT(*) AS total
        FROM companies c
        ${whereClause}
    `;

    const [[{ total }]] = await pool.execute(countSql, params);

    return {
        data: rows,
        pagination: {
            total,
            page,
            limit
        }
    };
};

const checkDepartmentExists = async (connection, company_id, department_name) => {

    const sql = `
        SELECT id
        FROM department
        WHERE company_id = ?
        AND department_name = ?
        LIMIT 1
    `;

    const [rows] = await connection.execute(sql, [company_id, department_name]);

    return rows.length > 0;
};

const checkDepartmentExistsForUpdate = async (
    connection,
    company_id,
    department_name,
    department_id
) => {

    const sql = `
        SELECT id
        FROM department
        WHERE company_id = ?
        AND department_name = ?
        AND id != ?
        LIMIT 1
    `;

    const [rows] = await connection.execute(sql, [
        company_id,
        department_name,
        department_id
    ]);

    return rows.length > 0;
};

const insertCompanyDepartment = async (connection, company_id, department_name) => {

    const sql = `
        INSERT INTO department (company_id, department_name)
        VALUES (?, ?)
    `;

    const [result] = await connection.execute(sql, [company_id, department_name]);

    return result.insertId;
};

const checkWeekOffExists = async (
    connection,
    company_id,
    department_id,
    day_of_week,
    week_number
) => {

    const sql = `
        SELECT id
        FROM department_week_off
        WHERE company_id = ?
        AND department_id = ?
        AND day_of_week = ?
        AND week_number <=> ?
        LIMIT 1
    `;

    const [rows] = await connection.execute(sql, [
        company_id,
        department_id,
        day_of_week,
        week_number
    ]);

    return rows.length > 0;
};

const insertWeekOffDept = async (
    connection,
    company_id,
    department_id,
    day_of_week,
    week_number,
    effective_from,
    created_by
) => {

    const sql = `
        INSERT INTO department_week_off
        (company_id, department_id, day_of_week, week_number, effective_from, created_by)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    const [result] = await connection.execute(sql, [
        company_id,
        department_id,
        day_of_week,
        week_number,
        effective_from,
        created_by
    ]);

    return result.insertId;
};

const departmentList = async (id) => {
    const sql = `
    select id as department_id,department_name from department where company_id = ? AND is_active = 1 order by id ;
    `

    const [department] = await pool.execute(sql, [id]);

    return department;
}

const designationLevelList = async () => {
    const sql = `
    select id as level_id,level_name, level_order from designation_level where level_order != 1;
    `
    const [designationLevel] = await pool.execute(sql);

    return designationLevel;
}

const checkDuplicateDesignation = async (
    company_id,
    department_id,
    designation_title,
    designation_level_id
) => {

    const sql = `
        SELECT department_id, designation_title, designation_level_id
        FROM designation
        WHERE company_id = ?
        AND department_id = ?
        AND designation_title = ?
        AND designation_level_id = ?
        LIMIT 1
    `;

    const [result] = await pool.execute(sql, [
        company_id,
        department_id,
        designation_title,
        designation_level_id
    ]);

    return result[0];
};

const insertCompanyDesignation = async (
    company_id,
    department_id,
    designation_title,
    designation_level_id
) => {

    const sql = `
        INSERT INTO designation 
        (company_id, department_id, designation_title, designation_level_id)
        VALUES (?, ?, ?, ?)
    `;

    const [result] = await pool.execute(sql, [
        company_id,
        department_id,
        designation_title,
        designation_level_id
    ]);

    return result.insertId;
};

const fetchDepartmentDesignationList = async (company_id) => {

    const sql = `
    SELECT 
        c.id AS company_id,
        c.company_name,
        c.company_code,
        c.industry_type,

        dep.id AS department_id,
        dep.department_name,
        dep.is_active AS department_status,

        des.id AS designation_id,
        des.designation_title,

        lev.level_name AS designation_level,

        des.is_active AS designation_status

    FROM companies AS c

    INNER JOIN department AS dep
        ON dep.company_id = c.id
        AND dep.is_deleted = 1

    LEFT JOIN designation AS des
        ON des.company_id = c.id
        AND des.department_id = dep.id
        AND des.is_deleted = 1

    LEFT JOIN designation_level AS lev
        ON lev.id = des.designation_level_id

    WHERE c.id = ?

    ORDER BY dep.id, lev.level_order;
    `;

    const [rows] = await pool.execute(sql, [company_id]);

    return rows;
};

const getDepartmentDetails = async (department_id) => {

    const sql = `
        SELECT 
    dep.company_id,
    dep.department_name,
    w.day_of_week,
    w.week_number,
    w.effective_from
FROM department AS dep
LEFT JOIN department_week_off AS w
    ON w.department_id = dep.id
    AND w.is_off = 1
WHERE dep.id = ?
ORDER BY w.day_of_week, w.week_number;
    `;

    const [rows] = await pool.execute(sql, [department_id]);

    if (!rows.length) return null;

    const result = {
        department: {
            company_id: rows[0].company_id,
            department_name: rows[0].department_name
        },
        weekOff: []
    };

    for (let row of rows) {
        result.weekOff.push({
            day_of_week: row.day_of_week,
            week_number: row.week_number,
            effective_from: row.effective_from
        });
    }

    return result;
};

const updateDepartmentModel = async (department) => {
    const checkQuery = `
    SELECT id 
    FROM department
    WHERE company_id = ?
    AND department_name = ?
    AND id != ?
`;

    const [rows] = await pool.execute(checkQuery, [
        department.company_id,
        department.department_name,
        department.department_id
    ]);

    if (rows.length > 0) {
        throw new Error("Department name already exists");
    }

    const query = `
        UPDATE department
        SET department_name = ?
        WHERE company_id = ? AND id = ?
    `;

    await pool.execute(query, [
        department.department_name,
        department.company_id,
        department.department_id
    ]);
};

const updateDepartmentStatusModel = async (department_id, is_active) => {

    const updateDepartmentSql = `
        UPDATE department
        SET is_active = ?
        WHERE id = ?
    `;

    const updateDesignationSql = `
        UPDATE designation
        SET is_active = ?
        WHERE department_id = ?
    `;

    const [deptResult] = await pool.execute(updateDepartmentSql, [is_active, department_id]);

    await pool.execute(updateDesignationSql, [is_active, department_id]);

    return deptResult.affectedRows;
};

const removeDepartmentStatusModel = async (department_id, is_deleted, is_active) => {

    const sql = `
        UPDATE department
        SET 
            is_active = ?,
            is_deleted = ?,
            deleted_at = NOW()
        WHERE id = ?
    `;

    const updateDesignationSql = `
        UPDATE designation
        SET is_active = ?
        WHERE department_id = ?
    `;

    const [deptResult] = await pool.execute(sql, [is_active, is_deleted, department_id]);

    const [desResult] = await pool.execute(updateDesignationSql, [is_active, department_id]);

    return deptResult.affectedRows;
};

const updateDepartmentWeekOffModel = async (
    company_id,
    department_id,
    created_by,
    weekOff
) => {

    if (!weekOff || weekOff.length === 0) return;

    const deleteQuery = `
        DELETE FROM department_week_off
        WHERE company_id = ? AND department_id = ?
    `;

    await pool.execute(deleteQuery, [company_id, department_id]);

    const insertQuery = `
        INSERT INTO department_week_off
        (company_id, department_id, day_of_week, week_number, effective_from, created_by)
        VALUES ?
    `;

    const values = weekOff.map((week) => [
        company_id,
        department_id,
        week.day_of_week,
        week.week_number,
        week.effective_from,
        created_by
    ]);

    await pool.query(insertQuery, [values]);
};

const updateDesignationStatusModel = async (designation_id, is_active) => {

    const sql = `
        UPDATE designation
        SET is_active = ?
        WHERE id = ?
    `;

    const [result] = await pool.execute(sql, [is_active, designation_id]);
    `   `
    return result.affectedRows;
}

const removeDesignationStatusModel = async (designation_id, is_active, is_deleted) => {

    const sql = `
        UPDATE designation
        SET is_active = ?, is_deleted = ?, deleted_at = NOW()
        WHERE id = ?
    `;

    const [result] = await pool.execute(sql, [is_active, is_deleted, designation_id]);

    return result.affectedRows;
}

const updateDesignationModel = async (data) => {

    const {
        designation_id,
        designation_title,
        designation_level_id
    } = data;

    const sql = `
        UPDATE designation
        SET
            designation_title = ?,
            designation_level_id = ?,
            updated_at = NOW()
        WHERE id = ?
    `;

    const [result] = await pool.execute(sql, [
        designation_title,
        designation_level_id,
        designation_id
    ]);

    return {
        affectedRows: result.affectedRows
    };
};

const fetchDesignationDetails = async (id) => {
    const sql = `
    select des.id as designation_id, des.designation_title, des.department_id, dep.department_name, des.designation_level_id , lev.level_name
from designation as des
inner join department as dep
on des.department_id = dep.id
inner join designation_level as lev
on des.designation_level_id = lev.level_order
where des.id = ?
    `

    const [row] = await pool.execute(sql, [id]);

    return row[0];
}

// Department and Designations Ends

// Shift Configuration Starts

const checkDuplicateShift = async (shift_name, start_time, end_time) => {
    const sql = `
    SELECT shift_name, start_time, end_time
FROM company_shifts
WHERE shift_name = ? AND start_time = ? AND end_time = ?
LIMIT 1;
    `

    const [result] = await pool.execute(sql, [shift_name, start_time, end_time]);

    return result[0];
}

const createShiftModel = async (shift_name, start_time, end_time, break_minutes, late_allowance, early_exit_allowance, created_by) => {

    const sql = `
     INSERT INTO company_shifts 
(shift_name, start_time, end_time, break_minutes, late_allowance, early_exit_allowance, created_by)
VALUES
(?, ?, ?, ?, ?, ?, ?)
     `;

    const [result] = await pool.execute(sql, [shift_name, start_time, end_time, break_minutes, late_allowance, early_exit_allowance, created_by]);

    return result.affectedRows;
}

const getShiftListModel = async () => {

    const sql = `
    select id as shift_id, shift_name, start_time, end_time, break_minutes, late_allowance, early_exit_allowance from company_shifts
    where is_deleted != 2
    `
    const [rows] = await pool.execute(sql);

    return rows;


}


const searchShiftModel = async (search) => {

    const sql = `
        SELECT shift_name, start_time, end_time, break_minutes, late_allowance, early_exit_allowance
        FROM company_shifts
        WHERE shift_name LIKE ? AND is_deleted != 2;
    `;

    const searchValue = `%${search}%`;

    const [rows] = await pool.execute(sql, [searchValue]);

    return rows;
}

const fetchShiftDetailsModel = async (shift_id) => {
    const sql = `
    select shift_name, start_time, end_time, break_minutes, late_allowance, early_exit_allowance 
from company_shifts
where id = ?
limit 1;
    `

    const [row] = await pool.execute(sql, [shift_id]);

    return row[0];
}

const updateCheckDuplicateShift = async (shift_name, start_time, end_time, shift_id) => {

    const query = `
    SELECT id
    FROM company_shifts
    WHERE shift_name = ?
    AND start_time = ?
    AND end_time = ?
    AND id != ?
  `;

    const [rows] = await pool.query(query, [
        shift_name,
        start_time,
        end_time,
        shift_id
    ]);

    return rows.length > 0;
};

const updateShiftModel = async (shift_id, updateData) => {

    const fields = [];
    const values = [];

    for (const key in updateData) {
        fields.push(`${key} = ?`);
        values.push(updateData[key]);
    }

    const query = `
    UPDATE company_shifts
    SET ${fields.join(", ")}
    WHERE id = ?
  `;

    values.push(shift_id);

    await pool.query(query, values);

    return { shift_id, ...updateData };
};

const removeShiftModel = async (shift_id) => {
    const sql = `
    update company_shifts set is_deleted = 2 , deleted_at = NOW() where id = ?
    `

    const [removeShift] = await pool.execute(sql, [shift_id]);

    return removeShift.affectedRows;
}

// Shift Configuration Ends

// Organisation Nav Starts

const organtionalNavModel = async () => {
    const sql = `
    SELECT 
    (SELECT COUNT(*) 
     FROM organisation 
     WHERE id != 1 AND is_active = 1) AS organisation,

    (SELECT COUNT(*) 
     FROM companies 
     WHERE id != 1 AND is_active = 1) AS companies,

    (SELECT COUNT(*) 
     FROM delivery_centres 
     WHERE is_active = 1) AS locations,

    (SELECT COUNT(*) 
     FROM designation 
     WHERE is_active = 1) AS designation;

    `;

    const [result] = await pool.execute(sql);

    return result[0];

}

// Organisation Nav Ends


module.exports = {
    getOrganisationDetails,
    createOrganisation,
    updateOrganisation,
    createCompany,
    getLastCompanyCode,
    createCompanyEmpLastDegit,
    updateCompany,
    updateCompanyLogo,
    getCompanyById,
    getCompaniesList,
    checkCompanyDuplicates,
    fetchCompanyDetails,
    checkLocationExists,
    createCompanyLocation,
    CompanyLocationList,
    SingleCompanyLocation,
    updateCompanyLocation,
    getLocationById,
    searchCompanyLocations,
    removeCompanyLocation,
    getCompanyDepartmentList,
    insertCompanyDepartment,
    insertWeekOffDept,
    checkDepartmentExists,
    checkWeekOffExists,
    departmentList,
    designationLevelList,
    checkDuplicateDesignation,
    insertCompanyDesignation,
    fetchDepartmentDesignationList,
    updateDepartmentModel,
    updateDepartmentWeekOffModel,
    getDepartmentDetails,
    updateDepartmentStatusModel,
    removeDepartmentStatusModel,
    updateDesignationStatusModel,
    removeDesignationStatusModel,
    updateDesignationModel,
    fetchDesignationDetails,
    checkDepartmentExistsForUpdate,
    createShiftModel,
    checkDuplicateShift,
    getShiftListModel,
    searchShiftModel,
    fetchShiftDetailsModel,
    updateCheckDuplicateShift,
    updateShiftModel,
    removeShiftModel,
    organtionalNavModel
}

