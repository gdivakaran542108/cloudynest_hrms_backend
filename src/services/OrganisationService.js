const { getDepartmentDetails, fetchDepartmentDesignationList } = require("../models/organisationModel");

const getDepartmentConversion = async (department_id) => {
    try {

        const rows = await getDepartmentDetails(department_id);


        const daysMap = {
            1: "Monday",
            2: "Tuesday",
            3: "Wednesday",
            4: "Thursday",
            5: "Friday",
            6: "Saturday",
            7: "Sunday"
        };

        // 🟢 If no data found
        if (!rows) {
            const defaultDays = [];

            for (let i = 1; i <= 7; i++) {
                defaultDays.push({
                    day: daysMap[i],
                    value: "Working Day"
                });
            }

            return {
                company_id: null,
                department_name: null,
                Days: defaultDays
            };
        }

        const result = {
            company_id: rows.department?.company_id ?? null,
            department_name: rows.department?.department_name ?? null,
            Days: []
        };

        const grouped = {};

        const weekOffRows = rows.weekOff || [];

        for (let row of weekOffRows) {

            const day = row.day_of_week;

            if (!grouped[day]) grouped[day] = [];

            grouped[day].push(row.week_number);
        }

        for (let i = 1; i <= 7; i++) {

            const dayName = daysMap[i];
            let value = "Working Day";

            if (grouped[i]) {

                const weeks = grouped[i];

                if (weeks.includes(null)) {
                    value = "Week Off";
                } else {

                    const sorted = weeks.sort((a, b) => a - b);

                    const odd = [1, 3, 5];
                    const even = [2, 4];

                    if (JSON.stringify(sorted) === JSON.stringify(odd)) {
                        value = "Odd Alternative";
                    }
                    else if (JSON.stringify(sorted) === JSON.stringify(even)) {
                        value = "Even Alternative";
                    }
                    else {
                        value = `${sorted.join(",")} Week Off`;
                    }
                }
            }

            result.Days.push({
                day: dayName,
                value: value
            });
        }

        return result;

    } catch (error) {
        console.log("Failed to convert the department", error);
        return null;
    }
};

const reorderByHierarchy = (designations) => {
    const levelOrder = ["manager", "lead", "senior", "junior"];

    // Step 1: Group by designation_title
    const groupedByTitle = {};

    designations.forEach(item => {
        const title = item.designation_title;

        if (!groupedByTitle[title]) {
            groupedByTitle[title] = [];
        }

        groupedByTitle[title].push(item);
    });

    // Step 2: Sort each group by level hierarchy
    const result = [];

    Object.values(groupedByTitle).forEach(group => {
        const sortedGroup = levelOrder
            .map(level =>
                group.find(
                    item => item.designation_level?.toLowerCase() === level
                )
            )
            .filter(Boolean);

        result.push(...sortedGroup);
    });

    return result;
};

const getDepartmentDesignationList = async (company_id) => {
    const rows = await fetchDepartmentDesignationList(company_id);

    console.log(rows);


    if (!rows.length) return null;

    const company = {
        company_id: rows[0].company_id,
        company_name: rows[0].company_name,
        company_code: rows[0].company_code,
        industry_type: rows[0].industry_type,
        departments: {}
    };

    for (let row of rows) {
        if (!company.departments[row.department_id]) {
            company.departments[row.department_id] = {
                department_id: row.department_id,
                department_name: row.department_name,
                department_status: row.department_status,
                designations: []
            };
        }

        if (row.designation_id) {
            company.departments[row.department_id].designations.push({
                designation_id: row.designation_id,
                designation_title: row.designation_title,
                designation_level: row.designation_level,
                designation_status: row.designation_status
            });
        }
    }

    // 🔥 APPLY YOUR LOGIC HERE
    company.departments = Object.values(company.departments).map(dep => ({
        ...dep,
        designations: reorderByHierarchy(dep.designations)  
    }));

    return company;
};

module.exports = {
    getDepartmentConversion,
    getDepartmentDesignationList
}