"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pendingText,
  variant = "primary",
  name,
  value,
}: {
  children: React.ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary" | "danger";
  name?: string;
  value?: string;
}) {
  const { pending, data } = useFormStatus();
  // Only show the pending label on the button that was actually pressed.
  const mine = pending && (!name || data?.get(name) === value);
  const styles = {
    primary: "bg-ink text-paper hover:opacity-90",
    secondary: "border border-line bg-surface hover:bg-paper",
    danger: "border border-red-300 text-red-700 hover:bg-red-50",
  }[variant];
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-60 ${styles}`}
    >
      {mine && pendingText ? pendingText : children}
    </button>
  );
}
