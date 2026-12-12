import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, Mail, User } from "lucide-react";
import { AuthCardLayout } from "../components/auth";
import { Alert, Button, InputField } from "../components/common";
import { ROUTES } from "../constants/routes";
import { useAuth } from "../hooks/useAuth";
import { extractApiErrorMessage } from "../utils/error";
import { validateRegisterForm } from "../utils/validators";

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formValues, setFormValues] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (serverError) {
      setServerError("");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    const errors = validateRegisterForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        name: formValues.name,
        email: formValues.email,
        password: formValues.password,
      });

      navigate(ROUTES.LOGIN, {
        replace: true,
        state: {
          registeredSuccess: true,
          registeredEmail: formValues.email.trim().toLowerCase(),
        },
      });
    } catch (error) {
      setServerError(
        extractApiErrorMessage(error, "Unable to create your account.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCardLayout
      title="Create your account"
      subtitle="Join EventPulse to discover events and reserve seats in seconds."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to={ROUTES.LOGIN}
            className="font-semibold text-indigo-600 transition hover:text-indigo-700"
          >
            Sign in
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {serverError && (
          <Alert
            variant="error"
            message={serverError}
            onDismiss={() => setServerError("")}
          />
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <InputField
            name="name"
            label="Full name"
            type="text"
            icon={User}
            value={formValues.name}
            onChange={handleChange}
            placeholder="Anand Bihari"
            autoComplete="name"
            error={fieldErrors.name}
            required
          />

          <InputField
            name="email"
            label="Email address"
            type="email"
            icon={Mail}
            value={formValues.email}
            onChange={handleChange}
            placeholder="you@example.com"
            autoComplete="email"
            error={fieldErrors.email}
            required
          />

          <InputField
            name="password"
            label="Password"
            type="password"
            icon={Lock}
            value={formValues.password}
            onChange={handleChange}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            hint="Use at least 8 characters."
            error={fieldErrors.password}
            required
          />

          <InputField
            name="confirmPassword"
            label="Confirm password"
            type="password"
            icon={Lock}
            value={formValues.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            error={fieldErrors.confirmPassword}
            required
          />

          <Button
            type="submit"
            fullWidth
            isLoading={isSubmitting}
            className="mt-2"
          >
            {isSubmitting ? "Creating account..." : "Create account"}
          </Button>
        </form>
      </div>
    </AuthCardLayout>
  );
}
