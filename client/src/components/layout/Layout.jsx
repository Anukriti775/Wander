import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "./Header";
import "./Layout.css";

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("wt_token");
    if (!token) {
      navigate("/signup");
    } else {
      setIsAuthenticated(true);
    }
  }, [navigate]);

  if (!isAuthenticated) {
    return (
      <div className="wt-layout-loading">
        <div className="spinner-global"></div>
      </div>
    );
  }

  return (
    <div className="wt-layout">
      <Header />
      <main className="wt-layout__content">
        {children}
      </main>
    </div>
  );
};

export default Layout;
