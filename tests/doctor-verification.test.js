const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const { doctorApplicationSchema, doctorRegistrationSchema } = require("../lib/validations");
const { encryptCnic, decryptCnic, encryptDocument, decryptDocument, sanitizeProvider } = require("../lib/doctorPrivacy");

const validApplication = {
  name: "Ayesha Khan",
  email: "doctor@example.pk",
  password: "Doctor123",
  phone: "+92 300 1234567",
  city: "Lahore",
  province: "Punjab",
  fatherName: "Muhammad Khan",
  cnic: "35202-1234567-1",
  dateOfBirth: "1990-04-15",
  gender: "Female",
  residentialAddress: "House 1, Lahore",
  pmdcNumber: " pmdc-12345-p ",
  medicalQualification: "MBBS",
  medicalCollege: "King Edward Medical University",
  graduationYear: String(new Date().getFullYear() - 10),
  doctorType: "SPECIALIST",
  specialty: "Cardiology",
  postgraduateQualification: "FCPS",
  experienceYears: "8",
  hospitalName: "",
  consultationType: "BOTH",
  consultationFee: "2500",
  language: "en",
};

describe("Doctor verification application", () => {
  test("accepts a minimal doctor registration and normalizes PMDC number", () => {
    const result = doctorRegistrationSchema.safeParse({
      name: "Ayesha Khan",
      email: "doctor@example.pk",
      password: "Doctor123",
      confirmPassword: "Doctor123",
      phone: "+92 300 1234567",
      city: "Lahore",
      province: "Sindh",
      pmdcNumber: " pmdc-12345-p ",
      professionalQualification: "MBBS, FCPS",
      consentAccurate: true,
    });
    assert.equal(result.success, true);
    assert.equal(result.data.pmdcNumber, "PMDC-12345-P");
    assert.equal(result.data.specialty, "");
    assert.equal(result.data.province, "Sindh");
    assert.equal(result.data.language, "en");
  });

  test("rejects doctor password mismatch and missing accuracy consent", () => {
    const input = {
      name: "Ayesha Khan",
      email: "doctor@example.pk",
      password: "Doctor123",
      confirmPassword: "Different123",
      phone: "+92 300 1234567",
      city: "Lahore",
      province: "Punjab",
      pmdcNumber: "PMDC-12345",
      professionalQualification: "MBBS",
      consentAccurate: false,
    };
    const result = doctorRegistrationSchema.safeParse(input);
    assert.equal(result.success, false);
    assert.ok(result.error.errors.some((issue) => issue.path[0] === "confirmPassword"));
    assert.ok(result.error.errors.some((issue) => issue.path[0] === "consentAccurate"));
  });

  test("rejects a province outside the registration regions", () => {
    const result = doctorRegistrationSchema.safeParse({
      name: "Ayesha Khan",
      email: "doctor@example.pk",
      password: "Doctor123",
      confirmPassword: "Doctor123",
      phone: "+92 300 1234567",
      city: "Lahore",
      province: "Unknown Region",
      pmdcNumber: "PMDC-12345",
      professionalQualification: "MBBS",
      consentAccurate: true,
    });
    assert.equal(result.success, false);
  });

  test("validates doctor application data and normalizes PMDC number", () => {
    const result = doctorApplicationSchema.safeParse(validApplication);
    assert.equal(result.success, true);
    assert.equal(result.data.pmdcNumber, "PMDC-12345-P");
    assert.equal(result.data.graduationYear, new Date().getFullYear() - 10);
  });

  test("rejects malformed CNIC and future date of birth", () => {
    assert.equal(doctorApplicationSchema.safeParse({ ...validApplication, cnic: "1234" }).success, false);
    assert.equal(doctorApplicationSchema.safeParse({ ...validApplication, dateOfBirth: "2999-01-01" }).success, false);
  });

  test("encrypts CNIC and document bytes at rest", () => {
    const previousKey = process.env.CNIC_ENCRYPTION_KEY;
    process.env.CNIC_ENCRYPTION_KEY = "test-encryption-key-for-doctor-documents";
    try {
      const cnicCiphertext = encryptCnic("3520212345671");
      assert.notEqual(cnicCiphertext, "3520212345671");
      assert.equal(decryptCnic(cnicCiphertext), "3520212345671");

      const document = Buffer.from("%PDF-1.7 private document");
      const encryptedDocument = encryptDocument(document);
      assert.equal(encryptedDocument.includes(document), false);
      assert.deepEqual(decryptDocument(encryptedDocument), document);
    } finally {
      if (previousKey === undefined) delete process.env.CNIC_ENCRYPTION_KEY;
      else process.env.CNIC_ENCRYPTION_KEY = previousKey;
    }
  });

  test("removes private verification fields from authenticated provider objects", () => {
    const provider = sanitizeProvider({
      id: "provider-id",
      cnicEncrypted: "ciphertext",
      fatherName: "Private",
      residentialAddress: "Private",
      pmdcRegisteredName: "Private",
      pmdcRegisteredNumber: "Private",
      verificationDocuments: [{ content: Buffer.from("private") }],
      verificationStatus: "PENDING",
    });
    assert.equal(provider.id, "provider-id");
    assert.equal(provider.verificationStatus, "PENDING");
    assert.equal("cnicEncrypted" in provider, false);
    assert.equal("verificationDocuments" in provider, false);
    assert.equal("pmdcRegisteredNumber" in provider, false);
  });
});
