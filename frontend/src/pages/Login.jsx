import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Lock, Mail } from "lucide-react";
import { AuthCardLayout } from "../components/auth";
import { Alert, Button, InputField } from "../components/common";
import { ROUTES } from "../constants/routes";
import { useAuth } from "../hooks/useAuth";
import { extractApiErrorMessage } from "../utils/error";
import { validateLoginForm } from "../utils/validators";

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const prefilledEmail = location.state?.registeredEmail || "";
  const registrationNotice = location.state?.registeredSuccess
    ? "Account created successfully. Please sign in to continue."
    : "";

  const [formValues, setFormValues] = useState({
    email: prefilledEmail,
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [infoMessage, setInfoMessage] = useState(registrationNotice);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || ROUTES.EVENTS;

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

    const errors = validateLoginForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      await login(formValues);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setServerError(
        extractApiErrorMessage(error, "Invalid email or password.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCardLayout
      title="Welcome back"
      subtitle="Sign in to book tickets and manage your upcoming events."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link
            to={ROUTES.REGISTER}
            className="font-semibold text-indigo-600 transition hover:text-indigo-700"
          >
            Create one
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {infoMessage && (
          <Alert
            variant="success"
            message={infoMessage}
            onDismiss={() => setInfoMessage("")}
          />
        )}

        {serverError && (
          <Alert
            variant="error"
            message={serverError}
            onDismiss={() => setServerError("")}
          />
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
            placeholder="Enter your password"
            autoComplete="current-password"
            error={fieldErrors.password}
            required
          />

          <Button
            type="submit"
            fullWidth
            isLoading={isSubmitting}
            className="mt-2"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </div>
    </AuthCardLayout>
  );
}
