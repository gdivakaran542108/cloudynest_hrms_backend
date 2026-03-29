const express = require('express');


const multer = require("multer");
const {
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
} = require('../controllers/employeeController');

const upload = multer({
  dest: "uploads/",   // 👈 this saves file temporarily in folder
  limits: { fileSize: 5 * 1024 * 1024 }
});

const router = express.Router();

// Create Employee Start

router.post("/employees/BasicInfo", upload.single("profile_pic"), createBasicInfoController);
router.post("/employees/address/:id", createEmployeeAddressController);
router.post("/employees/account/:id", createEmployeeAccountsController);
router.post("/employees/statutory/:id", createEmployeeStatutoryController);
router.post(
  "/employees/documents/:id",
  upload.fields([
    { name: "aadhaar_pdf", maxCount: 1 },
    { name: "pan_pdf", maxCount: 1 },
    { name: "bank_pdf", maxCount: 1 },
    { name: "resume_pdf", maxCount: 1 },
    { name: "relieving_pdf", maxCount: 1 },
    { name: "experience_pdf", maxCount: 1 },
    { name: "payslip_pdf", maxCount: 1 },
  ]),
  uploadEmployeeDocumentController
);

// Create Employee Ends

// Employee LIst GET API Starts

router.get("/employees/List", getEmployeesListController);
router.get("/employees/CompanyList", getCompanyListWDepController);
router.get("/employees/CompanyLocationList/:id", getLocationListwithComController);
router.get("/employees/departmentList/:id", getDepartmentListWithDesController);
router.get("/employees/designation/:id", getDesignationListWithDesController);
router.get("/employees/referral", getReferalUsersController);

// Employee LIst GET API Ends


// Update Employee Starts

// get employee details starts

router.get("/employees/empDetails/:id", getEmployeeDetailsController);
router.get("/employees/empAddress/:id", getEmployeeAddressController);
router.get("/employees/empAccount/:id", getEmployeeAccountsController);
router.get("/employees/empStatutory/:id", getEmployeeStatutoryController);
router.get("/employees/empDocument/:id", getEmployeeDocumentController);

// get employee details endss

router.put("/employees/updateBasicInfo/:id", upload.single("profile_pic"), updateBasicInfoController);
router.put("/employees/updateAddress/:id", updateEmployeeAddressController);
router.put("/employees/updateAccount/:id", updateEmployeeAccountsController);
router.put("/employees/updateStatutory/:id", updateEmployeeStatutoryController);
router.post(
  "/employees/updateDocuments/:id",
  upload.fields([
    { name: "aadhaar_pdf", maxCount: 1 },
    { name: "pan_pdf", maxCount: 1 },
    { name: "bank_pdf", maxCount: 1 },
    { name: "resume_pdf", maxCount: 1 },
    { name: "relieving_pdf", maxCount: 1 },
    { name: "experience_pdf", maxCount: 1 },
    { name: "payslip_pdf", maxCount: 1 },
  ]),
  updateEmployeeDocumentController
);

router.put("/employees/updateStatus/:id", updateEmployeeStatusController);


// Update Employee Ends

module.exports = router;