import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phone: z
    .string()
    .min(10, "Please enter a valid 10-digit mobile number")
    .max(20, "Phone number is too long")
    .optional()
    .or(z.literal("")),
  role: z.enum(["STUDENT", "CLIENT"]).default("CLIENT"),
  university: z.string().optional(),
  organizationName: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const studentProfileSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  phone: z.string().max(20).optional().nullable(),
  bio: z.string().max(1000, "Biography cannot exceed 1000 characters").optional().nullable(),
  university: z.string().max(150).optional().nullable(),
  degree: z.string().max(150).optional().nullable(),
  department: z.string().max(150).optional().nullable(),
  graduationYear: z.coerce.number().int().min(2000).max(2035).optional().nullable(),
  profileImageUrl: z.string().url("Invalid image URL").optional().or(z.literal("")).nullable(),
  portfolioUrl: z.string().url("Invalid portfolio URL").optional().or(z.literal("")).nullable(),
  experience: z.string().max(2000).optional().nullable(),
  githubUrl: z.string().url("Invalid GitHub URL").optional().or(z.literal("")).nullable(),
  linkedinUrl: z.string().url("Invalid LinkedIn URL").optional().or(z.literal("")).nullable(),
  isPublic: z.boolean().optional(),
  skills: z.array(z.string()).optional(),
});

export const clientProfileSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  phone: z.string().min(10, "Valid mobile number is required").max(20).optional().nullable(),
  organizationName: z.string().max(150).optional().nullable(),
  bio: z.string().max(1000).optional().nullable(),
  website: z.string().url("Invalid website URL").optional().or(z.literal("")).nullable(),
  profileImageUrl: z.string().url("Invalid image URL").optional().or(z.literal("")).nullable(),
});

export const studentServiceSchema = z.object({
  subcategoryId: z.string().min(1, "Please select a subcategory"),
  title: z.string().max(120).optional().nullable(),
  description: z.string().min(20, "Service description must be at least 20 characters"),
  startingPrice: z.coerce
    .number()
    .min(100, "Minimum starting price is ₹100")
    .max(500000, "Maximum price is ₹5,00,000")
    .optional()
    .nullable(),
  isActive: z.boolean().optional(),
});

export const requestRoomMediaInputSchema = z.object({
  fileName: z.string().min(1),
  storageKey: z.string().min(1),
  mimeType: z.string().min(1),
  mediaType: z.enum(["IMAGE", "VIDEO", "DOCUMENT", "OTHER"]),
  sizeBytes: z.number().int().positive(),
  durationSeconds: z.number().int().nonnegative().optional().nullable(),
});

export const requestRoomSchema = z.object({
  title: z.string().min(8, "Title must be at least 8 characters").max(150),
  categoryId: z.string().min(1, "Please select a category"),
  subcategoryId: z.string().min(1, "Please select a subcategory"),
  description: z.string().min(20, "Work description must be at least 20 characters"),
  detailedRequirements: z.string().min(20, "Detailed requirements must be at least 20 characters"),
  maxBudget: z.coerce
    .number()
    .min(100, "Minimum budget is ₹100")
    .max(10000000, "Budget exceeds allowed limit"),
  workDeadline: z.string().min(1, "Work deadline is required"),
  proposalDeadline: z.string().min(1, "Proposal deadline is required"),
  participationMode: z.enum(["ALL_PROVIDERS", "DYNAMIC_SELECTION"]),
  requiredSkills: z.array(z.string()).optional().default([]),
  referenceLinks: z.array(z.string().url("Invalid reference link")).optional().default([]),
  selectedStudentProfileIds: z.array(z.string()).optional().default([]),
  media: z.array(requestRoomMediaInputSchema).optional().default([]),
});

export const proposalAttachmentInputSchema = z.object({
  fileName: z.string().min(1),
  storageKey: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().positive(),
  type: z.enum(["PORTFOLIO", "DOCUMENT", "DEMO_VIDEO", "OTHER"]),
});

export const proposalSchema = z.object({
  proposedIdea: z.string().min(20, "Proposed idea must be at least 20 characters"),
  approach: z.string().min(20, "Proposed approach must be at least 20 characters"),
  quotation: z.coerce
    .number()
    .min(100, "Quotation must be at least ₹100")
    .max(10000000, "Quotation exceeds allowed limit"),
  estimatedDurationDays: z.coerce
    .number()
    .int()
    .min(1, "Duration must be at least 1 day")
    .max(365, "Duration cannot exceed 365 days"),
  portfolioLinks: z.array(z.string().url("Invalid portfolio URL")).optional().default([]),
  attachments: z.array(proposalAttachmentInputSchema).optional().default([]),
});

export const verificationSchema = z.object({
  college: z.string().min(2, "University / college name is required"),
  studentIdNumber: z.string().min(2, "Student ID / Roll number is required"),
  idCardUrl: z.string().url("Valid College ID card image link is required"),
});

export const categorySchema = z.object({
  name: z.string().min(2, "Category name must be at least 2 characters"),
  description: z.string().optional(),
  icon: z.string().optional(),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().optional(),
});

export const subcategorySchema = z.object({
  categoryId: z.string().min(1, "Category ID is required"),
  name: z.string().min(2, "Subcategory name must be at least 2 characters"),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
});
