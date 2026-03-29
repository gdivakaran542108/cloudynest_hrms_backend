

const jwt = require("jsonwebtoken");
const {
    verifyLogin,
    sentOtpToService,
    verifyOtpService,
    resetPasswordService
} = require('../services/auth.service');
const { isValidEmail, isValidPassword, isValidOtp } = require('../utils/validation');

const verifyLoginController = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.error('Email and password are required', 400);
        }

        if (!isValidEmail(email)) {
            return res.error('Invalid email format', 400);
        }

        if (!isValidPassword(password)) {
            return res.error('Password must be at least 8 characters', 400);
        }

        const loginData = await verifyLogin(email, password);

        if (!loginData) {
            return res.error('Invalid email or password', 401);
        }

        if (loginData.inactive) {
            return res.error('Your account is inactive. Please contact admin.', 403);
        }

        if (loginData.draft) {
            return res.error('Your account is not yet active. Please wait for admin to complete the setup.', 403);
        }

        if (loginData.retired) {
            return res.error('Your account is no longer active. Thank you for your time with us.', 403);
        }

        if (loginData.terminated) {
            return res.error('Access denied. Your account has been terminated.', 403);
        }



        const { user, accessToken, refreshToken } = loginData;


        // Inactive user check (if service throws error, catch handles)
        // if (user.employee_status === "INACTIVE") {
        //     return res.error('Account is inactive', 403);
        // }

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: false, // true in production
            sameSite: "lax",
        });

        return res.success(
            { user, accessToken },
            "Login successful"
        );

    } catch (err) {
        console.error('Login Error:', err.message);
        return res.error('Internal Server Error', 500);
    }
};



const forgotPasswordController = async (req, res) => {
    try {
        const email = req.body.email?.toLowerCase().trim();

        if (!email) {
            return res.error('Email is required', 400);
        }

        if (!isValidEmail(email)) {
            return res.error('Invalid email format', 400);
        }

        const result = await sentOtpToService(email);

        if (!result) {
            return res.error('Email not registered', 404);
        }

        if (result.inactive) {
            return res.error('Your account is inactive. Please contact admin.', 403);
        }

        if (result.draft) {
            return res.error('Your account is not yet active. Please wait for admin to complete the setup.', 403);
        }

        if (result.retired) {
            return res.error('Your account is no longer active. Thank you for your time with us.', 403);
        }

        if (result.terminated) {
            return res.error('Access denied. Your account has been terminated.', 403);
        }

        return res.success(null, 'OTP sent to registered email');

    } catch (err) {
        console.error(err);
        return res.error('Internal Server Error', 500);
    }
};


const verifyOtpController = async (req, res) => {
    try {

        const email = req.body.email?.toLowerCase().trim();
        const otp = req.body.otp?.trim();

        // Basic validation
        if (!email) {
            return res.error("Email is required", 400);
        }

        if (!otp) {
            return res.error("OTP is required", 400);
        }

        if (!isValidEmail(email)) {
            return res.error("Invalid email format", 400);
        }

        if (!/^\d{6}$/.test(otp)) {
            return res.error("OTP must be 6 digits", 400);
        }

        const result = await verifyOtpService(email, otp);

        if (!result.success) {
            return res.error(result.message, result.status);
        }

        return res.success(null, "OTP verified successfully");

    } catch (err) {
        console.error("Verify OTP Error:", err);
        return res.error("Internal Server Error", 500);
    }
};


const resetPasswordController = async (req, res) => {
    try {
        const { email, newPassword } = req.body;

        if (!email || !newPassword) {
            return res.error('Email and new password are required', 400);
        } else if (!isValidPassword(newPassword)) {
            return res.error('Password must be at least 6 characters', 400);
        }

        await resetPasswordService(email, newPassword);

        return res.success(null, 'Password reset successfully');

    } catch (err) {
        console.error(err);
        return res.error(err.message || 'Internal Server Error', 500);
    }
};

const refreshTokenController = async (req, res) => {
    try {

        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({ message: "Refresh token missing" });
        }

        const decoded = jwt.verify(
            refreshToken,
            process.env.JWT_REFRESH_SECRET
        );

        const newAccessToken = jwt.sign(
            {
                userId: decoded.userId,
                role: decoded.role
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES }
        );

        return res.json({ accessToken: newAccessToken });

    } catch (err) {
        return res.status(403).json({ message: "Invalid or expired refresh token" });
    }
};




module.exports = {
    verifyLoginController,
    forgotPasswordController,
    verifyOtpController,
    resetPasswordController,
    refreshTokenController
};
