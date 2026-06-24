import { useAuthStore } from '../store/authStore';

export const useAuth = () => {
  const { user, token, login, register, logout } = useAuthStore();
  return {
    user,
    token,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
  };
};
