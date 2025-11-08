"use client";

import "./AuthCard.css"; 

const LogoIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="48"
    height="48"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="logo-icon"
  >
    <path d="M11 20A7 7 0 0 1 4 13H2a9 9 0 0 0 18 0h-2a7 7 0 0 1-7 7Z" />
    <path d="M12 16a3 3 0 0 0 3-3V4H9v9a3 3 0 0 0 3 3Z" />
  </svg>
);

interface AuthCardProps {
  title: string;
  children: React.ReactNode;
}

export default function AuthCard({ title, children }: AuthCardProps) {
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-card-content">
          <div className="logo-wrapper">
            <LogoIcon />
          </div>
          <h1 className="auth-title">{title}</h1>
          {children}
        </div>
      </div>
    </div>
  );
}
