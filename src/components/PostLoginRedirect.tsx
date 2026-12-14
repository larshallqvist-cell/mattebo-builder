import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, POST_LOGIN_PATH_KEY } from "@/contexts/AuthContext";
import { loginReturnPath } from "@/lib/oauthReturnPath";

/** Restore the exact approved drill or consent URL after Google sign-in. */
const PostLoginRedirect = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const path = sessionStorage.getItem(POST_LOGIN_PATH_KEY);
    if (path === null) return;
    sessionStorage.removeItem(POST_LOGIN_PATH_KEY);
    const next = loginReturnPath(path);
    if (next !== "/" && next !== window.location.pathname + window.location.search + window.location.hash) {
      navigate(next, { replace: true });
    }
  }, [user, navigate]);

  return null;
};

export default PostLoginRedirect;
