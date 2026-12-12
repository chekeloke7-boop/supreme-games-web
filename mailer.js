const { Resend } = require('resend');
require('dotenv').config();

const resend = new Resend(process.env.RESEND_API_KEY);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;

async function sendNotification(type, data) {
    try {
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; background-color: #09090b; color: #ffffff; padding: 20px; border-radius: 8px;">
                <h2 style="color: #8b5cf6;">New Submission: ${type}</h2>
                <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
                    ${Object.entries(data).map(([key, value]) => `
                        <tr>
                            <td style="padding: 8px; border-bottom: 1px solid #333; font-weight: bold; color: #a1a1aa;">${key}:</td>
                            <td style="padding: 8px; border-bottom: 1px solid #333;">${value}</td>
                        </tr>
                    `).join('')}
                </table>
                <p style="margin-top: 20px; font-size: 12px; color: #71717a;">Received on: ${new Date().toLocaleString()}</p>
            </div>
        `;

        await resend.emails.send({
            from: 'Supreme Games <onboarding@resend.dev>', // Cambiar cuando verifiques dominio
            to: ADMIN_EMAIL,
            subject: `[Supreme Games] New ${type}`,
            html: htmlContent
        });
        console.log(`✅ Email enviado al admin sobre: ${type}`);
    } catch (error) {
        console.error("❌ Error enviando email:", error);
    }
}

module.exports = { sendNotification };
