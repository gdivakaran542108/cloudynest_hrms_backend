const mailer = require('nodemailer');

const transporter = mailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const sendOTPEmail = async (to, otp) => {
    await transporter.sendMail({
        from: `"Cloudynest HRMS" <${process.env.EMAIL_USER}>`,
        to,
        subject: "Your Secure OTP Verification Code",
        html: `
        <div style="margin:0; padding:30px; background-color:#f4f6f8; font-family:Arial, sans-serif;">
            
            <!-- Container -->
            <div style="max-width:600px; margin:40px auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.08);">
                
                <!-- Header -->
                <div style="background-color:#FFFEDA; padding:20px; text-align:center;">
                    <h1 style="color:#128ece; margin:0; font-size:22px;">Cloudynest HRMS</h1>
                    <p style="color:#e00983; margin:5px 0 0; font-size:14px;">
                        Secure Employee Management System
                    </p>
                </div>

                <!-- Body -->
                <div style="padding:30px; text-align:center;">
                    <h2 style="margin:0; color:#111827;">Verify Your Identity</h2>
                    <p style="color:#6b7280; font-size:14px; margin-top:10px;">
                        Use the OTP below to complete your verification process.
                    </p>

                    <!-- OTP Box -->
                    <div style="margin:25px 0;">
                        <span style="
                            display:inline-block;
                            background:#f1f5f9;
                            padding:15px 25px;
                            font-size:28px;
                            letter-spacing:6px;
                            font-weight:bold;
                            color:#111827;
                            border-radius:8px;
                            border:1px dashed #cbd5e1;
                        ">
                            ${otp}
                        </span>
                    </div>

                    <p style="color:#ef4444; font-size:13px; margin:0;">
                        ⏳ This OTP is valid for 5 minutes
                    </p>

                    <p style="color:#6b7280; font-size:13px; margin-top:15px;">
                        Do not share this code with anyone for security reasons.
                    </p>
                </div>

                <!-- Divider -->
                <div style="height:1px; background:#e5e7eb;"></div>

                <!-- Footer -->
                <div style="padding:20px; text-align:center;">
                    <p style="margin:0; font-size:12px; color:#9ca3af;">
                        If you didn’t request this, you can safely ignore this email.
                    </p>

                    <p style="margin:10px 0 0; font-size:12px; color:#9ca3af;">
                        © ${new Date().getFullYear()} Cloudynest HRMS. All rights reserved.
                    </p>
                </div>
            </div>
        </div>
        `
    });
};

module.exports ={
    sendOTPEmail
}