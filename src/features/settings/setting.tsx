"use client";

import { useState, useEffect, type ChangeEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  Trash2,
  User,
} from "lucide-react";
import DashboardNav, { CN } from "@/features/dashboard-nav/dashboard-nav";
import {
  useCurrentUser,
  useLogout,
  useChangePassword,
  useUpdateProfile,
  useDeleteAccount,
} from "@/queries/auth";
import { toast } from "@/components/ui/sonner";
import { useWallet } from "@/queries/wallet";
import { formatNaira } from "@/lib/wallet/funding-fee";

function walletBalanceBlockMessage(balance: number) {
  return `You cannot delete your account because you have an available wallet balance of ${formatNaira(balance)}. Please withdraw or use your remaining balance before proceeding.`;
}
import {
  getPasswordStrengthError,
  passwordHasMinLength,
  passwordHasMix,
} from "@/lib/password-rules";

export default function SettingsPage() {
  const { data: user, isLoading } = useCurrentUser();
  const logoutMutation = useLogout();
  const changePasswordMutation = useChangePassword();
  const updateProfileMutation = useUpdateProfile();
  const deleteAccountMutation = useDeleteAccount();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  // Staff accounts are removed by a super admin, not from settings.
  const isStaff = Boolean(user?.role && user.role !== "USER");
  const { data: wallet } = useWallet();
  const walletBalance = Number(wallet?.balance ?? 0);
  const hasWalletBalance = walletBalance > 0;

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"profile" | "security">("profile");
  const [passwordError, setPasswordError] = useState("");
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        phone: user.phone || "",
      });
    }
  }, [user]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
    setPasswordError("");
  };

  const handleSaveProfile = () => {
    updateProfileMutation.mutate(
      {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
      },
      {
        onSuccess: () => toast("Profile updated successfully"),
        onError: (err: Error) =>
          toast(err?.message || "Failed to update profile"),
      },
    );
  };

  const handleChangePassword = () => {
    const { currentPassword, newPassword, confirmPassword } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("All fields are required");
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordError("New password must be different from current password");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }

    const strengthError = getPasswordStrengthError(newPassword);
    if (strengthError) {
      setPasswordError(strengthError);
      return;
    }

    changePasswordMutation.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setPasswordData({
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
          });
          setPasswordError("");
          toast("Password changed successfully");
        },
        onError: (err: Error) => {
          setPasswordError(err?.message || "Failed to update password");
          toast("Failed to update password");
        },
      },
    );
  };

  const closeDeleteModal = () => {
    if (deleteAccountMutation.isPending) return;
    setShowDeleteModal(false);
    setDeletePassword("");
    setDeleteConfirmText("");
    setDeleteError("");
    setShowDeletePassword(false);
  };

  const confirmDeleteAccount = () => {
    if (hasWalletBalance) {
      setDeleteError(walletBalanceBlockMessage(walletBalance));
      return;
    }
    if (!deletePassword) {
      setDeleteError("Enter your password");
      return;
    }
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") {
      setDeleteError("Type DELETE to confirm");
      return;
    }
    setDeleteError("");
    deleteAccountMutation.mutate(
      { password: deletePassword },
      {
        onSuccess: () => toast("Your account has been deleted"),
        onError: (err: any) => {
          const message =
            err?.response?.data?.message ||
            err?.message ||
            "Could not delete your account";
          setDeleteError(Array.isArray(message) ? message.join(", ") : message);
        },
      },
    );
  };

  const confirmLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => toast("You have been logged out successfully"),
    });
  };

  if (isLoading) {
    return (
      <DashboardNav title="Settings">
        <div className="p-8 text-[#6B7280]">Loading profile...</div>
      </DashboardNav>
    );
  }

  return (
    <DashboardNav title="Settings">
      <div className="mx-auto w-full max-w-[1580px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        {/* Hero banner — compact height; artwork on the right */}
        <section
          className="relative mb-6 min-h-[180px] overflow-hidden rounded-[24px] px-6 py-7 text-white sm:min-h-[250px] sm:px-9 sm:py-8"
          style={{
            background:
              "linear-gradient(115deg, #010127 0%, #080232 40%, #210154 100%)",
          }}
        >
          <img
            src="/assets/images/settings-banner.png"
            alt=""
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[58%] select-none object-cover object-right md:block lg:w-[52%]"
          />

          <div className="relative z-[1] max-w-[480px]">
            <p
              className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em]"
              style={{ color: CN.welcomeRed }}
            >
              Account
            </p>
            <h2 className="text-[28px] font-bold leading-tight tracking-[-0.03em] sm:text-[36px]">
              Settings
            </h2>
            <p className="mt-2.5 text-[15px] text-white/70">
              Manage your account and preferences
            </p>
          </div>
        </section>

        {/* Tabs — segmented pill control */}
        <div className="mb-8 inline-flex w-fit items-center rounded-full border border-[#E5E7EB] bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={[
              "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-semibold transition",
              activeTab === "profile"
                ? "text-white shadow-[0_8px_20px_rgba(248,94,94,0.30)]"
                : "bg-transparent text-[#6B7280] hover:text-[#374151]",
            ].join(" ")}
            style={
              activeTab === "profile" ? { background: CN.gradient } : undefined
            }
          >
            <User className="h-4 w-4" strokeWidth={1.75} color="currentColor" />
            <span>Profile</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("security")}
            className={[
              "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-semibold transition",
              activeTab === "security"
                ? "text-white shadow-[0_8px_20px_rgba(248,94,94,0.30)]"
                : "bg-transparent text-[#6B7280] hover:text-[#374151]",
            ].join(" ")}
            style={
              activeTab === "security" ? { background: CN.gradient } : undefined
            }
          >
            <Lock className="h-4 w-4" strokeWidth={1.75} color="currentColor" />
            <span>Security</span>
          </button>
        </div>

        {/* Profile */}
        {activeTab === "profile" && (
          <div>
            <h3 className="mb-5 text-[22px] font-bold tracking-[-0.02em] text-[#111111]">
              Personal Information
            </h3>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Field
                label="First Name"
                icon={
                  <User
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    color="currentColor"
                  />
                }
                name="firstName"
                value={formData.firstName}
                onChange={handleInputChange}
                placeholder="Enter your first name"
              />
              <Field
                label="Last Name"
                icon={
                  <User
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    color="currentColor"
                  />
                }
                name="lastName"
                value={formData.lastName}
                onChange={handleInputChange}
                placeholder="Enter your last name"
              />
              <Field
                label="Email Address"
                icon={
                  <Mail
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    color="currentColor"
                  />
                }
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter your email address"
                disabled
              />
              <Field
                label="Mobile Number"
                icon={
                  <Phone
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    color="currentColor"
                  />
                }
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="Enter your mobile number"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={updateProfileMutation.isPending}
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(247,72,89,0.35)] transition hover:opacity-95 disabled:opacity-60"
              style={{ background: CN.gradient }}
            >
              {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
              {!updateProfileMutation.isPending && (
                <ArrowRight className="h-4 w-4" />
              )}
            </button>
          </div>
        )}

        {/* Security */}
        {activeTab === "security" && (
          <div className="space-y-8">
            <div>
              <h3 className="mb-5 text-[22px] font-bold tracking-[-0.02em] text-[#111111]">
                Change Password
              </h3>

              <div className="grid gap-4 lg:grid-cols-3">
                <PasswordField
                  label="Current Password"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  placeholder="Enter Current Password"
                  visible={showPasswords.current}
                  onToggle={() =>
                    setShowPasswords((p) => ({ ...p, current: !p.current }))
                  }
                />
                <PasswordField
                  label="New Password"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                  placeholder="Enter New Password"
                  visible={showPasswords.next}
                  onToggle={() =>
                    setShowPasswords((p) => ({ ...p, next: !p.next }))
                  }
                />
                <PasswordField
                  label="Confirm Password"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handlePasswordChange}
                  placeholder="Confirm New Password"
                  visible={showPasswords.confirm}
                  onToggle={() =>
                    setShowPasswords((p) => ({ ...p, confirm: !p.confirm }))
                  }
                />
              </div>

              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <ul className="space-y-1.5 text-[13px] ">
                  <li className="flex items-center gap-2">
                    <span
                      className={[
                        "h-1.5 w-1.5 rounded-full",
                        passwordHasMinLength(passwordData.newPassword)
                          ? "bg-[#22C782]"
                          : "bg-[#D1D5DB]",
                      ].join(" ")}
                    />
                    At least 12 characters
                  </li>
                  <li className="flex items-center gap-2">
                    <span
                      className={[
                        "h-1.5 w-1.5 rounded-full",
                        passwordHasMix(passwordData.newPassword)
                          ? "bg-[#22C782]"
                          : "bg-[#D1D5DB]",
                      ].join(" ")}
                    />
                    Letters, numbers &amp; symbols
                  </li>
                </ul>

                <button
                  type="button"
                  onClick={handleChangePassword}
                  disabled={changePasswordMutation.isPending}
                  className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-6 text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(247,72,89,0.35)] transition hover:opacity-95 disabled:opacity-60"
                  style={{ background: CN.gradient }}
                >
                  {changePasswordMutation.isPending
                    ? "Updating..."
                    : "Update Password"}
                  {!changePasswordMutation.isPending && (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </button>
              </div>

              {passwordError ? (
                <p className="mt-3 text-sm text-rose-600">{passwordError}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-4 rounded-[20px] border border-[#ECEEF3] bg-white px-5 py-5 shadow-[0_8px_24px_rgba(17,17,17,0.05)] sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-[18px] font-bold tracking-[-0.01em] text-[#111111]">
                  Session Management
                </h3>
                <p className="mt-1 text-[13px] text-[#6B7280]">
                  Sign out from all devices
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLogoutModal(true)}
                disabled={logoutMutation.isPending}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-6 text-[13px] font-semibold text-white shadow-[0_12px_28px_rgba(247,72,89,0.35)] transition hover:opacity-95 disabled:opacity-60"
                style={{ background: CN.gradient }}
              >
                {logoutMutation.isPending ? "Logging out..." : "Logout"}
                {!logoutMutation.isPending && (
                  <ArrowRight className="h-4 w-4" />
                )}
              </button>
            </div>

            {!isStaff && (
              <div className="flex flex-col gap-4 rounded-[20px] border border-rose-200 bg-rose-50/40 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-[18px] font-bold tracking-[-0.01em] text-rose-700">
                    Delete Account
                  </h3>
                  <p className="mt-1 max-w-[560px] text-[13px] text-[#6B7280]">
                    Permanently delete your account, profile, wallet and
                    transaction history. This cannot be undone.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-rose-300 bg-white px-6 text-[13px] font-semibold text-rose-600 transition hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Account
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <Dialog
        open={showDeleteModal}
        onOpenChange={(open) =>
          open ? setShowDeleteModal(true) : closeDeleteModal()
        }
      >
        <DialogContent className="rounded-3xl border-[#ECEEF3]">
          <DialogHeader>
            <DialogTitle className="text-rose-700">
              Delete your account?
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-[14px] text-[#6B7280]">
            <p>
              This permanently deletes your profile, wallet, transaction history
              and support tickets. You will be logged out and this cannot be
              undone.
            </p>
            {hasWalletBalance ? (
              <div
                role="alert"
                className="rounded-[12px] border border-rose-200 bg-rose-50 px-4 py-3 text-[14px] font-medium text-rose-700"
              >
                {walletBalanceBlockMessage(walletBalance)}
              </div>
            ) : (
              <>
                <PasswordField
                  label="Password"
                  name="deletePassword"
                  value={deletePassword}
                  onChange={(e) => {
                    setDeletePassword(e.target.value);
                    setDeleteError("");
                  }}
                  placeholder="Enter your password"
                  visible={showDeletePassword}
                  onToggle={() => setShowDeletePassword((v) => !v)}
                />
                <div>
                  <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
                    Type DELETE to confirm
                  </label>
                  <Input
                    value={deleteConfirmText}
                    onChange={(e) => {
                      setDeleteConfirmText(e.target.value);
                      setDeleteError("");
                    }}
                    placeholder="DELETE"
                    autoComplete="off"
                    className="h-12 rounded-[12px] border border-[#E5E7EB] bg-white text-[14px] shadow-none focus-visible:border-rose-400 focus-visible:ring-0"
                  />
                </div>
              </>
            )}
            {deleteError ? (
              <p className="text-sm text-rose-600">{deleteError}</p>
            ) : null}
          </div>
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={closeDeleteModal}
              disabled={deleteAccountMutation.isPending}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmDeleteAccount}
              disabled={
                deleteAccountMutation.isPending ||
                hasWalletBalance ||
                !deletePassword ||
                deleteConfirmText.trim().toUpperCase() !== "DELETE"
              }
              className="rounded-full bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleteAccountMutation.isPending
                ? "Deleting..."
                : "Delete my account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showLogoutModal} onOpenChange={setShowLogoutModal}>
        <DialogContent className="rounded-3xl border-[#ECEEF3]">
          <DialogHeader>
            <DialogTitle>Confirm Logout</DialogTitle>
          </DialogHeader>
          <p className="text-[#6B7280]">Are you sure you want to logout?</p>
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setShowLogoutModal(false)}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmLogout}
              disabled={logoutMutation.isPending}
              className="rounded-full text-white hover:opacity-95"
              style={{ background: CN.gradient }}
            >
              {logoutMutation.isPending ? "Logging out..." : "Yes, Logout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardNav>
  );
}

function Field({
  label,
  icon,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  disabled = false,
}: {
  label: string;
  icon: ReactNode;
  name: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
        {label}
      </label>
      <div className="relative">
        <span
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
          style={{ color: CN.coral }}
        >
          {icon}
        </span>
        <Input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          className="h-12 rounded-[12px] border border-[#E5E7EB] bg-white pl-10 text-[14px] shadow-none focus-visible:border-[#A144F7] focus-visible:ring-0 disabled:opacity-70"
        />
      </div>
    </div>
  );
}

function PasswordField({
  label,
  name,
  value,
  onChange,
  placeholder,
  visible,
  onToggle,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <div>
      <label className="mb-2 block text-[13px] font-semibold text-[#374151]">
        {label}
      </label>
      <div className="relative">
        <span
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
          style={{ color: CN.coral }}
        >
          <Lock className="h-4 w-4" strokeWidth={1.75} color="currentColor" />
        </span>
        <Input
          type={visible ? "text" : "password"}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="h-12 rounded-[12px] border border-[#E5E7EB] bg-white px-10 text-[14px] shadow-none focus-visible:border-[#A144F7] focus-visible:ring-0"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] transition hover:text-[#374151]"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? (
            <EyeOff className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <Eye className="h-4 w-4" strokeWidth={1.75} />
          )}
        </button>
      </div>
    </div>
  );
}
