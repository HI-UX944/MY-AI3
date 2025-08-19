import { query, mutation, action } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

export const getConsultationCategories = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("consultationCategories")
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
  },
});

export const getUserConsultations = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("conversations")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(args.limit ?? 10);
  },
});

export const createConsultation = action({
  args: {
    category: v.string(),
    topic: v.string(),
    userInput: v.string(),
  },
  handler: async (ctx, args): Promise<{ consultationId: string; aiResponse: string }> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Get user profile for personalization
    const profile = await ctx.runQuery(api.userProfiles.getCurrentUserProfile);
    
    // Generate AI response using OpenAI
    const OpenAI = (await import("openai")).default;
    
    const openai = new OpenAI({
      baseURL: process.env.CONVEX_OPENAI_BASE_URL,
      apiKey: process.env.CONVEX_OPENAI_API_KEY,
    });

    const systemPrompt = `You are a professional consultant providing personalized advice. 
    User Profile: ${profile ? `Name: ${profile.name}, Issue Type: ${profile.issueType}` : 'Anonymous user'}
    Category: ${args.category}
    Topic: ${args.topic}
    
    Provide helpful, empathetic, and actionable advice. Keep responses concise but comprehensive.
    If this is a sensitive topic (psychological, financial stress), be extra supportive and suggest professional help when appropriate.`;

    let aiResponse: string;
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4.1-nano",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: args.userInput }
        ],
        max_tokens: 500,
        temperature: 0.7,
      });

      aiResponse = response.choices[0].message.content || "I apologize, but I couldn't generate a response at this time. Please try again.";
    } catch (error) {
      console.error("AI Response Error:", error);
      aiResponse = "I'm currently experiencing technical difficulties. Please try again later or contact support if the issue persists.";
    }

    // Save consultation
    const consultationId: string = await ctx.runMutation(api.consultations.saveConsultation, {
      userId,
      category: args.category,
      topic: args.topic,
      userInput: args.userInput,
      aiResponse,
    });

    return { consultationId, aiResponse };
  },
});

export const saveConsultation = mutation({
  args: {
    userId: v.id("users"),
    category: v.string(),
    topic: v.string(),
    userInput: v.string(),
    aiResponse: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("conversations", {
      userId: args.userId,
      category: args.category,
      topic: args.topic,
      messages: [
        {
          role: "user",
          content: args.userInput,
          timestamp: Date.now(),
        },
        {
          role: "assistant", 
          content: args.aiResponse,
          timestamp: Date.now(),
        }
      ],
      isActive: false,
    });
  },
});

export const initializeCategories = mutation({
  args: {},
  handler: async (ctx) => {
    const existingCategories = await ctx.db.query("consultationCategories").collect();
    if (existingCategories.length > 0) return;

    const categories = [
      {
        name: "Financial Advice",
        description: "Get guidance on budgeting, investments, and financial planning",
        icon: "💰",
        color: "bg-green-500",
        isActive: true,
      },
      {
        name: "Psychological Support",
        description: "Mental health support and coping strategies",
        icon: "🧠",
        color: "bg-blue-500",
        isActive: true,
      },
      {
        name: "Social Guidance",
        description: "Relationship advice and social interaction tips",
        icon: "👥",
        color: "bg-purple-500",
        isActive: true,
      },
      {
        name: "Career Development",
        description: "Professional growth and career planning",
        icon: "🚀",
        color: "bg-orange-500",
        isActive: true,
      },
      {
        name: "Health & Wellness",
        description: "Physical and mental wellness guidance",
        icon: "🌱",
        color: "bg-teal-500",
        isActive: true,
      },
      {
        name: "Other",
        description: "Custom topics and general consultation",
        icon: "💭",
        color: "bg-gray-500",
        isActive: true,
      },
    ];

    for (const category of categories) {
      await ctx.db.insert("consultationCategories", category);
    }
  },
});
