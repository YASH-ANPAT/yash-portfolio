export const contactInitialValues = {
  name: "",
  email: "",
  subject: "",
  message: "",
  company: "",
};

export const contactFieldLimits = {
  name: 80,
  email: 160,
  subject: 140,
  messageMinLength: 20,
  message: 2000,
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContact(values = {}) {
  const errors = {};
  const name = typeof values.name === "string" ? values.name.trim() : "";
  const email = typeof values.email === "string" ? values.email.trim() : "";
  const subject = typeof values.subject === "string" ? values.subject.trim() : "";
  const message = typeof values.message === "string" ? values.message.trim() : "";

  if (name.length < 2) {
    errors.name = "Please enter a name with at least 2 characters.";
  } else if (name.length > contactFieldLimits.name) {
    errors.name = `Name must be ${contactFieldLimits.name} characters or fewer.`;
  }
  if (!email) {
    errors.email = "Please enter your email.";
  } else if (email.length > contactFieldLimits.email) {
    errors.email = `Email must be ${contactFieldLimits.email} characters or fewer.`;
  } else if (!emailPattern.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (subject.length < 2) {
    errors.subject = "Please add a subject with at least 2 characters.";
  } else if (subject.length > contactFieldLimits.subject) {
    errors.subject = `Subject must be ${contactFieldLimits.subject} characters or fewer.`;
  }
  if (message.length < contactFieldLimits.messageMinLength) {
    errors.message = `Please use at least ${contactFieldLimits.messageMinLength} characters.`;
  } else if (message.length > contactFieldLimits.message) {
    errors.message = `Please use ${contactFieldLimits.messageMinLength} to ${contactFieldLimits.message} characters.`;
  }

  return errors;
}

export function createMailtoUrl(values) {
  const body = [
    `Name: ${values.name.trim()}`,
    `Email: ${values.email.trim()}`,
    "",
    values.message.trim(),
  ].join("\n");

  return `mailto:anpatyash16@gmail.com?subject=${encodeURIComponent(
    values.subject.trim()
  )}&body=${encodeURIComponent(body)}`;
}
