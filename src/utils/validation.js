// ================= NAME VALIDATION (Improved) =================
// Rules:
// - Only alphabets and single spaces between words
// - Minimum 2 letters
// - Cannot start or end with space
// - No multiple consecutive spaces
const isValidName = (name) => {

  const value = String(name).trim();

  // Must be at least 2 characters
  if (value.length < 2) return false;

  // Allow letters with 1–4 spaces between words
  const nameRegex = /^[A-Za-z]+( {1,4}[A-Za-z]+)*$/;
  if (!nameRegex.test(value)) return false;

  // Prevent same character repeating more than 3 times
  const repeatedCharRegex = /(.)\1{3,}/;
  if (repeatedCharRegex.test(value)) return false;

  return true;
};


const isValidLastName = (name) => {
  if (!name) return false;

  const value = name.trim();

  // ✅ Allow minimum 1 character (fix for single-letter last names)
  if (value.length < 1) return false;

  // ✅ Allow alphabets with single spaces between words
  const nameRegex = /^[A-Za-z]+( [A-Za-z]+)*$/;
  if (!nameRegex.test(value)) return false;

  // ✅ Prevent excessive repeated characters (e.g., AAAAA)
  const repeatedCharRegex = /(.)\1{3,}/;
  if (repeatedCharRegex.test(value)) return false;

  return true;
};


// ================= PHONE VALIDATION (India) =================
// Must start with 6, 7, 8, or 9
// Must contain exactly 10 digits
// Example valid: 9876543210
// Example invalid: 1234567890
const isValidPhone = (phone) => {
  const value = String(phone).trim();

  // ✅ basic format check
  const phoneRegex = /^[6-9]\d{9}$/;

  // ❌ reject same repeated digits
  const allSameDigits = /^(\d)\1{9}$/;

  if (!phoneRegex.test(value)) return false;
  if (allSameDigits.test(value)) return false;

  return true;
};


// ================= WEBSITE VALIDATION =================
// Allows optional http:// or https://
// Requires valid domain
// Example valid: https://cloudynest.in
// Example valid: cloudynest.in
const isValidWebsite = (website) => {
  const websiteRegex = /^(https?:\/\/)?([\w\d-]+\.)+[\w-]{2,}(\/.*)?$/;
  return websiteRegex.test(website.trim());
};


// ================= EMAIL VALIDATION =================
// Basic email format check
// Example valid: test@gmail.com
// Example invalid: test@gmail
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};


// ================= PASSWORD VALIDATION =================
// Minimum 6 characters required
// (You can upgrade this later for stronger rules)
const isValidPassword = (password) => {
  return password.length >= 6;
};


// ================= OTP VALIDATION =================
// Must be exactly 6 digits
// Example valid: 123456
// Example invalid: 12345 or 1234567
const isValidOtp = (otp) => {
  return /^\d{6}$/.test(otp.trim());
};


// ================= GST VALIDATION (India) =================
// Format: 22AAAAA0000A1Z5
// Structure:
// - 2 digits (state code)
// - 5 letters
// - 4 digits
// - 1 letter
// - 1 entity code
// - 1 'Z'
// - 1 checksum character
const isValidGST = (gst) => {
  const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  return gstRegex.test(gst.trim().toUpperCase());
};


// ================= PAN VALIDATION (India) =================
// Format: ABCDE1234F
// Structure:
// - 5 uppercase letters
// - 4 digits
// - 1 uppercase letter
const isValidPAN = (pan) => {
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  return panRegex.test(pan.trim().toUpperCase());
};

// ================= ADDRESS VALIDATION =================
// Rules:
// - Must not be empty
// - Minimum 5 characters
// - Maximum 255 characters
// - Allows letters, numbers, spaces
// - Allows comma (,), dot (.), slash (/), hyphen (-) not multiple

const isValidAddress = (address) => {

  const value = String(address).trim();

  // 1️⃣ Empty check
  if (!value) return false;

  // 2️⃣ Length validation
  if (value.length < 5 || value.length > 255) return false;

  // 3️⃣ Allowed characters
  const allowedRegex = /^[A-Za-z0-9\s,./-]+$/;
  if (!allowedRegex.test(value)) return false;

  // 4️⃣ Prevent multiple special characters (.. ,, // --)
  const multipleSpecialRegex = /([,./-])\1+/;
  if (multipleSpecialRegex.test(value)) return false;

  // 5️⃣ Prevent same character repeating more than 3 times
  const repeatedCharRegex = /(.)\1{3,}/;
  if (repeatedCharRegex.test(value)) return false;

  return true;
};

// ================= CITY / STATE VALIDATION =================
// Rules:
// - Only letters
// - Single space between words
// - Optional dot (.) and hyphen (-)
// - Minimum 2 characters
// - No multiple consecutive spaces

const isValidCityOrState = (value) => {

  const input = String(value).trim();

  // Minimum length
  if (input.length < 2) return false;

  // Allow letters with space . -
  const regex = /^[A-Za-z]+([ .-][A-Za-z]+)*$/;
  if (!regex.test(input)) return false;

  // Prevent same character repeating more than 3 times
  const repeatedCharRegex = /(.)\1{3,}/;
  if (repeatedCharRegex.test(input)) return false;

  return true;
};

// ================= PINCODE VALIDATION (India) =================
// Format: 6 digits
// Rules:
// - Must be exactly 6 digits
// - Only numbers allowed
// - Cannot start with 0

const isValidPincode = (pincode) => {
  const pincodeRegex = /^[1-9][0-9]{5}$/;
  return pincodeRegex.test(String(pincode).trim());
};


// ================= TIME VALIDATION =================
// Format: HH:MM:SS (24-hour format)
// Rules:
// - Must be in 24-hour format
// - Hours: 00 - 23
// - Minutes: 00 - 59
// - Seconds: 00 - 59
// - Must follow HH:MM:SS structure

const isValidTime = (time) => {
  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/;
  return timeRegex.test(String(time).trim());
};


// ================= MINUTES VALIDATION =================
// Used for fields like: break_minutes, late_allowance, early_exit_allowance
// Rules:
// - Must be a number
// - Only positive integers allowed
// - Value must be between 1 and 120 minutes
// - No decimals or special characters

const isValidMinutes = (minutes) => {
  const minuteRegex = /^(?:[1-9]|[1-9][0-9]|1[01][0-9]|120)$/;
  return minuteRegex.test(String(minutes).trim());
};


// ================= EMPLOYEE PREFIX VALIDATION =================
// Rules:
// - Only uppercase letters
// - Minimum 2 characters
// - Maximum 10 characters
// - No numbers or special characters

const isValidEmployeePrefix = (prefix) => {

  const value = String(prefix).trim();

  // Length validation
  if (value.length < 2 || value.length > 10) return false;

  // Only uppercase alphabets
  const prefixRegex = /^[A-Z]+$/;
  if (!prefixRegex.test(value)) return false;

  return true;
};


const validateAddress = (location, type) => {
  const requiredFields = ["address", "area", "city", "state", "country", "pincode"];

  for (let field of requiredFields) {
    if (!location[field] || location[field].toString().trim() === "") {
      return `${type} ${field} is required`;
    }
  }

  const { address: addrLine, area, city, state, country, pincode } = location;

  if (!isValidAddress(addrLine)) return `Invalid ${type} address`;
  if (!isValidCityOrState(area)) return `Invalid ${type} area`;
  if (!isValidCityOrState(city)) return `Invalid ${type} city`;
  if (!isValidCityOrState(state)) return `Invalid ${type} state`;
  if (!isValidCityOrState(country)) return `Invalid ${type} country`;
  if (!isValidPincode(pincode)) return `Invalid ${type} pincode`;

  return null;
};

// ================= ACCOUNT NUMBER VALIDATION =================
// Rules:
// - Only digits allowed
// - Length: 9 to 18 digits
// - No spaces or special characters

const isValidAccountNumber = (accountNumber) => {
  const value = String(accountNumber).trim();
  const accountRegex = /^[0-9]{9,18}$/;
  return accountRegex.test(value);
};

// ================= IFSC CODE VALIDATION =================
// Format: SBIN0001234
// Rules:
// - First 4 characters: alphabets
// - 5th character: 0
// - Last 6: alphanumeric

const isValidIFSC = (ifsc) => {
  const value = String(ifsc).trim().toUpperCase();
  const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
  return ifscRegex.test(value);
};

// ================= AADHAAR VALIDATION =================
// Rules:
// - Exactly 12 digits
// - Only numbers
// - Cannot start with 0 (optional strict)

const isValidAadhaar = (aadhaar) => {
  const value = String(aadhaar).trim();
  const aadhaarRegex = /^[2-9][0-9]{11}$/; // safer (avoid starting with 0/1)
  return aadhaarRegex.test(value);
};

// ================= UAN VALIDATION =================
// Rules:
// - Exactly 12 digits
// - Only numbers

const isValidUAN = (uan) => {
  const value = String(uan).trim();
  const uanRegex = /^[0-9]{12}$/;
  return uanRegex.test(value);
};

// ================= PF NUMBER VALIDATION =================
// Rules:
// - Alphanumeric
// - Length: 15 to 25 characters

const isValidPFNumber = (pf) => {
  const value = String(pf).trim().toUpperCase();
  const pfRegex = /^[A-Z0-9]{15,25}$/;
  return pfRegex.test(value);
};

// ================= ESI NUMBER VALIDATION =================
// Rules:
// - Exactly 10 digits
// - Only numbers

const isValidESINumber = (esi) => {
  const value = String(esi).trim();
  const esiRegex = /^[0-9]{10}$/;
  return esiRegex.test(value);
};


// ================= EXPORT ALL =================
module.exports = {
  isValidEmail,
  isValidPassword,
  isValidOtp,
  isValidName,
  isValidLastName,
  isValidPhone,
  isValidWebsite,
  isValidGST,
  isValidPAN,
  isValidAddress,
  isValidCityOrState,
  isValidPincode,
  isValidTime,
  isValidMinutes,
  isValidEmployeePrefix,
  validateAddress,
  isValidAccountNumber,
  isValidIFSC,
  isValidAadhaar,
  isValidUAN,
  isValidPFNumber,
  isValidESINumber
};