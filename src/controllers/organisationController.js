const fs = require("fs");
const cloudinary = require("../utils/cloudinary");

const {
    getOrganisationDetails,
    createOrganisation,
    updateOrganisation,
    getLastCompanyCode,
    createCompany,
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
    getLocationById,
    updateCompanyLocation,
    searchCompanyLocations,
    removeCompanyLocation,
    getCompanyDepartmentList,
    checkDepartmentExists,
    insertCompanyDepartment,
    checkWeekOffExists,
    insertWeekOffDept,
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
    updateShiftModel,
    updateCheckDuplicateShift,
    removeShiftModel,
    organtionalNavModel,
    createCompanyEmpLastDegit
} = require("../models/organisationModel");

const { isValidEmail, isValidName, isValidPhone, isValidWebsite, isValidGST, isValidPAN, isValidAddress, isValidCityOrState, isValidPincode, isValidTime, isValidMinutes, isValidEmployeePrefix } = require("../utils/validation");
const pool = require("../config/dbConfig");
const { getDepartmentConversion, getDepartmentDesignationList } = require("../services/OrganisationService");


// Organisation Controller Starts

const getOrganisationController = async (req, res) => {
    try {
        const orgDetails = await getOrganisationDetails();

        if (!orgDetails) {
            return res.error("Organisation not created yet", 400);
        }

        return res.success(orgDetails, 'Organisation details fetched successfully');
    } catch (err) {
        console.error("Error fetching organisation details:", err);
        return res.error("Failed to fetch organisation details", 500);
    }
}

const updateOrganisationController = async (req, res) => {
    try {
        const orgData = req.body;

        orgData.is_Active = Number(orgData.is_Active) || 1;

        if (
            !orgData.organisation_name ||
            !orgData.org_email ||
            !orgData.org_phone
        ) {
            return res.error(
                "Missing required fields: organisation_name, org_email, org_phone",
                400
            );
        }

        if (isValidName(orgData.organisation_name) === false) {
            return res.error("Invalid organisation name. Only letters and spaces allowed, minimum 2 characters.", 400);
        }

        if (isValidPhone(orgData.org_phone) === false) {
            return res.error("Invalid phone number. Must be 10 digits starting with 6-9.", 400);
        }

        if (orgData.org_website && isValidWebsite(orgData.org_website) === false) {
            return res.error("Invalid website URL format", 400);
        }

        if (isValidEmail(orgData.org_email) === false) {
            return res.error("Invalid email format", 400);
        }

        const existingOrg = await getOrganisationDetails();


        let orgId;

        // 🔹 If organisation exists → UPDATE
        if (existingOrg) {
            orgId = existingOrg.id;

            console.log(orgId);


            // 🔥 If new logo uploaded
            if (req.file) {

                try {

                    // Delete old image
                    if (existingOrg.org_logo_file_key) {
                        await cloudinary.uploader.destroy(
                            existingOrg.org_logo_file_key
                        );
                    }

                    const uploadResult = await cloudinary.uploader.upload(
                        req.file.path,
                        {
                            folder: `cloudynest_hrms/organisations/${orgId}/logos`,
                            transformation: [
                                { width: 500, height: 500, crop: "limit" },
                                { quality: "auto" },
                                { fetch_format: "auto" }
                            ]
                        }
                    );

                    orgData.org_logo_url = uploadResult.secure_url;
                    orgData.org_logo_file_key = uploadResult.public_id;

                } finally {
                    // 🔥 Always cleanup temp file
                    if (req.file && fs.existsSync(req.file.path)) {
                        fs.unlinkSync(req.file.path);
                    }
                }
            }

            const updated = await updateOrganisation(orgId, orgData);

            if (updated) {
                return res.success(null, "Organisation updated successfully");
            } else {
                return res.error("Failed to update organisation", 500);
            }
        }

        // 🔹 If organisation DOES NOT exist → CREATE FIRST
        const newOrgId = await createOrganisation(orgData);
        orgId = newOrgId;

        // 🔥 If logo uploaded for new org
        if (req.file) {

            const uploadResult = await cloudinary.uploader.upload(
                req.file.path,
                {
                    public_id: `cloudynest_hrms/organisations/${orgId}/logos`,
                    transformation: [
                        { width: 500, height: 500, crop: "limit" },
                        { quality: "auto" },
                        { fetch_format: "auto" }
                    ]
                }
            );

            await updateOrganisation(orgId, {
                org_logo_url: uploadResult.secure_url,
                org_logo_file_key: uploadResult.public_id
            });

            // ✅ Delete temp file
            if (req.file && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }
        }


        return res.success(
            { organisation_id: orgId },
            "Organisation created successfully"
        );

    } catch (err) {

        console.error("FULL ERROR:", err.message);
        console.error(err);

        return res.error("Failed to save organisation", 500);
    }
};

// Organisation Controller Starts


// Company Controller Starts

const createCompanyController = async (req, res) => {
    try {
        const companyData = req.body;

        const requiredFields = [
            "company_name",
            "company_type",
            "industry_type",
            "gst_number",
            "pan_number",
            "employee_prefix"
        ];

        for (let field of requiredFields) {
            if (!companyData[field] || companyData[field].toString().trim() === "") {
                return res.error(`${field} is required`, 400);
            }
        }

        // Normalize inputs
        const company_name = companyData.company_name.trim();
        const gst_number = companyData.gst_number.trim().toUpperCase();
        const pan_number = companyData.pan_number.trim().toUpperCase();
        const employee_prefix = companyData.employee_prefix.trim().toUpperCase();

        // Validations
        if (!isValidName(company_name)) {
            return res.error("Please give valid company name", 400);
        }

        if (!isValidGST(gst_number)) {
            return res.error("Please give valid GST Number", 400);
        }

        if (!isValidPAN(pan_number)) {
            return res.error("Please give valid PAN Number", 400);
        }

        if (!isValidEmployeePrefix(employee_prefix)) {
            return res.error(
                "Employee prefix must contain only uppercase letters (2–10 characters)",
                400
            );
        }

        if (companyData.reg_date) {
            const today = new Date();
            const selectedDate = new Date(companyData.reg_date);

            if (selectedDate > today) {
                return res.error("Registration date cannot be in the future", 400);
            }
        }

        const existingOrg = await getOrganisationDetails();
        if (!existingOrg) {
            return res.error("Organisation not created yet", 400);
        }

        const duplicate = await checkCompanyDuplicates({
            company_name,
            gst_number,
            pan_number,
            employee_prefix
        });

        if (duplicate) {
            if (duplicate.name_match)
                return res.error("Company name already exists", 400);

            if (duplicate.gst_match)
                return res.error("GST number already exists", 400);

            if (duplicate.pan_match)
                return res.error("PAN number already exists", 400);

            if (duplicate.prefix_match)
                return res.error("Employee prefix already exists", 400);
        }

        const lastCompanyCode = await getLastCompanyCode();
        const prefix = "CNCP";
        let newCompanyCode = `${prefix}001`;

        if (lastCompanyCode) {
            const lastNumber = parseInt(
                lastCompanyCode.slice(prefix.length)
            );
            newCompanyCode = `${prefix}${String(lastNumber + 1).padStart(3, "0")}`;
        }

        const payload = {
            company_name,
            company_type: companyData.company_type,
            industry_type: companyData.industry_type,
            gst_number,
            pan_number,
            employee_prefix,
            reg_date: companyData.reg_date || null,
            organisation_id: existingOrg.id,
            company_code: newCompanyCode
        };

        const newCompanyId = await createCompany(payload);
        

        console.log("Uploading file:", req.file);
        // Logo upload (optional)

        let uploadResult = null;
        if (req.file) {
            try {
                uploadResult = await cloudinary.uploader.upload(
                    req.file.path,
                    {
                        folder: `cloudynest_hrms/companies/${newCompanyId}`,
                        public_id: "logo",
                        transformation: [
                            { width: 500, height: 500, crop: "limit" },
                            { quality: "auto" },
                            { fetch_format: "auto" }
                        ]
                    }
                );

                await updateCompanyLogo(
                    newCompanyId,
                    uploadResult.secure_url,
                    uploadResult.public_id
                );

            } catch (uploadErr) {
                console.error("Cloudinary Upload Error:", uploadErr);
                return res.error("Logo upload failed", 500);
            } finally {
                // 🔥 This removes local file ALWAYS
                if (req.file?.path && fs.existsSync(req.file.path)) {
                    fs.unlinkSync(req.file.path);
                    console.log("Local file deleted:", req.file.path);
                }
            }
            console.log("Upload success:", uploadResult?.secure_url || "No logo uploaded");
        }



        const empPrefixIdCreation = await createCompanyEmpLastDegit(newCompanyId);


        if(!empPrefixIdCreation){
            return res.error("Employee ID Last digit Failed", 400);
        }


        return res.success(
            {
                company_id: newCompanyId,
                logo_url: uploadResult ? uploadResult.secure_url : null
            },
            "Company created successfully"
        );

    } catch (err) {
        console.error("Error saving company:", err);
        return res.error("Failed to create company", 500);
    }
};

const updateCompanyController = async (req, res) => {
    try {
        const companyId = req.params.id;

        console.log("req.file:", req.file);

        if (!companyId) {
            return res.error("Company ID is required", 400);
        }

        const companyData = req.body;

        const allowedFields = [
            "company_name",
            "company_type",
            "industry_type",
            "gst_number",
            "pan_number",
            "reg_date",
            "is_active",
        ];

        for (let key of allowedFields) {
            if (
                companyData[key] !== undefined &&
                companyData[key].toString().trim() === ""
            ) {
                return res.error(`${key} cannot be empty`, 400);
            }
        }

        if (Object.keys(companyData).length === 0 && !req.file) {
            return res.error("No data provided to update", 400);
        }

        // Normalize + validate only if provided

        if (companyData.company_name !== undefined) {
            companyData.company_name = companyData.company_name.trim();

            if (!isValidName(companyData.company_name)) {
                return res.error("Please give valid company name", 400);
            }
        }

        if (companyData.gst_number !== undefined) {
            companyData.gst_number = companyData.gst_number.trim().toUpperCase();

            if (!isValidGST(companyData.gst_number)) {
                return res.error("Please give valid GST Number", 400);
            }
        }

        if (companyData.pan_number !== undefined) {
            companyData.pan_number = companyData.pan_number.trim().toUpperCase();

            if (!isValidPAN(companyData.pan_number)) {
                return res.error("Please give valid PAN Number", 400);
            }
        }

        if (companyData.reg_date) {
            const today = new Date();
            const selectedDate = new Date(companyData.reg_date);

            if (selectedDate > today) {
                return res.error("Registration date cannot be in the future", 400);
            }
        }


        const existingCompany = await getCompanyById(companyId);

        if (!existingCompany) {
            return res.error("Company not found", 404);
        }

        const duplicate = await checkCompanyDuplicates({
            company_name: companyData.company_name ?? existingCompany.company_name,
            gst_number: companyData.gst_number ?? existingCompany.gst_number,
            pan_number: companyData.pan_number ?? existingCompany.pan_number,
            exclude_id: companyId
        });

        if (duplicate) {
            if (duplicate.name_match)
                return res.error("Company name already exists", 400);

            if (duplicate.gst_match)
                return res.error("GST number already exists", 400);

            if (duplicate.pan_match)
                return res.error("PAN number already exists", 400);
        }

        // 🔹 Safe reg_date handling
        if (
            companyData.reg_date &&
            typeof companyData.reg_date === "string"
        ) {
            companyData.reg_date = companyData.reg_date.trim();
        }

        // 🔹 Handle logo update
        if (req.file) {
            let uploadResult;

            try {
                // 1️⃣ Upload new image with UNIQUE public_id
                uploadResult = await cloudinary.uploader.upload(
                    req.file.path,
                    {
                        folder: `cloudynest_hrms/companies/${companyId}`,
                        public_id: `logo_${Date.now()}`,  // ✅ unique
                        transformation: [
                            { width: 500, height: 500, crop: "limit" },
                            { quality: "auto" },
                            { fetch_format: "auto" }
                        ]
                    }
                );

                // 2️⃣ Delete OLD image ONLY after new upload succeeds
                if (existingCompany.com_logo_file_key) {
                    await cloudinary.uploader.destroy(
                        existingCompany.com_logo_file_key
                    );
                }

                // 3️⃣ Update DB with new image
                await updateCompanyLogo(
                    companyId,
                    uploadResult.secure_url,
                    uploadResult.public_id
                );

            } catch (err) {
                console.error("Upload failed:", err);
                return res.error("Logo upload failed", 500);
            } finally {
                if (req.file?.path && fs.existsSync(req.file.path)) {
                    fs.unlinkSync(req.file.path);
                }
            }
        }


        const filteredData = {};

        for (let key of allowedFields) {
            if (companyData[key] !== undefined) {
                filteredData[key] = companyData[key];
            }
        }

        console.log(filteredData);


        if (Object.keys(filteredData).length > 0) {
            const isUpdated = await updateCompany(filteredData, companyId);

            if (!isUpdated) {
                return res.error("Update failed", 400);
            }
        }

        return res.success(null, "Company updated successfully");

    } catch (err) {
        console.error("Update error:", err);
        return res.error("Failed to update company", 500);
    }
};

const getCompanyDetails = async (req, res) => {
    try {
        const companyId = req.params.id;

        if (!companyId) {
            return res.error("Company ID is required", 400);
        }

        if (!companyId || isNaN(companyId)) {
            return res.error("Invalid Company ID", 400);
        }
        const companyData = await getCompanyById(companyId);


        console.log(companyData);


        if (!companyData) {
            return res.error("Company not found", 404);
        }

        return res.success(
            companyData,
            "Company details fetched successfully"
        );

    } catch (err) {
        console.error("FULL ERROR:", err.message);
        console.error(err);

        return res.error("Failed to load company", 500);
    }
};


const getCompaniesListController = async (req, res) => {
    try {
        const { page, limit, search } = req.query;

        const result = await getCompaniesList(page, limit, search);

        return res.success(result, "Companies fetched successfully");

    } catch (err) {
        console.error("List error:", err);
        return res.error("Failed to fetch companies", 500);
    }
};

// Company Controller Ends


// Company Location Starts

const fetchCompanyController = async (req, res) => {
    try {
        const companies = await fetchCompanyDetails();

        return res.success(companies, "Companies fetched successfully");

    } catch (error) {
        console.error("Fetch companies error:", error);
        return res.error("Failed to fetch companies", 500);
    }
};

const createCompanyLocationController = async (req, res) => {
    try {
        const { company_id, locations } = req.body;

        if (!Array.isArray(locations) || locations.length === 0) {
            return res.error("Locations array is required");
        }

        const companyData = await getCompanyById(company_id);
        if (!companyData) {
            return res.error("Invalid Company ID");
        }

        // 🔹 LOOP 1 — Only validation (no DB calls)
        for (let location of locations) {

            const allowedFields = [
                "address", "area", "city", "state", "country", "pincode"
            ]

            for (let field of allowedFields) {
                if (!location[field] || location[field].toString().trim() === "") {
                    return res.error(`${field} is required`, 400);
                }
            }


            const { address, area, city, state, country, pincode } = location;


            if (!isValidAddress(address)) {
                return res.error(`Invalid address format: ${address}`, 400);
            }

            if (!isValidCityOrState(area)) {
                return res.error(`Invalid area format: ${area}`, 400);
            }

            if (!isValidCityOrState(city)) {
                return res.error(`Invalid city format: ${city}`, 400);
            }

            if (!isValidCityOrState(state)) {
                return res.error(`Invalid state format: ${state}`, 400);
            }

            if (!isValidCityOrState(country)) {
                return res.error(`Invalid country format: ${country}`, 400);
            }

            if (!isValidPincode(pincode)) {
                return res.error(`Invalid pincode format: ${pincode}`, 400);
            }
        }

        // 🔹 LOOP 2 — Duplicate check inside request payload
        const uniqueLocationSet = new Set();

        for (let location of locations) {
            const { address, area, city, pincode } = location;

            // Normalize values (important!)
            const uniqueKey = `${address.trim().toLowerCase()}_${area.trim().toLowerCase()}_${city.trim().toLowerCase()}_${pincode.trim()}`;

            if (uniqueLocationSet.has(uniqueKey)) {
                return res.error(
                    `You have added the same location more than once. Please remove the duplicate entry for "${address}".`,
                    400
                );
            }

            uniqueLocationSet.add(uniqueKey);
        }

        // 🔹 LOOP 3 — Duplicate check (DB only)
        for (let location of locations) {

            const { address, area, city, pincode } = location;

            const isDuplicate = await checkLocationExists({
                company_id,
                address,
                area,
                city,
                pincode
            });

            if (isDuplicate) {
                return res.error(
                    `You have already created this location ${address}`
                );
            }
        }

        // 🔹 LOOP 4 — Insert (only if everything passed)
        const insertedIds = [];

        for (let location of locations) {
            const insertId = await createCompanyLocation({
                company_id,
                ...location
            });

            insertedIds.push(insertId);
        }

        return res.success(insertedIds, "All locations created successfully");

    } catch (error) {
        console.error(error);
        return res.error("Failed to create locations");
    }
};

const companyLocationListController = async (req, res) => {
    try {

        const locations = await CompanyLocationList();

        return res.success(locations, "List Fetched");
    } catch (error) {
        console.error("Fetch companies List error:", error);
        return res.error("Failed to fetch List companies", 500);
    }
}

const fetchCompanyLocationController = async (req, res) => {
    try {

        const company_id = req.params.id;

        if (!company_id) {
            return res.error("Location ID is required", 400);
        }

        const location = await SingleCompanyLocation(company_id);

        if (!location || location.length === 0) {
            return res.error("Location not found", 404);
        }

        return res.success(location[0], "Location details fetched successfully");

    } catch (error) {
        console.error(error, "Failed to fetch company location");
        return res.error("Failed to fetch company location", 500);
    }
};

const updateCompanyLocationController = async (req, res) => {
    try {
        const company_id = req.params.id;

        const companyLocationData = req.body;

        const allowedFields = [
            "address", "area", "city", "state", "country", "pincode"
        ]

        for (let field of allowedFields) {
            if (companyLocationData[field] !== undefined && companyLocationData[field].toString().trim() === "") {
                return res.error(`${field} is required`, 400);
            }
        }

        const { location_id, address, area, city, state, country, pincode } = companyLocationData;

        if (address !== undefined && !isValidAddress(address)) {
            return res.error(`Invalid address format: ${address}`, 400);
        }

        if (area !== undefined && !isValidCityOrState(area)) {
            return res.error(`Invalid area format: ${area}`, 400);
        }

        if (city !== undefined && !isValidCityOrState(city)) {
            return res.error(`Invalid city format: ${city}`, 400);
        }

        if (state !== undefined && !isValidCityOrState(state)) {
            return res.error(`Invalid state format: ${state}`, 400);
        }

        if (country !== undefined && !isValidCityOrState(country)) {
            return res.error(`Invalid country format: ${country}`, 400);
        }

        if (pincode !== undefined && !isValidPincode(pincode)) {
            return res.error(`Invalid pincode format: ${pincode}`, 400);
        }



        // 3️⃣ Get existing location
        const existingLocation = await getLocationById(location_id);



        if (!existingLocation) {
            return res.error("Invalid Location ID", 400);
        }

        // 4️⃣ Merge old + new values
        const finalAddress = address ?? existingLocation.address;
        const finalArea = area ?? existingLocation.area;
        const finalCity = city ?? existingLocation.city;
        const finalState = state ?? existingLocation.state;
        const finalCountry = country ?? existingLocation.country;
        const finalPincode = pincode ?? existingLocation.pincode;

        // 5️⃣ Duplicate check (exclude current record)
        const duplicateLocation = await checkLocationExists({
            company_id: existingLocation.company_id,
            address: finalAddress,
            area: finalArea,
            city: finalCity,
            state: finalState,
            country: finalCountry,
            pincode: finalPincode,
            exclude_id: location_id
        });

        if (duplicateLocation) {
            return res.error("No updates were made!", 400);
        }
        const updatedLocation = await updateCompanyLocation(companyLocationData, company_id);

        return res.success(updatedLocation, "Company Location Updated!");

    } catch (error) {
        console.error(error, "Failed to update company location");
        return res.error("Failed to update company location", 500);
    }
}

const companyLocationSearchController = async (req, res) => {
    try {
        const { search } = req.query;

        // 🔹 Validate search param exists
        if (!search || search.trim() === "") {
            return res.error("Search term is required", 400);
        }

        // 🔹 Optional: minimum length validation
        // if (search.trim().length < 2) {
        //     return res.error("Search term must be at least 2 characters", 400);
        // }

        const results = await searchCompanyLocations(search.trim());

        // 🔹 If no results found
        if (!results || results.length === 0) {
            return res.success([], "No companies found");
        }

        return res.success(results, "Search results fetched successfully");

    } catch (error) {
        console.error("Search API Error:", error);
        return res.error("Failed to fetch search results");
    }
};

const removeCompanyLocationController = async (req, res) => {
    try {
        const { is_active } = req.body;
        const { id } = req.params;

        console.log("Remove Loc --->", is_active);

        const updatedLocation = await removeCompanyLocation(is_active, id);

        return res.success(updatedLocation, "Company Location Updated!");
    } catch (error) {
        console.error(error, "Failed to remove company location");
        return res.error("Failed to remove company location", 500);
    }
};

// Company Location Ends


// Department & Designation Starts

const getCompanyDepartmentListController = async (req, res) => {
    try {

        const { page, limit, search } = req.query;

        const getDepartment = await getCompanyDepartmentList(page, limit, search);

        return res.success(getDepartment, "Company Department Fetched Successfully");

    } catch (error) {
        console.error(error, "Failed to fetch company department List");
        return res.error("Failed to fetch company department List", 500);
    }
}

const insertCompanyDepartmentController = async (req, res) => {

    const connection = await pool.getConnection();

    try {

        const deptWeekOffData = req.body;
        const { company_id, department_name } = deptWeekOffData.department;

        const departmentName = department_name.trim();

        if (!isValidName(departmentName)) {
            return res.error("Invalid department name!", 400);
        }


        console.log("Checking Department:", company_id, departmentName);

        const isDepartmentExist = await checkDepartmentExists(
            connection,
            company_id,
            departmentName
        );

        console.log("Duplicate check:", isDepartmentExist);

        if (isDepartmentExist) {
            return res.error("Department already exists", 400);
        }

        // Start transaction AFTER validation
        await connection.beginTransaction();

        const weekOffData = deptWeekOffData.weekOff;
        const created_by = req.user.userId;

        const departmentId = await insertCompanyDepartment(
            connection,
            company_id,
            departmentName
        );

        let insertedWeekOff = [];

        for (let weekOff of weekOffData) {

            const weekOffId = await insertWeekOffDept(
                connection,
                company_id,
                departmentId,
                weekOff.day_of_week,
                weekOff.week_number,
                weekOff.effective_from,
                created_by
            );

            insertedWeekOff.push(weekOffId);
        }

        await connection.commit();

        return res.success(insertedWeekOff, "Department inserted successfully");

    } catch (error) {

        await connection.rollback();

        console.error("Department Insert Error:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.error("Department already exists", 400);
        }

        return res.error("Failed to insert department", 400);

    } finally {
        connection.release();
    }
};

const getDepartmentDetailsController = async (req, res) => {
    try {
        const department_id = req.params.id;

        const departmentDetails = await getDepartmentConversion(department_id);

        return res.success(departmentDetails, "Department Details Fetched Successfully", 200)

    } catch (error) {
        console.log(error);
        return res.error("Failed update department", 500);
    }
}

const updateCompanyDepartmentController = async (req, res) => {
    const connection = await pool.getConnection();

    try {

        const { department, weekOff } = req.body;

        const company_id = department?.company_id;
        const department_id = department?.department_id;
        const department_name = department?.department_name?.trim();

        const created_by = req.user?.userId;

        if (!company_id || !department_id) {
            return res.error("Company and Department id required", 400);
        }

        // ✅ DUPLICATE CHECK
        if (department_name) {

            const isDuplicate = await checkDepartmentExistsForUpdate(
                connection,
                company_id,
                department_name,
                department_id
            );

            if (isDuplicate) {
                return res.error("Department already exists", 400);
            }

            await updateDepartmentModel(department);
        }

        // ✅ Update week off
        if (weekOff && Array.isArray(weekOff) && weekOff.length > 0) {
            await updateDepartmentWeekOffModel(
                company_id,
                department_id,
                created_by,
                weekOff
            );
        }

        return res.success("Department updated successfully");

    } catch (error) {

        console.log(error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.error("Department already exists", 400);
        }

        return res.error("Failed update department", 500);

    } finally {
        connection.release();
    }
};

const updateDepartmentStatusController = async (req, res) => {
    try {

        const department = req.body;

        console.log(department);

        if (department.is_active) {
            const result = await updateDepartmentStatusModel(department.department_id, department.is_active);
            return res.success(result, "Department status updated succssfully!")
        }

    } catch (error) {
        console.log(error);
        return res.error("Failed update department status", 500);
    }
}

const removeDepartmentStatusController = async (req, res) => {
    try {

        const department = req.body;

        console.log(department);


        const result = await removeDepartmentStatusModel(department.department_id, department.is_deleted, department.is_active);
        return res.success(result, "Department removed succssfully!")

    } catch (error) {
        console.log(error);
        return res.error("Failed update department status", 500);
    }
}

const updateDesignationStatusController = async (req, res) => {
    try {
        const { designation_id, is_active } = req.body;

        console.log(designation_id, is_active);

        const result = await updateDesignationStatusModel(designation_id, is_active);

        return res.success(result, "Designation Status Updated")

    } catch (error) {
        console.log(error);
        return res.error("Failed update designation status", 500);
    }
}

const removeDesignationStatusController = async (req, res) => {
    try {
        const { designation_id, is_active, is_deleted } = req.body;

        console.log(designation_id, is_active, is_deleted);

        const result = await removeDesignationStatusModel(designation_id, is_active, is_deleted);
        return res.success(result, "Designation removed succssfully!")



    } catch (error) {
        console.log(error);
        return res.error("Failed update designation status", 500);
    }
}

const getDepartmentListController = async (req, res) => {
    try {

        const company_id = req.params.id;

        const response = await departmentList(company_id);

        return res.success(response, "Department Fetch successfully");
    } catch (error) {
        return res.error("Failed fetch department", 500);
    }
}

const getDesignationLevelListController = async (req, res) => {
    try {
        const response = await designationLevelList();

        return res.success(response, "designation level fetch successfully");
    } catch (error) {
        return res.error("Failed fetch designation level", 500);
    }
}

const insertDepartmentDesgController = async (req, res) => {
    try {

        const { company_id, department_id, designation_title, designation_level_id } = req.body;

        if (!isValidName(designation_title)) {
            return res.error("Invalid designation name format!", 400);
        }

        const duplicateDesignation = await checkDuplicateDesignation(
            company_id,
            department_id,
            designation_title,
            designation_level_id
        );

        // If duplicate exists, stop insert
        if (duplicateDesignation) {
            return res.error("This designation with the same level already exists!", 400);
        }

        const designationInserted = await insertCompanyDesignation(
            company_id,
            department_id,
            designation_title,
            designation_level_id
        );

        return res.success(designationInserted, "Inserted successfully", 200);

    } catch (error) {
        console.error(error);
        return res.error("Failed to insert designation to department", 500);
    }
};

const getDepartmentDesignationListController = async (req, res) => {
    try {

        const company_id = req.params.id;

        const departmentDesignationList = await getDepartmentDesignationList(company_id);

        return res.success(departmentDesignationList, "Departments & Designations Fetched Successfully", 200)
    } catch (error) {
        console.log("Failed to fetch the Department & Designation list");
        return res.error("Internal Server Error", 500)
    }
};

const updateDesignationController = async (req, res) => {
    try {

        const {
            designation_id,
            designation_title,
            designation_level_id
        } = req.body;

        if (!designation_id) {
            return res.error("Designation id is required", 400);
        }

        if (!designation_title || designation_title.trim() === "") {
            return res.error("Designation title is required", 400);
        }

        if (!designation_level_id) {
            return res.error("Designation level is required", 400);
        }

        if (!isValidName(designation_title)) {
            return res.error("Invalid designation name format!", 400);
        }

        const response = await updateDesignationModel({
            designation_id,
            designation_title,
            designation_level_id
        });

        return res.success(response, "Designation updated successfully");

    } catch (error) {

        console.log(error);

        return res.error("Failed to update designation", 500);
    }
};

const fetchDesignationDetailsController = async (req, res) => {
    try {

        const department_id = req.params.id;

        const designation = await fetchDesignationDetails(department_id);

        return res.success(designation, "Fetched Successfully");

    } catch (error) {
        console.log(error);
        return res.error("Failed to update designation", 500);
    }
}


// Department & Designation Ends

// Shift Configuration Starts

const createShiftController = async (req, res) => {
    try {

        const { shift_name, start_time, end_time, break_minutes, late_allowance, early_exit_allowance } = req.body;

        const created_by = req.user?.userId;

        if (!isValidCityOrState(shift_name)) {
            return res.error("Invalid Shift Name", 400);
        }

        if (!isValidTime(start_time)) {
            return res.error("Invalid Start time", 400);
        }

        if (!isValidTime(end_time)) {
            return res.error("Invalid End time", 400);
        }

        if (start_time === end_time) {
            return res.error("Start time and End time cannot be same", 400);
        }

        if (!isValidMinutes(break_minutes)) {
            return res.error("Invalid Break Minutes", 400);
        }

        if (!isValidMinutes(late_allowance)) {
            return res.error("Invalid late allowance Minutes", 400);
        }

        if (!isValidMinutes(early_exit_allowance)) {
            return res.error("Invalid early exit allowance Minutes", 400);
        }

        const checkDuplicate = await checkDuplicateShift(shift_name, start_time, end_time);

        if (checkDuplicate) {
            return res.error("Shift with same name already exists", 409);
        }

        const createdShift = await createShiftModel(shift_name, start_time, end_time, break_minutes, late_allowance, early_exit_allowance, created_by);

        return res.success(createdShift, "Shift Created Successfully", 200);

    } catch (error) {
        console.log(error || "Failed to create shift");
        return res.error("Failed to create shift", 500);
    }
}

const getShiftListController = async (req, res) => {
    try {

        const shiftList = await getShiftListModel();

        return res.success(shiftList, "Shift List Fetched Successfully!");

    } catch (error) {
        console.log(error);
        return res.error("Failed to get the shift list", 500);
    }
}

const searchShiftController = async (req, res) => {
    try {

        const search = req.params.search;

        const searchValue = await searchShiftModel(search);

        return res.success(searchValue, "Search Fetched Successfully!");

    } catch (error) {
        console.log(error);
        return res.error("Failed to get the shift list", 500);
    }
}

const fetchShiftDetailsController = async (req, res) => {
    try {

        const shift_id = req.params.id;

        const shiftDetails = await fetchShiftDetailsModel(shift_id);

        return res.success(shiftDetails, "Shift Details Fetched");

    } catch (error) {
        console.log(error);
        return res.error("Failed to get the shift list", 500);
    }
}

const updateShiftController = async (req, res) => {
    try {

        const { shift_id } = req.params;

        const {
            shift_name,
            start_time,
            end_time,
            break_minutes,
            late_allowance,
            early_exit_allowance
        } = req.body;

        if (!shift_id) {
            return res.error("Shift id required", 400);
        }

        // ===== VALIDATIONS =====

        if (shift_name && !isValidName(shift_name.trim())) {
            return res.error("Invalid Shift Name", 400);
        }

        if (start_time && !isValidTime(start_time)) {
            return res.error("Invalid Start time", 400);
        }

        if (end_time && !isValidTime(end_time)) {
            return res.error("Invalid End time", 400);
        }

        if (start_time && end_time && start_time === end_time) {
            return res.error("Start time and End time cannot be same", 400);
        }

        if (break_minutes && !isValidMinutes(break_minutes)) {
            return res.error("Invalid Break Minutes", 400);
        }

        if (late_allowance && !isValidMinutes(late_allowance)) {
            return res.error("Invalid late allowance Minutes", 400);
        }

        if (early_exit_allowance && !isValidMinutes(early_exit_allowance)) {
            return res.error("Invalid early exit allowance Minutes", 400);
        }

        // ===== DUPLICATE CHECK =====

        if (shift_name || start_time || end_time) {

            const duplicate = await updateCheckDuplicateShift(
                shift_name,
                start_time,
                end_time,
                shift_id
            );

            if (duplicate) {
                return res.error("Shift with same name already exists", 409);
            }

        }

        // ===== PREPARE UPDATE OBJECT =====

        const updateData = {};

        if (shift_name !== undefined) updateData.shift_name = shift_name.trim();
        if (start_time !== undefined) updateData.start_time = start_time;
        if (end_time !== undefined) updateData.end_time = end_time;
        if (break_minutes !== undefined) updateData.break_minutes = break_minutes;
        if (late_allowance !== undefined) updateData.late_allowance = late_allowance;
        if (early_exit_allowance !== undefined) updateData.early_exit_allowance = early_exit_allowance;

        if (Object.keys(updateData).length === 0) {
            return res.error("No fields provided to update", 400);
        }

        const updatedShift = await updateShiftModel(shift_id, updateData);

        return res.success(updatedShift, "Shift Updated Successfully!");

    } catch (error) {
        console.log(error);
        return res.error("Failed to update shift", 500);
    }
};

const removeShiftController = async (req, res) => {
    try {

        const { shift_id } = req.body;

        const removedShift = await removeShiftModel(shift_id);

        return res.success(removedShift, "Shift Removed Successfully!");

    } catch (error) {
        console.log(error);
        return res.error("Failed to update shift", 500);
    }
}

// Shift Configuration Ends


// Organisational Nav Starts

const organisationNavController = async (req, res) => {
    try {

        const orgNav = await organtionalNavModel();

        if(!orgNav){
            console.log("Returns nothing", 400);
            
        }

        return res.success(orgNav, "Organational Nav Fetched");

    } catch (error) {
        console.log(error);
        return res.error("Failed to fetch orgnisation nav", 500);
    }
}

// Organisational Nav Ends

module.exports = {
    getOrganisationController,
    updateOrganisationController,
    createCompanyController,
    updateCompanyController,
    getCompaniesListController,
    getCompanyDetails,
    fetchCompanyController,
    createCompanyLocationController,
    companyLocationListController,
    updateCompanyLocationController,
    fetchCompanyLocationController,
    companyLocationSearchController,
    removeCompanyLocationController,
    getCompanyDepartmentListController,
    insertCompanyDepartmentController,
    updateCompanyDepartmentController,
    getDepartmentListController,
    insertDepartmentDesgController,
    getDesignationLevelListController,
    getDepartmentDesignationListController,
    getDepartmentDetailsController,
    updateDepartmentStatusController,
    removeDepartmentStatusController,
    updateDesignationStatusController,
    removeDesignationStatusController,
    updateDesignationController,
    fetchDesignationDetailsController,
    createShiftController,
    getShiftListController,
    searchShiftController,
    fetchShiftDetailsController,
    updateShiftController,
    removeShiftController,
    organisationNavController
}