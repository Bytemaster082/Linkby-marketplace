import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';

interface Props {
  /** Optional title override for the page header */
  title?: string;
  /** Show a back button in the header */
  showBack?: boolean;
  /** Extra items to render on the right side of the header */
  rightContent?: React.ReactNode;
}

export default function AppHeader({ title, showBack, rightContent }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {showBack && (
            <button
              onClick={() => navigate('/products')}
              className="text-gray-400 hover:text-gray-600 text-sm shrink-0"
              aria-label="Back to products"
            >
              &larr;
            </button>
          )}
          <h1 className="text-lg sm:text-xl font-bold text-gray-900 truncate">
            {title ?? 'LinkBy'}
          </h1>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {rightContent}

          {!rightContent && (
            <>
              <span className="text-sm text-gray-500 hidden sm:inline">
                {user?.name}
              </span>

              <button
                onClick={() => navigate('/products/new')}
                className="bg-blue-600 text-white text-sm font-medium px-3 sm:px-4 py-2 rounded hover:bg-blue-700 transition-colors"
              >
                Sell
              </button>

              <button
                onClick={handleLogout}
                className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}