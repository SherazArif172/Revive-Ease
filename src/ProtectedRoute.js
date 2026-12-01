import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";
import { MOCK_ENABLED, mockUser } from "./mocks";
import { setUserData } from "./redux/reducers/userReducer";

const MOCK_ROLES = ["admin", "sub admin", "coach", "provider", "clinic admin"];

const Spinner = () => (
  <div className="pt-3 text-center">
    <div className="sk-spinner sk-spinner-pulse"></div>
  </div>
);

const ProtectedRoute = ({ element }) => {
  const dispatch = useDispatch();
  const { search } = useLocation();
  const { token, autoLoginAttempted, userType } = useSelector((state) => state?.user);

  // Sample-data mode: a link with ?role=<role> (e.g. /mypatients?role=provider) signs in as that role
  // directly, replacing whoever was logged in, so shared test links open without the Login page.
  const urlRole = MOCK_ENABLED ? new URLSearchParams(search).get("role") : null;
  const switchRole = urlRole && MOCK_ROLES.includes(urlRole) && (!token || userType !== urlRole);

  useEffect(() => {
    if (switchRole) {
      localStorage.setItem("mockRole", urlRole);
      const user = mockUser();
      localStorage.setItem("token", user.token);
      dispatch(setUserData(user));
    }
  }, [switchRole, urlRole, dispatch]);

  // Wait for auto-login, or for the ?role= sign-in to land, so pages render with the right role's routes.
  if (!autoLoginAttempted || switchRole) {
    return <Spinner />;
  }

  return token ? element : <Navigate to="/" replace />;
};

export default ProtectedRoute;
