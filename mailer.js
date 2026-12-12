const { Resend } = require("resend");

// Si hay una API Key, la usa. Si no, no hace nada (para que no crashee).
let resend = null;
if (process.env.RESEND_API_KEY) {
    resend = new Resend(process.env.RESEND_API_KEY);
}

module.exports = {
    sendEmail: async (to, subject, html) => {
        if (!resend) {
            console.log("Correo omitido: Falta la API Key de Resend.");
            return;
        }
        await resend.emails.send({
            from: "onboarding@resend.dev",
            to: to,
            subject: subject,
            html: html
        });
    }
};