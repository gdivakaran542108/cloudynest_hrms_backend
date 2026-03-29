const express = require('express');
const { getOrganisationController,
  updateOrganisationController,
  createCompanyController,
  updateCompanyController,
  getCompaniesListController,
  getCompanyDetails,
  createCompanyLocationController,
  fetchCompanyController,
  companyLocationListController,
  updateCompanyLocationController,
  fetchCompanyLocationController,
  companyLocationSearchController,
  removeCompanyLocationController,
  getCompanyDepartmentListController,
  insertCompanyDepartmentController,
  getDepartmentListController,
  insertDepartmentDesgController,
  getDesignationLevelListController,
  getDepartmentDesignationListController,
  updateCompanyDepartmentController,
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
  organisationNavController,
} = require('../controllers/organisationController');

const multer = require("multer");

const upload = multer({
  dest: "uploads/",   // 👈 this saves file temporarily in folder
  limits: { fileSize: 5 * 1024 * 1024 }
});


const router = express.Router();

// Organisation Details
router.get('/orgDetails', getOrganisationController);
router.post(
  "/saveOrg",
  upload.single("org_logo"),
  updateOrganisationController
);


// Company Details Starts
router.post('/createCompany',
  upload.single("company_logo"),
  createCompanyController);

router.put(
  "/updateCompany/:id",
  upload.single("company_logo"),
  updateCompanyController
);

router.get("/getCompaniesList", getCompaniesListController);
router.get("/getCompanyDetail/:id", getCompanyDetails);

// Company Details End


// Company Location Starts

router.get("/companyLocations", fetchCompanyController);
router.post("/companyLocations/create", createCompanyLocationController);
router.get("/companyLocations/list", companyLocationListController);
router.get("/companyLocations/single/:id", fetchCompanyLocationController);
router.put("/companyLocations/update/:id", updateCompanyLocationController);
router.get("/companyLocations/search", companyLocationSearchController);
router.put("/companyLocations/remove/:id", removeCompanyLocationController);

// Company Location Ends


// Department and Designations Starts

router.get("/companiesDepList", getCompanyDepartmentListController);
router.post("/department/insert", insertCompanyDepartmentController);
router.get("/department/get/:id", getDepartmentDetailsController);
router.put("/department/update", updateCompanyDepartmentController);
router.put("/department/updateStatus", updateDepartmentStatusController);
router.put("/department/remove", removeDepartmentStatusController);

router.put("/designation/update", updateDesignationController);
router.post("/designation/create", insertDepartmentDesgController);
router.put("/designation/updateStatus", updateDesignationStatusController);
router.put("/designation/remove", removeDesignationStatusController);
router.get("/designation/details/:id", fetchDesignationDetailsController);

router.get("/departmentDesignation/list/:id", getDepartmentDesignationListController);
router.get("/department/list/:id", getDepartmentListController);
router.get("/designation/levelList", getDesignationLevelListController);

// Department and Designations Ends


// Shift Configuration Starts

router.post("/shift/create", createShiftController);
router.get("/shift/list", getShiftListController);
router.get("/shift/search/:search", searchShiftController);
router.get("/shift/details/:id", fetchShiftDetailsController);
router.put("/shift/update/:shift_id", updateShiftController);
router.put("/shift/remove", removeShiftController);

// Shift Configuration Ends



// Organisational Valid Starts

router.get("/checkNav",organisationNavController);

// Organisational Valid Ends

module.exports = router;
