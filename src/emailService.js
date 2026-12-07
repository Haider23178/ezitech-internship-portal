export const sendStatusEmail = async (applicant, newStatus) => {
  console.log("Mock Email Notification");
  console.log("To:", applicant.email);
  console.log("Subject: Internship Application Status Update");
  console.log(
    `Dear ${applicant.full_name}, your application status has been changed to ${newStatus}.`
  );

  return {
    success: true,
    message: "Mock email notification generated successfully!",
  };
};