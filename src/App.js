import React, { Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import DefaultLayout from "./Components/Layout/Defaultlayout";
import ChangePassword from "./Components/Login/ChangePassword";
import Changed from "./Components/Login/Changed";
import Reset from "./Components/Login/Reset";
import ResetMessage from "./Components/Login/ResetSend";
import ProtectedRoute from "./ProtectedRoute";
import { setRememberedUserData, setAutoLoginAttempted, setUserData } from "./redux/reducers/userReducer";
import { MOCK_ENABLED, MOCK_HOME, mockUser, getMockRole } from "./mocks";
import { getRememberMeData } from "./utils/cookieUtils";
const Login = React.lazy(() => import("./Components/Login/Login"));
const DefaultLogin = React.lazy(() =>
  import("./Components/Login/DefaultLogin")
);
import { NotificationProvider } from "./Components/header/Notifications"; 

const LoadingSpinner = () => (
  <div className="pt-3 text-center">
    <div className="sk-spinner sk-spinner-pulse"></div>
  </div>
);

function App() {
  const dispatch = useDispatch();
  const { token, autoLoginAttempted, userType } = useSelector((state) => state.user);

  // Sample-data mode: remember ?role= from the first URL, and keep a sample user logged in across
  // refreshes only if they logged in before (Logout clears the token, so the Login page shows).
  if (MOCK_ENABLED) getMockRole();
  const urlRole = MOCK_ENABLED ? new URLSearchParams(window.location.search).get("role") : null;
  useEffect(() => {
    if (MOCK_ENABLED) {
      if (localStorage.getItem("token")) {
        dispatch(setUserData(mockUser()));
      }
      dispatch(setAutoLoginAttempted(true));
    }
  }, [dispatch]);

  // Auto-login effect
  useEffect(() => {
    if (!token && !autoLoginAttempted) {
      const rememberedData = getRememberMeData();
      
      if (rememberedData) {
        // Set user data from remembered cookies
        dispatch(setRememberedUserData(rememberedData));
        
        // Also set localStorage for compatibility
        localStorage.setItem("token", rememberedData.token);
        if (rememberedData.fcmToken) {
          localStorage.setItem("fcmToken", rememberedData.fcmToken);
        }
      }
      
      // Mark auto-login as attempted
      dispatch(setAutoLoginAttempted(true));
    }
  }, [dispatch, token, autoLoginAttempted]);

  return (
      <NotificationProvider>
        <BrowserRouter>
          <Suspense fallback={<LoadingSpinner />}>
            <Routes>
              <Route path="/" element={<DefaultLogin />}>
                {/* "/?role=provider" (sample mode): that role's home page, which signs in as it.
                    Logged in already: their home page. Otherwise: Login. */}
                <Route
                  index
                  element={
                    urlRole && MOCK_HOME[urlRole] ? (
                      <Navigate to={`${MOCK_HOME[urlRole]}?role=${encodeURIComponent(urlRole)}`} replace />
                    ) : token ? (
                      <Navigate to={MOCK_HOME[userType] || "/patients"} replace />
                    ) : (
                      <Login />
                    )
                  }
                />
                <Route path="reset-password" element={<Reset />} />
                <Route path="reset" element={<ResetMessage />} />
                <Route path="change-password/:id?" element={<ChangePassword />} />
                <Route path="changed" element={<Changed />} />
              </Route>
              <Route
                path="*"
                element={<ProtectedRoute element={<DefaultLayout />} />}
              />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </NotificationProvider>
  );
}

export default App;
