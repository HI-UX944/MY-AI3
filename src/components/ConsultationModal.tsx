import { useState } from "react";
import { useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface ConsultationModalProps {
  category: any;
  onClose: () => void;
}

export function ConsultationModal({ category, onClose }: ConsultationModalProps) {
  const [topic, setTopic] = useState("");
  const [userInput, setUserInput] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showResponse, setShowResponse] = useState(false);

  const createConsultation = useAction(api.consultations.createConsultation);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !userInput.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    try {
      const result = await createConsultation({
        category: category.name,
        topic: topic.trim(),
        userInput: userInput.trim(),
      });
      
      setAiResponse(result.aiResponse);
      setShowResponse(true);
      toast.success("Consultation completed!");
    } catch (error) {
      toast.error("Failed to process consultation. Please try again.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewConsultation = () => {
    setTopic("");
    setUserInput("");
    setAiResponse("");
    setShowResponse(false);
  };

  return (
    <div className="modal-backdrop animate-fade-in">
      <div className="modal-content animate-slide-in">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{category.icon}</span>
              <h2 className="text-2xl font-semibold theme-text">
                {category.name}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-3xl hover:scale-110 transition-all duration-300"
            >
              ×
            </button>
          </div>

          {!showResponse ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="topic" className="block text-sm font-medium theme-text mb-2">
                  {category.name === "Other" ? "What topic would you like to discuss?" : "Specific Topic"}
                </label>
                <input
                  type="text"
                  id="topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="input-field"
                  placeholder={
                    category.name === "Other" 
                      ? "e.g., Career change, relationship advice, health concerns..."
                      : `e.g., ${category.name.toLowerCase()} related topic`
                  }
                  required
                />
              </div>

              <div>
                <label htmlFor="userInput" className="block text-sm font-medium theme-text mb-2">
                  Describe your situation or question
                </label>
                <textarea
                  id="userInput"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  className="input-field min-h-[120px] resize-y"
                  placeholder="Please provide as much detail as you're comfortable sharing. The more context you provide, the better I can help you."
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="button-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="button-primary flex-1"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Processing...
                    </div>
                  ) : (
                    "Get Consultation"
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="theme-bg-secondary rounded-lg p-4">
                <h3 className="font-semibold theme-text mb-2">Your Question:</h3>
                <p className="theme-text-secondary text-sm mb-2">
                  <strong>Topic:</strong> {topic}
                </p>
                <p className="theme-text-secondary">{userInput}</p>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-3">
                  AI Consultation Response:
                </h3>
                <div className="prose prose-sm max-w-none theme-text">
                  {aiResponse.split('\n').map((paragraph, index) => (
                    <p key={index} className="mb-2">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleNewConsultation}
                  className="button-secondary flex-1"
                >
                  New Consultation
                </button>
                <button
                  onClick={onClose}
                  className="button-primary flex-1"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
