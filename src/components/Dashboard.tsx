import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ChatModal } from "./ChatModal";
import { RecentConversations } from "./RecentConversations";
import { useSound } from "../hooks/useSound";

interface DashboardProps {
  userProfile: any;
}

export function Dashboard({ userProfile }: DashboardProps) {
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const { playSound } = useSound();
  
  const categories = useQuery(api.conversations.getConsultationCategories);
  const recentConversations = useQuery(api.conversations.getUserConversations, { limit: 5 });
  const initializeCategories = useMutation(api.conversations.initializeCategories);

  useEffect(() => {
    if (categories && categories.length === 0) {
      initializeCategories();
    }
  }, [categories, initializeCategories]);

  const handleCategoryClick = (category: any) => {
    playSound('click');
    setSelectedCategory(category);
    setShowModal(true);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "صباح الخير";
    if (hour < 18) return "مساء الخير";
    return "مساء الخير";
  };

  const getPersonalizedMessage = () => {
    switch (userProfile.issueType) {
      case "financial":
        return "هل أنت مستعد لتحقيق أهدافك المالية اليوم؟";
      case "psychological":
        return "كيف تشعر اليوم؟ أنا هنا لدعمك.";
      case "social":
        return "دعنا نعمل على بناء علاقات ذات معنى.";
      default:
        return "ماذا تود أن نستكشف اليوم؟";
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Section */}
      <div className="text-center">
        <h1 className="text-5xl font-bold text-primary mb-4 animate-bounce-gentle">
          {getGreeting()}، {userProfile.name}!
        </h1>
        <p className="text-xl theme-text-secondary">
          {getPersonalizedMessage()}
        </p>
      </div>

      {/* Consultation Categories */}
      <div>
        <h2 className="text-3xl font-semibold theme-text mb-8 text-center">
          اختر فئة الاستشارة
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories?.map((category, index) => (
            <div
              key={category._id}
              className="animate-slide-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <button
                onClick={() => handleCategoryClick(category)}
                className="consultation-card group w-full"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="text-4xl">{category.icon}</div>
                  <h3 className="text-xl font-semibold theme-text card-title transition-colors duration-300">
                    {category.name}
                  </h3>
                </div>
                <p className="theme-text-secondary text-right mb-4">
                  {category.description}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-sm theme-text-secondary">انقر للبدء</span>
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center group-hover:bg-primary/30 transition-colors">
                    <span className="text-primary text-lg">←</span>
                  </div>
                </div>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Conversations */}
      {recentConversations && recentConversations.length > 0 && (
        <div className="animate-fade-in">
          <RecentConversations conversations={recentConversations} />
        </div>
      )}

      {/* Chat Modal */}
      {showModal && selectedCategory && (
        <ChatModal
          category={selectedCategory}
          onClose={() => {
            playSound('click');
            setShowModal(false);
            setSelectedCategory(null);
          }}
        />
      )}
    </div>
  );
}
