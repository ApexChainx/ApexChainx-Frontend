/** ApexChain Network Operations Intelligence Platform */
"use client";

import { cloneElement, isValidElement, type ReactNode } from "react";

interface FormFieldErrorProps {
  id: string;
  error?: string | undefined;
}

export function FormFieldError({ id, error }: FormFieldErrorProps) {
  if (!error) return null;

  return (
    <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-600">
      {error}
    </p>
  );
}

interface FormFieldProps {
  label: string;
  id: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

export function FormField({ label, id, error, required, children }: FormFieldProps) {
  const errorId = error ? `${id}-error` : undefined;
  const controlId =
    isValidElement<{ id?: string }>(children) && children.props.id
      ? children.props.id
      : id;
  const control = isValidElement<{
    id?: string;
    "aria-describedby"?: string;
    "aria-invalid"?: boolean;
  }>(children)
    ? cloneElement(children, {
        id: controlId,
        "aria-invalid": error ? true : children.props["aria-invalid"],
        "aria-describedby":
          [children.props["aria-describedby"], errorId].filter(Boolean).join(" ") ||
          undefined,
      })
    : (
      <div aria-describedby={errorId} aria-invalid={error ? true : undefined}>
        {children}
      </div>
    );

  return (
    <div className="space-y-1">
      <label htmlFor={controlId} className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
      </label>
      {control}
      <FormFieldError id={id} error={error} />
    </div>
  );
}
