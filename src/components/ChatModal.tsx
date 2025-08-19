import { useState, useRef, useEffect } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { useSound } from "../hooks/useSound";

interface ChatModalProps {
  category: any;
  onClose: () => void;
}

export function ChatModal({ category, onClose }: ChatModalProps) {
  const [topic, setTopic] = useState("");
  const [currentMessage, setCurrentMessage] = useState("");
  const [conversationId, setConversationId] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { playSound } = useSound();

  const startConversation = useMutation(api.conversations.startConversation);
  const addMessage = useAction(api.conversations.addMessageToConversation);
  const endConversation = useMutation(api.conversations.endConversation);
  const activeConversation = useQuery(api.conversations.getActiveConversation);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeConversation?.messages, isTyping]);

  const handleStartConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !currentMessage.trim()) {
      playSound('notification');
      toast.error("يرجى ملء جميع الحقول");
      return;
    }

    setIsLoading(true);
    playSound('click');
    
    try {
      const newConversationId = await startConversation({
        category: category.name,
        topic: topic.trim(),
        initialMessage: currentMessage.trim(),
      });
      
      setConversationId(newConversationId);
      setHasStarted(true);
      setCurrentMessage("");
      
      // Generate AI response
      setIsTyping(true);
      await addMessage({
        conversationId: newConversationId,
        message: currentMessage.trim(),
      });
      setIsTyping(false);
      
      playSound('success');
      toast.success("تم بدء المحادثة!");
    } catch (error) {
      playSound('notification');
      toast.error("فشل في بدء المحادثة. يرجى المحاولة مرة أخرى.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMessage.trim() || !conversationId) return;

    const messageToSend = currentMessage.trim();
    setCurrentMessage("");
    setIsTyping(true);
    playSound('click');

    try {
      await addMessage({
        conversationId,
        message: messageToSend,
      });
      playSound('notification');
    } catch (error) {
      playSound('notification');
      toast.error("فشل في إرسال الرسالة. يرجى المحاولة مرة أخرى.");
      console.error(error);
    } finally {
      setIsTyping(false);
    }
  };

  const handleEndConversation = async () => {
    if (conversationId) {
      await endConversation({ conversationId });
    }
    playSound('click');
    onClose();
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="modal-backdrop animate-fade-in">
      <div className="modal-content animate-slide-in">
        <div className="flex flex-col h-[80vh]">
          {/* Header */}
          <div className="flex items-center justify-between p-6 theme-border border-b-2">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{category.icon}</span>
              <div>
                <h2 className="text-2xl font-semibold theme-text">
                  {category.name}
                </h2>
                {hasStarted && topic && (
                  <p className="text-sm theme-text-secondary">الموضوع: {topic}</p>
                )}
              </div>
            </div>
            <button
              onClick={handleEndConversation}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-3xl hover:scale-110 transition-all duration-300"
            >
              ×
            </button>
          </div>

          {!hasStarted ? (
            /* Initial Form */
            <div className="flex-1 p-6 overflow-y-auto">
              <form onSubmit={handleStartConversation} className="space-y-6">
                <div>
                  <label htmlFor="topic" className="block text-sm font-medium theme-text mb-2">
                    {category.name === "أخرى" ? "ما الموضوع الذي تود مناقشته؟" : "الموضوع المحدد"}
                  </label>
                  <input
                    type="text"
                    id="topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="input-field"
                    placeholder={
                      category.name === "أخرى" 
                        ? "مثال: تغيير المهنة، نصائح العلاقات، مخاوف صحية..."
                        : `مثال: موضوع متعلق بـ${category.name.toLowerCase()}`
                    }
                    required
                  />
                </div>

                <div>
                  <label htmlFor="initialMessage" className="block text-sm font-medium theme-text mb-2">
                    اكتب رسالتك الأولى
                  </label>
                  <textarea
                    id="initialMessage"
                    value={currentMessage}
                    onChange={(e) => setCurrentMessage(e.target.value)}
                    className="input-field min-h-[120px] resize-y"
                    placeholder="يرجى تقديم أكبر قدر من التفاصيل التي تشعر بالراحة في مشاركتها. كلما زادت المعلومات، كان بإمكاني مساعدتك بشكل أفضل."
                    required
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="button-secondary flex-1"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="button-primary flex-1"
                  >
                    {isLoading ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        جاري البدء...
                      </div>
                    ) : (
                      "ابدأ المحادثة"
                    )}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* Chat Interface */
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {activeConversation?.messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl shadow-lg ${
                        message.role === 'user'
                          ? 'bg-primary text-white rounded-br-md'
                          : 'theme-bg-secondary theme-text rounded-bl-md'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{message.content}</p>
                      <p className={`text-xs mt-2 ${
                        message.role === 'user' ? 'text-white/70' : 'theme-text-secondary'
                      }`}>
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
                
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="theme-bg-secondary theme-text rounded-2xl rounded-bl-md px-4 py-3 shadow-lg">
                      <div className="typing-indicator">
                        <div className="typing-dot"></div>
                        <div className="typing-dot"></div>
                        <div className="typing-dot"></div>
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSendMessage} className="p-4 theme-border border-t-2">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={currentMessage}
                    onChange={(e) => setCurrentMessage(e.target.value)}
                    className="input-field flex-1"
                    placeholder="اكتب رسالتك..."
                    disabled={isTyping}
                  />
                  <button
                    type="submit"
                    disabled={!currentMessage.trim() || isTyping}
                    className="button-primary px-6"
                  >
                    إرسال
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
