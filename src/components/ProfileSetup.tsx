import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { useSound } from "../hooks/useSound";

export function ProfileSetup() {
  const [name, setName] = useState("");
  const [preferredMode, setPreferredMode] = useState<"day" | "night">("day");
  const [issueType, setIssueType] = useState<"financial" | "psychological" | "social" | "none">("none");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { playSound } = useSound();

  const createProfile = useMutation(api.userProfiles.createUserProfile);

  const handleModeChange = (mode: "day" | "night") => {
    playSound('click');
    setPreferredMode(mode);
    // Apply theme immediately
    document.documentElement.setAttribute('data-theme', mode);
  };

  const handleIssueTypeChange = (type: "financial" | "psychological" | "social" | "none") => {
    playSound('click');
    setIssueType(type);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      playSound('notification');
      toast.error("يرجى إدخال اسمك");
      return;
    }

    setIsSubmitting(true);
    playSound('click');
    
    try {
      await createProfile({
        name: name.trim(),
        preferredMode,
        issueType,
      });
      playSound('success');
      toast.success("تم إنشاء الملف الشخصي بنجاح!");
    } catch (error) {
      playSound('notification');
      toast.error("فشل في إنشاء الملف الشخصي. يرجى المحاولة مرة أخرى.");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto animate-fade-in">
      <div className="text-center mb-8">
        <h1 className="text-5xl font-bold text-primary mb-4 animate-bounce-gentle">
          مرحباً بك في منصة الاستشارات
        </h1>
        <p className="text-xl theme-text-secondary">
          دعنا نخصص تجربة الاستشارة الخاصة بك
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="name" className="block text-sm font-medium theme-text mb-2">
            اسمك الكريم
          </label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field"
            placeholder="أدخل اسمك"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium theme-text mb-3">
            الوضع المفضل
          </label>
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleModeChange("day")}
              className={`p-4 rounded-xl border-2 transition-all duration-300 ${
                preferredMode === "day"
                  ? "border-primary bg-primary/10 scale-105 shadow-lg"
                  : "theme-border hover:border-primary/50 theme-card-hover"
              }`}
            >
              <div className="text-3xl mb-2">☀️</div>
              <div className="font-medium theme-text">الوضع النهاري</div>
              <div className="text-sm theme-text-secondary">مشرق ومريح</div>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("night")}
              className={`p-4 rounded-xl border-2 transition-all duration-300 ${
                preferredMode === "night"
                  ? "border-primary bg-primary/10 scale-105 shadow-lg"
                  : "theme-border hover:border-primary/50 theme-card-hover"
              }`}
            >
              <div className="text-3xl mb-2">🌙</div>
              <div className="font-medium theme-text">الوضع الليلي</div>
              <div className="text-sm theme-text-secondary">هادئ ومريح</div>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium theme-text mb-3">
            مجال الاهتمام الأساسي
          </label>
          <div className="space-y-3">
            {[
              { value: "financial", label: "مالي", icon: "💰", desc: "إدارة الأموال والتخطيط المالي" },
              { value: "psychological", label: "نفسي", icon: "🧠", desc: "الصحة النفسية والعافية" },
              { value: "social", label: "اجتماعي", icon: "👥", desc: "العلاقات والمهارات الاجتماعية" },
              { value: "none", label: "عام", icon: "💭", desc: "لا يوجد مجال تركيز محدد" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleIssueTypeChange(option.value as any)}
                className={`w-full p-4 rounded-xl border-2 text-right transition-all duration-300 ${
                  issueType === option.value
                    ? "border-primary bg-primary/10 scale-105 shadow-lg"
                    : "theme-border hover:border-primary/50 theme-card-hover"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{option.icon}</span>
                  <div className="flex-1">
                    <div className="font-medium theme-text">{option.label}</div>
                    <div className="text-sm theme-text-secondary">{option.desc}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="button-primary w-full text-lg py-4"
        >
          {isSubmitting ? (
            <div className="flex items-center justify-center gap-2">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              جاري الإنشاء...
            </div>
          ) : (
            "ابدأ الآن"
          )}
        </button>
      </form>
    </div>
  );
}
