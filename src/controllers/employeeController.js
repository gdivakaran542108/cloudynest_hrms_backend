const fs = require("fs");
const cloudinary = require("../utils/cloudinary");
const { createEmployeeService, createBasicInfoService, getDesignationWithLevService } = require("../services/employeeService");
const { updateEmployeePhotoModel,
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
    getCompaniesWithDepModel,
    getDepartmentWithDesModel,
    getLocationListwithComModel,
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
    updateUserDocumentModel } = require("../models/employeeModel");
const { validateAddress,
    isValidName,
    isValidEmail,
    isValidPhone,
    isValidAccountNumber,
    isValidIFSC,
    isValidPAN,
    isValidAadhaar,
    isValidUAN,
    isValidPFNumber,
    isValidESINumber,
    isValidLastName } = require("../utils/validation");

// Create Employee Starts

const createBasicInfoController = async (req, res) => {
    try {
        // const empData = JSON.parse(req.body.data);
        const empData = req.body;

        console.log(req.body);

        const created_by = req.user?.userId;

        // Duplicate Check
        const existingUser = await checkEmailOrPhoneExists(
            empData.email,
            empData.phone
        );

        if (existingUser) {
            if (existingUser.emp_email === empData.email) {
                return res.error("Email already exists", 400);
            }

            if (existingUser.emp_phone === empData.phone) {
                return res.error("Phone number already exists", 400);
            }
        }

        // ================= REQUIRED FIELD CHECK =================
        const requiredFields = [
            "first_name",              // emp_first_name
            "last_name",               // emp_last_name
            "email",                   // emp_email
            "phone",                   // emp_phone
            "company_id",
            "employment_type_id",
            "work_mode_id",
            "gender",                  // emp_gender
            "marital_status",          // emp_marital_status
            "source_of_hire",
            "joining_date",            // emp_joining_date
            "emergency_contact_name",
            "emergency_contact_phone",
            "emergency_contact_relation",
            "shift_id",
            "effective_from",
            "effective_to",
        ];

        for (let field of requiredFields) {
            if (
                empData[field] === undefined ||
                empData[field] === null ||
                empData[field].toString().trim() === ""
            ) {
                return res.error(`${field} is required`, 400);
            }
        }

        // ================= REQUIRED FIELD VALIDATION =================

        if (!isValidName(empData.first_name)) {
            return res.error("Invalid first name", 400);
        }

        if (!isValidLastName(empData.last_name)) {
            return res.error("Invalid last name", 400);
        }

        if (!isValidEmail(empData.email)) {
            return res.error("Invalid email", 400);
        }

        if (!isValidPhone(empData.phone)) {
            return res.error("Invalid phone number", 400);
        }

        if (!["Male", "Female", "Transgender"].includes(empData.gender)) {
            return res.error("Invalid gender", 400);
        }

        if (!["Single", "Married"].includes(empData.marital_status)) {
            return res.error("Invalid marital status", 400);
        }

        if (isNaN(Date.parse(empData.joining_date))) {
            return res.error("Invalid joining date", 400);
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0); // normalize

        const effectiveFrom = new Date(empData.effective_from);
        const effectiveTo = empData.effective_to ? new Date(empData.effective_to) : null;

        // ❌ Invalid date format
        if (isNaN(effectiveFrom.getTime())) {
            return res.error("Invalid effective from", 400);
        }

        if (effectiveTo && isNaN(effectiveTo.getTime())) {
            return res.error("Invalid effective to", 400);
        }

        // ❌ Past date not allowed
        if (effectiveFrom < today) {
            return res.error("Effective from cannot be in the past", 400);
        }

        // ❌ Same day not allowed (if you want strict future only)
        if (effectiveFrom.getTime() === today.getTime()) {
            return res.error("Effective from cannot be today", 400);
        }

        // ❌ effective_to before effective_from
        if (effectiveTo && effectiveTo < effectiveFrom) {
            return res.error("Effective to cannot be before effective from", 400);
        }

        // ================= OPTIONAL FIELD VALIDATION =================

        if (empData.nick_name && !isValidName(empData.nick_name)) {
            return res.error("Invalid nick name", 400);
        }

        if (empData.work_phone && !isValidPhone(empData.work_phone)) {
            return res.error("Invalid work phone", 400);
        }

        if (empData.emergency_contact_name && !isValidName(empData.emergency_contact_name)) {
            return res.error("Invalid emergency contact name", 400);
        }

        if (empData.emergency_contact_phone && !isValidPhone(empData.emergency_contact_phone)) {
            return res.error("Invalid emergency contact phone", 400);
        }

        if (empData.emergency_contact_relation && !isValidName(empData.emergency_contact_relation)) {
            return res.error("Invalid emergency contact relation", 400);
        }

        // Not required validation
        const validSources = ["Direct", "Referral", "Agency", "Campus"];

        if (!validSources.includes(empData.source_of_hire)) {
            return res.error("Invalid source of hire", 400);
        }

        if (empData.payroll_frequency && !["MONTHLY", "WEEKLY"].includes(empData.payroll_frequency)) {
            return res.error("Invalid payroll frequency", 400);
        }

        if (empData.experience_years && empData.experience_years < 0) {
            return res.error("Invalid experience years", 400);
        }

        if (empData.probation_end_date && empData.joining_date > empData.probation_end_date) {
            return res.error("Probation end date must be after joining date", 400);
        }

        // ================= CREATE =================

        const { employeeId } = await createBasicInfoService(empData, created_by);

        // ================= IMAGE UPLOAD =================

        if (req.file) {
            try {
                const uploadResult = await cloudinary.uploader.upload(req.file.path, {
                    folder: `cloudynest_hrms/employees/${employeeId}`,
                    public_id: `employee_${employeeId}`,
                    transformation: [
                        { width: 500, height: 500, crop: "limit" },
                        { quality: "auto" },
                        { fetch_format: "auto" }
                    ]
                });

                await updateEmployeePhotoModel(
                    employeeId,
                    uploadResult.secure_url,
                    uploadResult.public_id
                );

            } catch (uploadErr) {
                console.error("Cloudinary Error:", uploadErr);
            } finally {
                if (req.file?.path && fs.existsSync(req.file.path)) {
                    fs.unlinkSync(req.file.path);
                }
            }
        }

        return res.success(
            { employeeId },
            "Employee Basic Info created successfully"
        );

    } catch (error) {
        console.error("Create Employee Basic Info Error:", error);
        return res.error("Failed to create employee Basic Info", 500);
    }
};

const createEmployeeAddressController = async (req, res) => {
    try {
        const employeeId = req.params.id;
        const addressData = req.body;

        if (!employeeId) {
            return res.error("Employee ID is required", 400);
        }

        if (!addressData.presentAddress && !addressData.permanentAddress) {
            return res.error("At least one address is required", 400);
        }

        if (addressData.presentAddress && (!addressData.presentAddress || typeof addressData.presentAddress !== "object")) {
            return res.error("Present address must be a valid object", 400);
        }

        if (addressData.permanentAddress && (!addressData.permanentAddress || typeof addressData.permanentAddress !== "object")) {
            return res.error("Permanent address must be a valid object", 400);
        }

        if (addressData.presentAddress) {
            const error = validateAddress(addressData.presentAddress, "Present");
            if (error) return res.error(error, 400);
        }

        if (addressData.permanentAddress) {
            const error = validateAddress(addressData.permanentAddress, "Permanent");
            if (error) return res.error(error, 400);
        }

        // 🔥 DUPLICATE CHECK

        if (addressData.presentAddress) {
            const isPresentExists = await checkAddressDuplicateModel(employeeId, "PRESENT");

            if (isPresentExists) {
                return res.error("Present address already exists", 400);
            }
        }

        if (addressData.permanentAddress) {
            const isPermanentExists = await checkAddressDuplicateModel(employeeId, "PERMANENT");

            if (isPermanentExists) {
                return res.error("Permanent address already exists", 400);
            }
        }

        // ✅ CREATE
        const createdAddress = await createEmployeeAddressModel(addressData, employeeId);

        return res.success(createdAddress, "Employee Address Created");

    } catch (error) {
        console.error("Create Employee Address Error:", error);
        return res.error("Failed to create employee address", 500);
    }
};

const createEmployeeAccountsController = async (req, res) => {
    try {
        const employeeId = req.params.id;

        let {
            account_holder_name,
            account_number,
            ifsc_code,
            bank_name
        } = req.body;

        const created_by = req.user.userId;

        // ✅ Trim
        account_holder_name = account_holder_name?.trim().toUpperCase();
        account_number = String(account_number)?.trim();
        ifsc_code = ifsc_code?.trim().toUpperCase();
        bank_name = bank_name?.trim();

        // ✅ Required check
        if (!account_holder_name || !account_number || !ifsc_code || !bank_name) {
            return res.error("All account fields are required", 400);
        }

        // ✅ Duplicate check (per employee)
        const exists = await checkAccountDetailModel(employeeId);
        if (exists) {
            return res.error("Bank account already added", 400);
        }

        // ✅ Validation
        if (!isValidName(account_holder_name)) {
            return res.error("Invalid account holder name", 400);
        }

        if (!isValidAccountNumber(account_number)) {
            return res.error("Invalid account number", 400);
        }

        if (!isValidIFSC(ifsc_code)) {
            return res.error("Invalid IFSC code", 400);
        }

        if (!isValidName(bank_name)) {
            return res.error("Invalid bank name", 400);
        }

        // ✅ Insert
        const accountAdded = await createAccountsDetailsModel(
            employeeId,
            account_holder_name,
            account_number,
            ifsc_code,
            bank_name,
            created_by
        );

        return res.success(accountAdded, "Employee Account Added");

    } catch (error) {
        console.error("Create Employee Account Error:", error);
        return res.error("Failed to create employee Account", 500);
    }
};

const createEmployeeStatutoryController = async (req, res) => {
    try {

        const statutoryData = req.body;

        const employeeId = req.params.id;

        let { aadhaar_number, pan_number, uan_number, pf_number, esi_number } = statutoryData;

        // ✅ Normalize
        pan_number = pan_number ? String(pan_number).trim().toUpperCase() : null;
        aadhaar_number = aadhaar_number ? String(aadhaar_number).trim() : null;
        uan_number = uan_number ? String(uan_number).trim() : null;
        pf_number = pf_number ? String(pf_number).trim().toUpperCase() : null;
        esi_number = esi_number ? String(esi_number).trim() : null;

        statutoryData.pan_number = pan_number;
        statutoryData.aadhaar_number = aadhaar_number;
        statutoryData.uan_number = uan_number;
        statutoryData.pf_number = pf_number;
        statutoryData.esi_number = esi_number;

        const exists = await checkStatutoryExists(employeeId);

        if (exists) {
            return res.error("Statutory details already exists for someone", 400);
        }

        if (pan_number && !isValidPAN(pan_number)) {
            return res.error("Invalid Pan Number", 400);
        }

        console.log(aadhaar_number);

        if (aadhaar_number && !isValidAadhaar(aadhaar_number)) {
            return res.error("Invalid Aadhaar number", 400);
        }

        if (uan_number && !isValidUAN(uan_number)) {
            return res.error("Invalid UAN number", 400);
        }

        if (pf_number && !isValidPFNumber(pf_number)) {
            return res.error("Invalid PF number", 400);
        }

        if (esi_number && !isValidESINumber(esi_number)) {
            return res.error("Invalid ESI number", 400);
        }
        if (statutoryData.pf_applicable && !pf_number) {
            return res.error("PF number is required when PF is applicable", 400);
        }

        if (statutoryData.esi_applicable && !esi_number) {
            return res.error("ESI number is required when ESI is applicable", 400);
        }

        const statutoryAdded = await createEmployeeStatutoryModel(employeeId, statutoryData);

        return res.success(statutoryAdded, "Statutary Details Added")

    } catch (error) {

        // 🔥 Handle duplicate key error
        if (error.code === "ER_DUP_ENTRY") {

            if (error.sqlMessage.includes("unique_pan")) {
                return res.error("PAN number already exists for another employee", 400);
            }

            if (error.sqlMessage.includes("unique_aadhaar")) {
                return res.error("Aadhaar number already exists for another employee", 400);
            }

            return res.error("Duplicate statutory data", 400);
        }

        console.error("Create Statutary Details Error:", error);
        return res.error("Failed to create Statutary Details", 500);
    }
}

const DOCUMENT_FIELDS = [
    "aadhaar_pdf",
    "pan_pdf",
    "bank_pdf",
    "resume_pdf",
    "relieving_pdf",
    "experience_pdf",
    "payslip_pdf"
];

const REQUIRED_DOCUMENTS = [
    "aadhaar_pdf",
    "pan_pdf",
    "bank_pdf",
    "resume_pdf"
];

const uploadEmployeeDocumentController = async (req, res) => {
    try {
        const employeeId = req.params.id;
        const status = req.body.status;

        if (!employeeId) {
            return res.error("Employee ID is required", 400);
        }

        if (!status || !["active", "inactive"].includes(status)) {
            return res.error("Invalid status value", 400);
        }

        const user_status = status === "active" ? 1 : 2;

        const files = req.files;

        const missingDocs = [];

        for (const field of REQUIRED_DOCUMENTS) {
            if (!files[field] || !files[field][0]) {
                missingDocs.push(field);
            }
        }

        if (missingDocs.length > 0) {
            return res.error(
                `Missing required documents: ${missingDocs.join(", ")}`,
                400
            );
        }

        if (!files || Object.keys(files).length === 0) {
            return res.error("No files uploaded", 400);
        }

        for (const field of DOCUMENT_FIELDS) {
            const fileArray = files[field];
            if (!fileArray || !fileArray[0]) continue;

            const file = fileArray[0];

            try {
                const existingDoc = await getUserDocumentByType(employeeId, field);

                if (existingDoc?.file_key) {
                    await cloudinary.uploader.destroy(existingDoc.file_key, {
                        resource_type: "raw"
                    });
                }

                const uploadResult = await cloudinary.uploader.upload(file.path, {
                    folder: `cloudynest_hrms/employees/${employeeId}`,
                    resource_type: "raw",
                    public_id: `${field}_${employeeId}`
                });

                await insertUserDocumentModel({
                    employee_id: employeeId,
                    document_type: field,
                    file_url: uploadResult.secure_url,
                    file_key: uploadResult.public_id,
                    uploaded_by: req.user?.id || null
                });

            } catch (err) {
                console.error(`Upload failed for ${field}:`, err);
            } finally {
                if (file.path && fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }
            }
        }

        // ✅ UPDATE STATUS HERE
        const updateId = await updateEmployeeStatus(employeeId, user_status);

        return res.success(updateId, "Documents uploaded & employee status updated successfully!");

    } catch (error) {
        console.error("Upload Documents Error:", error);
        return res.error("Failed to upload documents", 500);
    }
};


// Create Employee ENds
// ========GET API for  Starts

const getEmployeesListController = async (req, res) => {
    try {
        const { page, limit, search } = req.query;

        const employeesList = await getEmployeesListModel(page, limit, search);

        return res.success(employeesList, "Employees List fetched Successfully!")

    } catch (error) {
        console.log(error, "Failed to fetch employees list");
        return res.error(error, "Failed to fetch employees list")

    }
}

const getCompanyListWDepController = async (req, res) => {
    try {
        const companies = await getCompaniesWithDepModel();

        return res.success(companies, "Designation List fetched Successfully!");

    } catch (error) {
        console.log(error, "Failed to fetch designation list");

    }
}

const getLocationListwithComController = async (req, res) => {
    try {

        const id = req.params.id;

        const locationList = await getLocationListwithComModel(id);

        return res.success(locationList, "Location List Fetched Successfully!");
    } catch (error) {
        console.log(error, "Failed to fetch location list");

    }
}

const getDepartmentListWithDesController = async (req, res) => {
    try {
        const id = req.params.id;

        const departmentList = await getDepartmentWithDesModel(id)

        return res.success(departmentList, "Designation List fetched Successfully!");

    } catch (error) {
        console.log(error, "Failed to fetch designation list");

    }
}

const getDesignationListWithDesController = async (req, res) => {
    try {
        const id = req.params.id;

        const departmentList = await getDesignationWithLevService(id)

        return res.success(departmentList, "Designation List fetched Successfully!");

    } catch (error) {
        console.log(error, "Failed to fetch designation list");

    }
}

const getReferalUsersController = async (req, res) => {
    try {
        const users = await getReferalUsersModel();

        return res.success(users, "Referal users List fetched Successfully!");

    } catch (error) {
        console.log(error, "Failed to fetch referal users list");

    }
}

// ========GET API for  Ends

// Update Employee Starts

// get employee details starts

const getEmployeeDetailsController = async (req, res) => {
    try {
        const employee_id = req.params.id;

        const employeeDetails = await getEmployeeDetailsModel(employee_id);

        return res.success(employeeDetails, "Employee Details Fetched Sucessfully");

    } catch (error) {
        console.log(error, "failed to fetch employee details");
    }
}

const getEmployeeAddressController = async (req, res) => {
    try {
        const employeeId = req.params.id;

        const addressList = await getEmployeeAddressModel(employeeId);

        // ✅ Always send response
        if (!addressList) {
            return res.success(null, "No address found (draft)");
        }

        return res.success(addressList, "Fetched address successfully!");
    } catch (error) {
        console.log(error || "Failed to fetch the address");
        return res.error("Failed to fetch the address");
    }
};
const getEmployeeAccountsController = async (req, res) => {
    try {

        const employeeId = req.params.id;

        const accountDetails = await getEmployeeAccountModel(employeeId);

        return res.success(accountDetails, "Account details successfully")


    } catch (error) {
        console.log(error || "Failed to fetch the accounts");
        return res.error(error || "Failed to fetch the accounts");
    }
}

const getEmployeeStatutoryController = async (req, res) => {
    try {

        const employeeId = req.params.id;

        const accountDetails = await getEmployeeStatutoryModel(employeeId);

        return res.success(accountDetails, "Account details successfully")


    } catch (error) {
        console.log(error || "Failed to fetch the accounts");
        return res.error(error || "Failed to fetch the accounts");
    }
}
const getEmployeeDocumentController = async (req, res) => {
    try {

        const employeeId = req.params.id;

        const accountDetails = await getEmployeeDocumentModel(employeeId);

        return res.success(accountDetails, "Account details successfully")


    } catch (error) {
        console.log(error || "Failed to fetch the accounts");
        return res.error(error || "Failed to fetch the accounts");
    }
}

// get employee details ends

const updateBasicInfoController = async (req, res) => {
    try {
        const employeeId = req.params.id;
        let empData = req.body || {};
        const updated_by = req.user?.userId;

        console.log("BODY:", req.body);
        console.log("FILE:", req.file);

        if (!employeeId) {
            return res.error("Employee ID is required", 400);
        }

        // ❗ Remove empty / null / undefined values
        Object.keys(empData).forEach((key) => {
            if (
                empData[key] === "" ||
                empData[key] === null ||
                empData[key] === undefined
            ) {
                delete empData[key];
            }
        });

        if (Object.keys(empData).length === 0 && !req.file) {
            return res.error("No data provided to update", 400);
        }

        if (empData.email && !isValidEmail(empData.email)) {
            return res.error("Invalid email", 400);
        }

        if (empData.phone && !isValidPhone(empData.phone)) {
            return res.error("Invalid phone number", 400);
        }

        // ================= DUPLICATE CHECK =================
        if (empData.email || empData.phone) {
            const existingUser = await checkEmailOrPhoneExists(
                empData.email ?? null,
                empData.phone ?? null
            );

            if (existingUser && existingUser.employee_id != employeeId) {
                if (empData.email && existingUser.emp_email === empData.email) {
                    return res.error("Email already exists", 400);
                }

                if (empData.phone && existingUser.emp_phone === empData.phone) {
                    return res.error("Phone number already exists", 400);
                }
            }
        }

        // ================= VALIDATIONS =================

        if (empData.first_name && !isValidName(empData.first_name)) {
            return res.error("Invalid first name", 400);
        }

        if (empData.last_name && !isValidLastName(empData.last_name)) {
            return res.error("Invalid last name", 400);
        }



        if (empData.gender && !["Male", "Female", "Transgender"].includes(empData.gender)) {
            return res.error("Invalid gender", 400);
        }

        if (empData.marital_status && !["Single", "Married"].includes(empData.marital_status)) {
            return res.error("Invalid marital status", 400);
        }

        if (empData.joining_date && isNaN(Date.parse(empData.joining_date))) {
            return res.error("Invalid joining date", 400);
        }

        // ================= DATE VALIDATION =================
        if (empData.effective_from) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const effectiveFrom = new Date(empData.effective_from);

            if (isNaN(effectiveFrom.getTime())) {
                return res.error("Invalid effective from", 400);
            }

            if (effectiveFrom <= today) {
                return res.error("Effective from must be future date", 400);
            }

            if (empData.effective_to) {
                const effectiveTo = new Date(empData.effective_to);

                if (isNaN(effectiveTo.getTime())) {
                    return res.error("Invalid effective to", 400);
                }

                if (effectiveTo < effectiveFrom) {
                    return res.error("Effective to cannot be before effective from", 400);
                }
            }
        }

        // ================= OPTIONAL VALIDATION =================

        if (empData.nick_name && !isValidName(empData.nick_name)) {
            return res.error("Invalid nick name", 400);
        }

        if (empData.work_phone && !isValidPhone(empData.work_phone)) {
            return res.error("Invalid work phone", 400);
        }

        if (empData.emergency_contact_name && !isValidName(empData.emergency_contact_name)) {
            return res.error("Invalid emergency contact name", 400);
        }

        if (empData.emergency_contact_phone && !isValidPhone(empData.emergency_contact_phone)) {
            return res.error("Invalid emergency contact phone", 400);
        }

        if (empData.emergency_contact_relation && !isValidName(empData.emergency_contact_relation)) {
            return res.error("Invalid emergency contact relation", 400);
        }

        const validSources = ["Direct", "Referral", "Agency", "Campus"];

        if (empData.source_of_hire && !validSources.includes(empData.source_of_hire)) {
            return res.error("Invalid source of hire", 400);
        }

        if (empData.payroll_frequency && !["MONTHLY", "WEEKLY"].includes(empData.payroll_frequency)) {
            return res.error("Invalid payroll frequency", 400);
        }

        if (empData.experience_years && empData.experience_years < 0) {
            return res.error("Invalid experience years", 400);
        }

        if (
            empData.probation_end_date &&
            empData.joining_date &&
            empData.joining_date > empData.probation_end_date
        ) {
            return res.error("Probation end date must be after joining date", 400);
        }

        // ================= UPDATE =================
        if (Object.keys(empData).length > 0) {
            console.log(empData);

            await updateBasicInfoModel(employeeId, empData, updated_by);
        }

        // ================= SHIFT UPDATE =================
        if (
            empData.shift_id ||
            empData.effective_from ||
            empData.effective_to
        ) {
            await updateEmployeeShiftModel(
                employeeId,
                empData.shift_id,
                empData.effective_from,
                empData.effective_to,
                updated_by
            );
        }

        // ================= IMAGE UPDATE =================
        if (req.file) {
            try {
                const existingEmployee = await getEmployeeDetailsModel(employeeId);

                if (existingEmployee?.profile_image_file_key) {
                    await cloudinary.uploader.destroy(
                        existingEmployee.profile_image_file_key
                    );
                }

                const uploadResult = await cloudinary.uploader.upload(req.file.path, {
                    folder: `cloudynest_hrms/employees/${employeeId}`,
                    public_id: `employee_${employeeId}`,
                    transformation: [
                        { width: 500, height: 500, crop: "limit" },
                        { quality: "auto" },
                        { fetch_format: "auto" }
                    ]
                });

                await updateEmployeePhotoModel(
                    employeeId,
                    uploadResult.secure_url,
                    uploadResult.public_id
                );

            } catch (err) {
                console.error("Cloudinary Error:", err);
                return res.error("Image upload failed", 500);
            } finally {
                if (req.file?.path && fs.existsSync(req.file.path)) {
                    fs.unlinkSync(req.file.path);
                }
            }
        }

        return res.success(
            { employeeId },
            "Employee Basic Info updated successfully"
        );

    } catch (error) {
        console.error("Update Employee Basic Info Error:", error);
        return res.error("Failed to update employee Basic Info", 500);
    }
};


const updateEmployeeAddressController = async (req, res) => {
    try {
        const employeeId = req.params.id;
        const addressData = req.body;

        if (!employeeId) {
            return res.error("Employee ID is required", 400);
        }

        if (!addressData.presentAddress && !addressData.permanentAddress) {
            return res.error("At least one address is required", 400);
        }

        // ✅ VALIDATION
        if (addressData.presentAddress) {
            if (typeof addressData.presentAddress !== "object") {
                return res.error("Present address must be valid", 400);
            }

            const error = validateAddress(addressData.presentAddress, "Present");
            if (error) return res.error(error, 400);
        }

        if (addressData.permanentAddress) {
            if (typeof addressData.permanentAddress !== "object") {
                return res.error("Permanent address must be valid", 400);
            }

            const error = validateAddress(addressData.permanentAddress, "Permanent");
            if (error) return res.error(error, 400);
        }

        // ✅ UPDATE MODEL
        const result = await updateEmployeeAddressModel(addressData, employeeId);

        return res.success(result, "Employee Address Updated");

    } catch (error) {
        console.error("Update Employee Address Error:", error);
        return res.error("Failed to update employee address", 500);
    }
};


const updateEmployeeAccountsController = async (req, res) => {
    try {
        const employeeId = req.params.id;

        if (!employeeId) {
            return res.error("Employee ID is required", 400);
        }

        let employeeData = req.body;

        // ✅ Clean values
        const account_holder_name = employeeData.account_holder_name?.trim().toUpperCase();
        const account_number = employeeData.account_number?.toString().trim();
        const ifsc_code = employeeData.ifsc_code?.trim().toUpperCase();
        const bank_name = employeeData.bank_name?.trim();

        // ✅ Required check
        if (!account_holder_name || !account_number || !ifsc_code || !bank_name) {
            return res.error("All account fields are required", 400);
        }

        // ✅ Validation
        if (!isValidName(account_holder_name)) {
            return res.error("Invalid account holder name", 400);
        }

        if (!isValidAccountNumber(account_number)) {
            return res.error("Invalid account number", 400);
        }

        if (!isValidIFSC(ifsc_code)) {
            return res.error("Invalid IFSC code", 400);
        }

        if (!isValidName(bank_name)) {
            return res.error("Invalid bank name", 400);
        }

        // ✅ Use sanitized data
        employeeData = {
            account_holder_name,
            account_number,
            ifsc_code,
            bank_name
        };

        const accountUpdated = await updateAccountsDetailsModel(
            employeeData,
            employeeId
        );

        if (!accountUpdated) {
            return res.error("No data updated", 400);
        }

        return res.success(accountUpdated, "Employee Account Updated");

    } catch (error) {
        console.error("Update Employee Account Error:", error);
        return res.error("Failed to update employee Account", 500);
    }
};

const updateEmployeeStatutoryController = async (req, res) => {
    try {
        const employeeId = req.params.id;

        if (!employeeId) {
            return res.error("Employee ID is required", 400);
        }

        let statutoryData = req.body;

        let {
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
        } = statutoryData;

        // ✅ Normalize
        pan_number = pan_number ? String(pan_number).trim().toUpperCase() : null;
        aadhaar_number = aadhaar_number ? String(aadhaar_number).trim() : null;
        uan_number = uan_number ? String(uan_number).trim() : null;
        pf_number = pf_number ? String(pf_number).trim().toUpperCase() : null;
        esi_number = esi_number ? String(esi_number).trim() : null;

        statutoryData = {
            aadhaar_number,
            pan_number,
            uan_number,
            pf_number,
            esi_number,
            pf_applicable: pf_applicable ?? false,
            esi_applicable: esi_applicable ?? false,
            professional_tax_applicable: professional_tax_applicable ?? false,
            gratuity_applicable: gratuity_applicable ?? false,
            tds_applicable: tds_applicable ?? false
        };

        // ✅ Validation
        if (pan_number && !isValidPAN(pan_number)) {
            return res.error("Invalid PAN Number", 400);
        }

        if (aadhaar_number && !isValidAadhaar(aadhaar_number)) {
            return res.error("Invalid Aadhaar number", 400);
        }

        if (uan_number && !isValidUAN(uan_number)) {
            return res.error("Invalid UAN number", 400);
        }

        if (pf_number && !isValidPFNumber(pf_number)) {
            return res.error("Invalid PF number", 400);
        }

        if (esi_number && !isValidESINumber(esi_number)) {
            return res.error("Invalid ESI number", 400);
        }

        if (statutoryData.pf_applicable && !pf_number) {
            return res.error("PF number is required when PF is applicable", 400);
        }

        if (statutoryData.esi_applicable && !esi_number) {
            return res.error("ESI number is required when ESI is applicable", 400);
        }

        const result = await updateEmployeeStatutoryModel(employeeId, statutoryData);

        return res.success(result, "Statutory Details Updated");

    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {
            if (error.sqlMessage.includes("unique_pan")) {
                return res.error("PAN already exists", 400);
            }
            if (error.sqlMessage.includes("unique_aadhaar")) {
                return res.error("Aadhaar already exists", 400);
            }
            return res.error("Duplicate statutory data", 400);
        }

        console.error("Statutory Update Error:", error);
        return res.error("Failed to update statutory details", 500);
    }
};


const updateEmployeeDocumentController = async (req, res) => {
    try {
        const employeeId = req.params.id;
        const files = req.files;

        if (!employeeId) {
            return res.error("Employee ID is required", 400);
        }

        if (!files || Object.keys(files).length === 0) {
            return res.error("No files uploaded", 400);
        }

        for (const field of DOCUMENT_FIELDS) {

            const fileArray = files[field];
            if (!fileArray || !fileArray[0]) continue; // ✅ only update given files

            const file = fileArray[0];

            try {
                // 🔍 Check existing document
                const existingDoc = await getUserDocumentByType(employeeId, field);

                // 🗑 Delete old Cloudinary file
                if (existingDoc?.file_key) {
                    await cloudinary.uploader.destroy(existingDoc.file_key, {
                        resource_type: "raw"
                    });
                }

                // ☁ Upload new file
                const uploadResult = await cloudinary.uploader.upload(file.path, {
                    folder: `cloudynest_hrms/employees/${employeeId}`,
                    resource_type: "raw",
                    public_id: `${field}_${employeeId}_${Date.now()}`
                });

                // 🔄 Update or Insert
                if (existingDoc) {
                    await updateUserDocumentModel({
                        employee_id: employeeId,
                        document_type: field,
                        file_url: uploadResult.secure_url,
                        file_key: uploadResult.public_id,
                        uploaded_by: req.user?.id || null
                    });
                } else {
                    await insertUserDocumentModel({
                        employee_id: employeeId,
                        document_type: field,
                        file_url: uploadResult.secure_url,
                        file_key: uploadResult.public_id,
                        uploaded_by: req.user?.id || null
                    });
                }

            } catch (err) {
                console.error(`❌ Upload failed for ${field}:`, err);
            } finally {
                // 🧹 delete temp file
                if (file.path && fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }
            }
        }

        return res.success(true, "Documents updated successfully!");

    } catch (error) {
        console.error("Update Documents Error:", error);
        return res.error("Failed to update documents", 500);
    }
};

const updateEmployeeStatusController = async (req, res) => {
    try {


        const employeeId = req.params.id;
        const user_status = req.body.status;

        const updateId = await updateEmployeeStatus(employeeId, user_status);

        return res.success(updateId, "Employee status updated successfully!");


    } catch (error) {
        console.log(error, "failed to update employee status");
    }
}

// Update Employee Ends



module.exports = {
    createBasicInfoController,
    createEmployeeAddressController,
    createEmployeeAccountsController,
    createEmployeeStatutoryController,
    uploadEmployeeDocumentController,
    getEmployeesListController,
    getCompanyListWDepController,
    getDepartmentListWithDesController,
    getLocationListwithComController,
    getDesignationListWithDesController,
    getReferalUsersController,
    getEmployeeDetailsController,
    getEmployeeAddressController,
    getEmployeeAccountsController,
    getEmployeeStatutoryController,
    getEmployeeDocumentController,
    updateBasicInfoController,
    updateEmployeeAddressController,
    updateEmployeeAccountsController,
    updateEmployeeStatutoryController,
    updateEmployeeDocumentController,
    updateEmployeeStatusController
}