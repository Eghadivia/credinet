import { z } from "zod";
import { PASSWORD_MIN_LENGTH } from "@/lib/password-rules";

const emailField = z
  .string()
  .email("Enter a valid email address")
  .transform((value) => value.trim().toLowerCase());

export const strongPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .regex(/[A-Za-z]/, "Password must include letters")
  .regex(/[0-9]/, "Password must include a number")
  .regex(/[^A-Za-z0-9]/, "Password must include a symbol");

export const loginSchema = z.object({
  emailOrPhone: emailField,

  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean(),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const signupSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, "First name must be at least 2 characters")
      .max(50, "First name cannot exceed 50 characters"),
    lastName: z
      .string()
      .trim()
      .min(2, "Last name must be at least 2 characters")
      .max(50, "Last name cannot exceed 50 characters"),
    email: z
      .string()
      .email("Enter a valid email")
      .transform((value) => value.trim().toLowerCase()),
    phone: z.string().min(10, "Enter a valid phone number"),

    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Confirm password is required"),
    termsAccepted: z.boolean().refine((val) => val === true, {
      message: "You must accept Terms & Conditions",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type SignupFormData = z.infer<typeof signupSchema>;
