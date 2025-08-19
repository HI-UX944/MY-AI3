import { useState } from "react";

interface RecentConsultationsProps {
  consultations: any[];
}

export function RecentConsultations({ consultations }: RecentConsultationsProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpanded = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div>
      <h2 className="text-3xl font-semibold theme-text mb-6 text-center">
        Recent Consultations
      </h2>
      <div className="space-y-4">
        {consultations.map((consultation, index) => (
          <div
            key={consultation._id}
            className="theme-border border rounded-lg p-4 theme-card-hover transition-all duration-300 hover:shadow-md animate-slide-in"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-semibold theme-text">
                  {consultation.topic}
                </h3>
                <p className="text-sm theme-text-secondary">
                  {consultation.category} • {formatDate(consultation._creationTime)}
                </p>
              </div>
              <button
                onClick={() => toggleExpanded(consultation._id)}
                className="text-primary hover:text-primary-hover text-sm font-medium transition-colors duration-300 hover:scale-105"
              >
                {expandedId === consultation._id ? "Hide" : "View"}
              </button>
            </div>
            
            {expandedId === consultation._id && (
              <div className="mt-4 space-y-3 theme-border border-t pt-4 animate-fade-in">
                <div>
                  <h4 className="text-sm font-medium theme-text mb-1">Your Question:</h4>
                  <p className="text-sm theme-text-secondary theme-bg-secondary rounded p-2">
                    {consultation.userInput}
                  </p>
                </div>
                <div>
                  <h4 className="text-sm font-medium theme-text mb-1">AI Response:</h4>
                  <div className="text-sm theme-text-secondary bg-blue-50 dark:bg-blue-900/20 rounded p-2">
                    {consultation.aiResponse.split('\n').map((paragraph: string, index: number) => (
                      <p key={index} className="mb-1">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
