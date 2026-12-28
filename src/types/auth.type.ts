export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  isVerified: boolean;
  role?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SignInFormData {
  emailOrPhone: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  status: boolean;
  message?: string;
  data?: any;
  
}