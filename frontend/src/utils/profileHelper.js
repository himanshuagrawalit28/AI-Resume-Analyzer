const isValidUrl = (raw) => {
  const val = String(raw || "").trim();
  if (!val) return true;
  const candidate = /^https?:\/\//i.test(val) ? val : `https://${val}`;
  try {
    const parsed = new URL(candidate);
    return parsed.hostname.includes(".");
  } catch {
    return false;
  }
};

export const validateProfileForm = (formData) => {
  const errors = [];

  if (!formData.name || !formData.name.trim()) {
    errors.push("Full Name is required.");
  } else if (formData.name.trim().length > 100) {
    errors.push("Full Name cannot exceed 100 characters.");
  }

  if (formData.phone && formData.phone.trim()) {
    const digits = formData.phone.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      errors.push("Please enter a valid phone number (7–15 digits).");
    }
  }

  if (!isValidUrl(formData.github)) {
    errors.push("GitHub URL looks invalid (e.g. https://github.com/username).");
  }
  if (!isValidUrl(formData.linkedin)) {
    errors.push("LinkedIn URL looks invalid (e.g. https://linkedin.com/in/username).");
  }
  if (!isValidUrl(formData.portfolio)) {
    errors.push("Portfolio URL looks invalid (e.g. https://yourdomain.com).");
  }

  const currentYear = new Date().getFullYear();
  (formData.education || []).forEach((edu, idx) => {
    if (edu.graduationYear !== "" && edu.graduationYear !== undefined && edu.graduationYear !== null) {
      const y = Number(edu.graduationYear);
      if (Number.isNaN(y) || y < 1960 || y > currentYear + 8) {
        errors.push(`Education #${idx + 1}: Graduation year must be between 1960 and ${currentYear + 8}.`);
      }
    }
  });

  (formData.projects || []).forEach((proj, idx) => {
    if (proj.link && !isValidUrl(proj.link)) {
      errors.push(`Project #${idx + 1}: Link looks invalid.`);
    }
  });

  (formData.certifications || []).forEach((cert, idx) => {
    if (cert.link && !isValidUrl(cert.link)) {
      errors.push(`Certification #${idx + 1}: Credential URL looks invalid.`);
    }
  });

  return errors;
};

export const calculateProfileCompletion = (formData, hasMasterResume = false) => {
  const checks = [
    {
      label: "Personal info",
      done: Boolean(formData.name?.trim() && formData.headline?.trim() && formData.phone?.trim() && formData.location?.trim()),
    },
    { label: "Summary", done: Boolean(formData.bio?.trim().length >= 20) },
    {
      label: "Education",
      done: (formData.education || []).some((e) => e.institution?.trim() && e.degree?.trim()),
    },
    { label: "Skills", done: (formData.skills || []).length >= 3 },
    {
      label: "Projects",
      done: (formData.projects || []).some((p) => p.title?.trim()),
    },
    {
      label: "Experience",
      done: (formData.experience || []).some((e) => e.role?.trim() && e.company?.trim()),
    },
    {
      label: "Certifications",
      done: (formData.certifications || []).some((c) => c.name?.trim()),
    },
    {
      label: "Links",
      done: Boolean(formData.github?.trim() || formData.linkedin?.trim() || formData.portfolio?.trim()),
    },
    {
      label: "Job preferences",
      done: Boolean(
        (formData.preferredLocations || []).length > 0 &&
          formData.preferredJobType &&
          formData.expectedSalary?.trim()
      ),
    },
    { label: "Master resume", done: Boolean(hasMasterResume) },
  ];

  const completed = checks.filter((c) => c.done).length;
  const percentage = Math.round((completed / checks.length) * 100);
  const missing = checks.filter((c) => !c.done).map((c) => c.label);

  return { percentage, completed, total: checks.length, checks, missing };
};
