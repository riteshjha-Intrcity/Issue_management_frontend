import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import { CLIENT_ID } from "../services/authService";

function LoginContent() {
  const [error, setError] = useState("");
  const [authenticating, setAuthenticating] = useState(false);
  const { loginGoogle } = useAuth();
  const navigate = useNavigate();

  const handleGoogleSuccess = async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      setError("Google authentication failed. Missing token.");
      return;
    }

    try {
      setAuthenticating(true);
      setError("");
      await loginGoogle(credentialResponse.credential);
      navigate("/dashboard/my-issues", { replace: true });
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Please login to continue."
      );
    } finally {
      setAuthenticating(false);
    }
  };

  const handleGoogleError = () => {
    setError("Google authentication failed. Please try again.");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f1f3f6",
        fontFamily: "Inter, system-ui, -apple-system, sans-serif",
        padding: "20px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "440px",
          background: "#ffffff",
          borderRadius: "24px",
          padding: "48px 36px 44px",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.08)",
          textAlign: "center",
        }}
      >
        <h1
          style={{
            fontSize: "28px",
            fontWeight: 800,
            color: "#1e293b",
            margin: "0 0 12px 0",
            letterSpacing: "-0.02em",
          }}
        >
          Issue Management Sign In
        </h1>

        <div
          style={{
            color: "#dc2626",
            fontSize: "15px",
            fontWeight: 500,
            marginBottom: "32px",
          }}
        >
          {authenticating ? "Verifying Google Account..." : error || "Please login to continue."}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            width: "100%",
            minHeight: "50px",
          }}
        >
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            useOneTap
            theme="outline"
            shape="rectangular"
            size="large"
            width="320"
          />
        </div>
      </div>
    </div>
  );
}

function Login() {
  return (
    <GoogleOAuthProvider clientId={CLIENT_ID}>
      <LoginContent />
    </GoogleOAuthProvider>
  );
}

export default Login;
