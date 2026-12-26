const sendEmail = async (to, subject, text) => {
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "accept": "application/json",
        "api-key": process.env.BREVO_API_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: "Krikbuzz Live",
          email: process.env.SMTP_EMAIL,
        },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Brevo email sending failed");
    }

    console.log("Email sent through Brevo:", data.messageId);
    return data;
  } catch (error) {
    console.error("Brevo API Error:", error.message);
    throw error;
  }
};

module.exports = sendEmail;