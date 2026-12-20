
import { useState } from "react";
import { Link } from "react-router";
import "./Register.css";

function Register() {

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    securityQuestion: "",
    securityAnswer: ""
  });

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const securityQuestions = [
    "What is the name of your first school?",
    "What was the name of your childhood best friend?",
    "What is your favourite food?",
    "What is your favourite place?",
    "What was your childhood nickname?"
  ];

  function handleChange(e) {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setMessage("");
    setMessageType("");

    if (!formData.securityQuestion || !formData.securityAnswer.trim()) {
      setMessage("Please select a security question and enter your answer.");
      setMessageType("error");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:8080/api/customers/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(formData)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ||
          data.message ||
          "Registration failed. Please try again."
        );
      }

      setMessage(
        "Registration successful! Your Customer ID is " + data.id
      );
      setMessageType("success");

      setFormData({
        fullName: "",
        email: "",
        phoneNumber: "",
        password: "",
        securityQuestion: "",
        securityAnswer: ""
      });

    } catch (error) {
      setMessage(
        error.message || "Unable to connect to the server."
      );
      setMessageType("error");

    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="register-container">

      <div className="register-card">

        <div className="register-header">
          <h1>SecureBank</h1>
          <p>Create your account and start banking securely.</p>
        </div>

        <h2>Create Your Account</h2>

        <form onSubmit={handleSubmit}>

          <div className="form-group">
            <label>
              Full Name <span className="required-star">*</span>
            </label>
            <input
              type="text"
              name="fullName"
              placeholder="Enter your full name"
              value={formData.fullName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>
              Email Address <span className="required-star">*</span>
            </label>
            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>
              Phone Number <span className="required-star">*</span>
            </label>
            <input
              type="tel"
              name="phoneNumber"
              placeholder="Enter 10-digit phone number"
              value={formData.phoneNumber}
              onChange={handleChange}
              pattern="[0-9]{10}"
              maxLength="10"
              required
            />
          </div>

          <div className="form-group">
            <label>
              Create Password <span className="required-star">*</span>
            </label>

            <div className="password-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Minimum 8 characters"
                value={formData.password}
                onChange={handleChange}
                minLength="8"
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

          {/* Security Question */}
          <div className="form-group">
            <label>
              Security Question <span className="required-star">*</span>
            </label>

            <select
              name="securityQuestion"
              value={formData.securityQuestion}
              onChange={handleChange}
              required
            >
              <option value="">Select a security question</option>

              {securityQuestions.map((question, index) => (
                <option key={index} value={question}>
                  {question}
                </option>
              ))}
            </select>
          </div>

          {/* Security Answer */}
          <div className="form-group">
            <label>
              Security Answer <span className="required-star">*</span>
            </label>

            <input
              type="text"
              name="securityAnswer"
              placeholder="Enter your security answer"
              value={formData.securityAnswer}
              onChange={handleChange}
              required
              maxLength="100"
            />
          </div>

          <button
            type="submit"
            className="register-button"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        {message && (
          <div className={`register-message ${messageType}`}>
            {message}
          </div>
        )}

        <div className="login-link">
          Already have an account?{" "}
          <Link to="/">Sign In</Link>
        </div>

        <p className="security-note">
          Your information is protected with secure password hashing.
        </p>

      </div>

    </div>
  );
}

export default Register;
