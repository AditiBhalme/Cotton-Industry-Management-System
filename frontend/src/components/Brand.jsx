import { useState } from "react";

function Brand() {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="brand">
      {imageError ? (
        <div className="brand-fallback">CI</div>
      ) : (
        <img
          src="/images/logo.jpeg"
          alt="Company Logo"
          className="logo"
          onError={() => setImageError(true)}
        />
      )}

      <div>
        <h2>Cotton Industry</h2>
        <p>Management System</p>
      </div>
    </div>
  );
}

export default Brand;