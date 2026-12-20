
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";

import {
  forgotPassword,
  verifySecurityAnswer,
  resetPassword
} from "../services/customerService";

import "./Login.css";

function Login() {
  const navigate = useNavigate();

  // Login states
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Session expiration message
  const [sessionExpired, setSessionExpired] = useState(false);

  // Account lock states
  const [accountLocked, setAccountLocked] = useState(false);
  const [lockRemainingSeconds, setLockRemainingSeconds] = useState(0);

  // Check session expiration
  useEffect(() => {
    const expired = sessionStorage.getItem("sessionExpired");

    if (expired === "true") {
      setSessionExpired(true);
      setMessage("Your session has expired. Please login again.");

      sessionStorage.removeItem("sessionExpired");
    }
  }, []);

  // Live account lock countdown
  useEffect(() => {
    if (!accountLocked || lockRemainingSeconds <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setLockRemainingSeconds((previousSeconds) => {
        if (previousSeconds <= 1) {
          clearInterval(timer);
          setAccountLocked(false);
          setMessage(
            "Your account lock period has ended. You can try logging in now."
          );

          return 0;
        }

        return previousSeconds - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [accountLocked, lockRemainingSeconds > 0]);

  // Format seconds into MM:SS
  function formatCountdown(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  // Forgot Password states
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryStep, setRecoveryStep] = useState("email");

  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");

  const [resetToken, setResetToken] = useState("");
  const [recoveryNewPassword, setRecoveryNewPassword] = useState("");
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState("");

  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  // Login
  async function handleLogin(event) {
    event.preventDefault();

    try {
      setLoading(true);
      setMessage("");
      setSessionExpired(false);

      const response = await fetch(
        "http://localhost:8080/api/customers/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            password
          })
        }
      );

      const responseText = await response.text();

      let data;

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = {};
      }

      // Handle temporarily locked account
      if (response.status === 423) {
        const remainingSeconds = Number(data.remainingSeconds) || 0;

        setAccountLocked(true);
        setLockRemainingSeconds(remainingSeconds);

        setMessage(
          data.message ||
          "Your account is temporarily locked due to multiple failed login attempts."
        );

        return;
      }

      // Handle invalid credentials and other errors
      if (!response.ok) {
        setAccountLocked(false);
        setLockRemainingSeconds(0);

        throw new Error(
          data.message || data.error || "Invalid email or password."
        );
      }

      if (!data.token) {
        throw new Error("Login token was not received.");
      }

      // Clear lock states after successful login
      setAccountLocked(false);
      setLockRemainingSeconds(0);

      const customer = {
  id: data.id,
  fullName: data.fullName,
  email: data.email,
  role: data.role
};

localStorage.setItem("token", data.token);
localStorage.setItem("customer", JSON.stringify(customer));

if (data.role === "ADMIN") {
  navigate("/admin", {
    state: { customer }
  });
} else {
  navigate("/dashboard", {
    state: { customer }
  });
}

    } catch (error) {
      setMessage(error.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Open Forgot Password
  function openForgotPassword() {
    setShowRecovery(true);
    setRecoveryStep("email");
    setRecoveryEmail(email);
    setSecurityQuestion("");
    setSecurityAnswer("");
    setResetToken("");
    setRecoveryNewPassword("");
    setRecoveryConfirmPassword("");
    setRecoveryMessage("");
    setRecoveryError("");
    setMessage("");
    setAccountLocked(false);
    setLockRemainingSeconds(0);
  }

  // Return to Login
  function backToLogin() {
    setShowRecovery(false);
    setRecoveryStep("email");
    setResetToken("");
    setSecurityAnswer("");
    setRecoveryNewPassword("");
    setRecoveryConfirmPassword("");
    setRecoveryMessage("");
    setRecoveryError("");
    setMessage("");
    setAccountLocked(false);
    setLockRemainingSeconds(0);
  }

  // Step 1: Get Security Question
  async function handleForgotPassword(event) {
    event.preventDefault();

    try {
      setRecoveryLoading(true);
      setRecoveryError("");
      setRecoveryMessage("");

      const data = await forgotPassword(recoveryEmail.trim());

      if (!data.securityQuestion) {
        throw new Error("Security question was not received.");
      }

      setSecurityQuestion(data.securityQuestion);
      setRecoveryStep("answer");

      setRecoveryMessage(
        data.message || "Security question retrieved successfully."
      );

    } catch (error) {
      setRecoveryError(
        error.message || "Unable to retrieve security question."
      );
    } finally {
      setRecoveryLoading(false);
    }
  }

  // Step 2: Verify Security Answer
  async function handleVerifyAnswer(event) {
    event.preventDefault();

    try {
      setRecoveryLoading(true);
      setRecoveryError("");
      setRecoveryMessage("");

      const data = await verifySecurityAnswer(
        recoveryEmail.trim(),
        securityAnswer
      );

      if (!data.resetToken) {
        throw new Error("Password reset token was not received.");
      }

      setResetToken(data.resetToken);
      setRecoveryStep("reset");

      setRecoveryMessage(
        data.message || "Security answer verified successfully."
      );

    } catch (error) {
      setRecoveryError(
        error.message || "Incorrect security answer."
      );
    } finally {
      setRecoveryLoading(false);
    }
  }

  // Step 3: Reset Password
  async function handleResetPassword(event) {
    event.preventDefault();

    setRecoveryError("");
    setRecoveryMessage("");

    if (recoveryNewPassword.length < 8) {
      setRecoveryError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setRecoveryError("Passwords do not match.");
      return;
    }

    try {
      setRecoveryLoading(true);

      const data = await resetPassword(
        resetToken,
        recoveryNewPassword,
        recoveryConfirmPassword
      );

      setRecoveryStep("success");
      setResetToken("");
      setRecoveryNewPassword("");
      setRecoveryConfirmPassword("");

      setRecoveryMessage(
        data.message || "Password reset successfully!"
      );

    } catch (error) {
      setRecoveryError(
        error.message || "Unable to reset password."
      );
    } finally {
      setRecoveryLoading(false);
    }
  }

  return (
    <div className="login-container">

      <div className="login-card">

        {/* Login / Recovery Header */}
        <div className="login-header">
          <h1>SecureBank</h1>

          <p>
            {showRecovery
              ? "Recover your account"
              : "Welcome Back"}
          </p>
        </div>

        {/* Normal Login Form */}
        {!showRecovery && (
          <form onSubmit={handleLogin} className="login-form">

            {sessionExpired && (
              <p className="login-error" role="alert">
                Your session has expired. Please login again.
              </p>
            )}

            <div className="form-group">
              <label htmlFor="email">Email Address</label>

              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>

              <div className="password-input-wrapper">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="login-options">
              <label>
                <input type="checkbox" />
                Remember me
              </label>

              <button
                type="button"
                className="forgot-password-link"
                onClick={openForgotPassword}
              >
                Forgot Password?
              </button>
            </div>

            {message && !sessionExpired && (
              <div
                className={
                  accountLocked
                    ? "account-locked-message"
                    : "login-error"
                }
                role="alert"
              >
                {accountLocked && <span>⚠️ </span>}

                {message}

                {accountLocked && lockRemainingSeconds > 0 && (
                  <div className="lock-countdown">
                    Account unlocks in:{" "}
                    <strong>
                      {formatCountdown(lockRemainingSeconds)}
                    </strong>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={
                loading ||
                (accountLocked && lockRemainingSeconds > 0)
              }
            >
              {loading
                ? "Logging in..."
                : accountLocked && lockRemainingSeconds > 0
                  ? "Account Locked"
                  : "Login"}
            </button>

            <p className="register-link">
              Don't have an account?{" "}
              <Link to="/register">Register</Link>
            </p>

          </form>
        )}

        {/* Forgot Password Flow */}
        {showRecovery && (
          <div className="recovery-form">

            <h2>
              {recoveryStep === "email" && "Forgot Password"}
              {recoveryStep === "answer" && "Security Verification"}
              {recoveryStep === "reset" && "Create New Password"}
              {recoveryStep === "success" && "Password Updated"}
            </h2>

            <p>
              {recoveryStep === "email" &&
                "Enter your registered email address."}

              {recoveryStep === "answer" &&
                "Answer your registered security question."}

              {recoveryStep === "reset" &&
                "Enter your new password below."}

              {recoveryStep === "success" &&
                "You can now login using your new password."}
            </p>

            {/* Step 1: Email */}
            {recoveryStep === "email" && (
              <form onSubmit={handleForgotPassword}>

                <div className="form-group">
                  <label htmlFor="recoveryEmail">
                    Registered Email
                  </label>

                  <input
                    id="recoveryEmail"
                    type="email"
                    placeholder="Enter registered email"
                    value={recoveryEmail}
                    onChange={(event) =>
                      setRecoveryEmail(event.target.value)
                    }
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="login-button"
                  disabled={recoveryLoading}
                >
                  {recoveryLoading
                    ? "Please wait..."
                    : "Get Security Question"}
                </button>

              </form>
            )}

            {/* Step 2: Security Answer */}
            {recoveryStep === "answer" && (
              <form onSubmit={handleVerifyAnswer}>

                <div className="form-group">
                  <label>Security Question</label>

                  <p className="security-question">
                    {securityQuestion}
                  </p>
                </div>

                <div className="form-group">
                  <label htmlFor="securityAnswer">
                    Your Answer
                  </label>

                  <input
                    id="securityAnswer"
                    type="text"
                    placeholder="Enter your answer"
                    value={securityAnswer}
                    onChange={(event) =>
                      setSecurityAnswer(event.target.value)
                    }
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="login-button"
                  disabled={recoveryLoading}
                >
                  {recoveryLoading
                    ? "Verifying..."
                    : "Verify Answer"}
                </button>

              </form>
            )}

            {/* Step 3: New Password */}
            {recoveryStep === "reset" && (
              <form onSubmit={handleResetPassword}>

                <div className="form-group">
                  <label htmlFor="recoveryNewPassword">
                    New Password
                  </label>

                  <input
                    id="recoveryNewPassword"
                    type="password"
                    placeholder="Enter new password"
                    value={recoveryNewPassword}
                    onChange={(event) =>
                      setRecoveryNewPassword(event.target.value)
                    }
                    minLength="8"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="recoveryConfirmPassword">
                    Confirm New Password
                  </label>

                  <input
                    id="recoveryConfirmPassword"
                    type="password"
                    placeholder="Confirm new password"
                    value={recoveryConfirmPassword}
                    onChange={(event) =>
                      setRecoveryConfirmPassword(event.target.value)
                    }
                    minLength="8"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="login-button"
                  disabled={recoveryLoading}
                >
                  {recoveryLoading
                    ? "Updating..."
                    : "Reset Password"}
                </button>

              </form>
            )}

            {/* Success */}
            {recoveryStep === "success" && (
              <button
                type="button"
                className="login-button"
                onClick={backToLogin}
              >
                Back to Login
              </button>
            )}

            {recoveryError && (
              <p className="login-error">
                {recoveryError}
              </p>
            )}

            {recoveryMessage && (
              <p className="recovery-success">
                {recoveryMessage}
              </p>
            )}

            {recoveryStep !== "success" && (
              <button
                type="button"
                className="forgot-password-link"
                onClick={backToLogin}
              >
                Back to Login
              </button>
            )}

          </div>
        )}

      </div>

    </div>
  );
}

export default Login;
