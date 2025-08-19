import { useState } from "react";
import { useSound } from "../hooks/useSound";

interface RecentConversationsProps {
  conversations: any[];
}

export function RecentConversations({ conversations }: RecentConversationsProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { playSound } = useSound();

  const toggleExpanded = (id: string) => {
    playSound('click');
    setExpandedId(expandedId === id ? null : id);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('ar-SA', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getLastMessage = (messages: any[]) => {
    if (!messages || messages.length === 0) return "";
    const lastMessage = messages[messages.length - 1];
    return lastMessage.content.substring(0, 100) + (lastMessage.content.length > 100 ? "..." : "");
  };

  return (
    <div>
      <h2 className="text-3xl font-semibold theme-text mb-6 text-center">
        المحادثات الأخيرة
      </h2>
      <div className="space-y-4">
        {conversations.map((conversation, index) => (
          <div
            key={conversation._id}
            className="theme-border border-2 rounded-xl p-4 theme-card hover:theme-card-hover transition-all duration-300 hover:shadow-lg animate-slide-in"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <h3 className="font-semibold theme-text mb-1">
                  {conversation.topic}
                </h3>
                <p className="text-sm theme-text-secondary mb-2">
                  {conversation.category} • {formatDate(conversation._creationTime)}
                </p>
                <p className="text-sm theme-text-secondary">
                  {getLastMessage(conversation.messages)}
                </p>
              </div>
              <button
                onClick={() => toggleExpanded(conversation._id)}
                className="text-primary hover:text-primary-hover text-sm font-medium transition-colors duration-300 hover:scale-105 mr-4"
              >
                {expandedId === conversation._id ? "إخفاء" : "عرض"}
              </button>
            </div>
            
            {expandedId === conversation._id && (
              <div className="mt-4 space-y-3 theme-border border-t-2 pt-4 animate-fade-in">
                <div className="max-h-60 overflow-y-auto space-y-2">
                  {conversation.messages.map((message: any, msgIndex: number) => (
                    <div
                      key={msgIndex}
                      className={`p-3 rounded-lg ${
                        message.role === 'user'
                          ? 'bg-primary/10 text-right'
                          : 'theme-bg-secondary text-right'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs theme-text-secondary">
                          {message.role === 'user' ? 'أنت' : 'المستشار'}
                        </span>
                        <span className="text-xs theme-text-secondary">
                          {new Date(message.timestamp).toLocaleTimeString('ar-SA')}
                        </span>
                      </div>
                      <p className="text-sm theme-text whitespace-pre-wrap">
                        {message.content}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
