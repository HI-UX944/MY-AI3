import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { ProfileSetup } from "./components/ProfileSetup";
import { Dashboard } from "./components/Dashboard";
import { useEffect } from "react";
import { useSound } from "./hooks/useSound";

export default function App() {
  const loggedInUser = useQuery(api.auth.loggedInUser);
  const userProfile = useQuery(api.userProfiles.getCurrentUserProfile);
  const { playSound } = useSound();

  // Apply theme based on user preference
  useEffect(() => {
    if (userProfile?.preferredMode) {
      document.documentElement.setAttribute('data-theme', userProfile.preferredMode);
    } else {
      document.documentElement.setAttribute('data-theme', 'day');
    }
  }, [userProfile?.preferredMode]);

  // Welcome sound effect
  useEffect(() => {
    if (userProfile) {
      playSound('success');
    }
  }, [userProfile, playSound]);

  return (
    <div className="min-h-screen flex flex-col theme-bg transition-all duration-500">
      <header className="sticky top-0 z-10 theme-bg-secondary/90 backdrop-blur-md h-16 flex justify-between items-center theme-border border-b-2 shadow-lg px-6">
        <h2 className="text-2xl font-bold text-primary">منصة الاستشارات الذكية</h2>
        <Authenticated>
          <div className="flex items-center gap-4">
            {userProfile && (
              <span className="text-sm theme-text-secondary">
                أهلاً وسهلاً، {userProfile.name}
              </span>
            )}
            <SignOutButton />
          </div>
        </Authenticated>
      </header>
      
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-7xl mx-auto">
          <Content />
        </div>
      </main>
      
      <Toaster 
        position="top-center"
        toastOptions={{
          style: {
            background: 'var(--card-bg)',
            color: 'var(--text-primary)',
            border: '2px solid var(--border-color)',
            borderRadius: '12px',
            fontFamily: 'Cairo, sans-serif',
          },
        }}
      />
    </div>
  );
}

function Content() {
  const loggedInUser = useQuery(api.auth.loggedInUser);
  const userProfile = useQuery(api.userProfiles.getCurrentUserProfile);

  if (loggedInUser === undefined || userProfile === undefined) {
    return (
      <div className="flex justify-center items-center">
        <div className="flex gap-1">
          <div className="sound-wave"></div>
          <div className="sound-wave"></div>
          <div className="sound-wave"></div>
          <div className="sound-wave"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <Unauthenticated>
        <div className="text-center max-w-lg mx-auto animate-fade-in">
          <h1 className="text-6xl font-bold text-primary mb-6 animate-bounce-gentle">
            منصة الاستشارات الذكية
          </h1>
          <p className="text-2xl theme-text-secondary mb-6">
            منصة الاستشارة الشخصية المدعومة بالذكاء الاصطناعي
          </p>
          <p className="text-lg theme-text-secondary mb-8">
            احصل على إرشادات الخبراء حول المواضيع المالية والنفسية والاجتماعية والمهنية مع نصائح شخصية مدعومة بالذكاء الاصطناعي.
          </p>
          <SignInForm />
        </div>
      </Unauthenticated>

      <Authenticated>
        {!userProfile ? (
          <ProfileSetup />
        ) : (
          <Dashboard userProfile={userProfile} />
        )}
      </Authenticated>
    </div>
  );
}
