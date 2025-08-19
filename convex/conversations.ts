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

export const getUserConversations = query({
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

export const getActiveConversation = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    return await ctx.db
      .query("conversations")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .unique();
  },
});

export const startConversation = mutation({
  args: {
    category: v.string(),
    topic: v.string(),
    initialMessage: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Close any existing active conversations
    const activeConversations = await ctx.db
      .query("conversations")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    for (const conv of activeConversations) {
      await ctx.db.patch(conv._id, { isActive: false });
    }

    // Create new conversation
    const conversationId = await ctx.db.insert("conversations", {
      userId,
      category: args.category,
      topic: args.topic,
      messages: [{
        role: "user",
        content: args.initialMessage,
        timestamp: Date.now(),
      }],
      isActive: true,
    });

    return conversationId;
  },
});

export const addMessageToConversation = action({
  args: {
    conversationId: v.id("conversations"),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Get conversation
    const conversation = await ctx.runQuery(api.conversations.getConversationById, {
      conversationId: args.conversationId,
    });

    if (!conversation || conversation.userId !== userId) {
      throw new Error("Conversation not found");
    }

    // Add user message
    await ctx.runMutation(api.conversations.addUserMessage, {
      conversationId: args.conversationId,
      message: args.message,
    });

    // Get user profile for personalization
    const profile = await ctx.runQuery(api.userProfiles.getCurrentUserProfile);
    
    // Generate AI response
    const OpenAI = (await import("openai")).default;
    
    const openai = new OpenAI({
      baseURL: process.env.CONVEX_OPENAI_BASE_URL,
      apiKey: process.env.CONVEX_OPENAI_API_KEY,
    });

    // Build conversation history for context
    const messages = [
      {
        role: "system" as const,
        content: `أنت مستشار محترف تقدم نصائح شخصية باللغة العربية. 
        ملف المستخدم: ${profile ? `الاسم: ${profile.name}, نوع المشكلة: ${profile.issueType}` : 'مستخدم مجهول'}
        الفئة: ${conversation.category}
        الموضوع: ${conversation.topic}
        
        قدم نصائح مفيدة ومتعاطفة وقابلة للتطبيق. اجعل الردود موجزة ولكن شاملة.
        إذا كان هذا موضوعًا حساسًا (نفسي، ضغط مالي)، كن داعمًا إضافيًا واقترح المساعدة المهنية عند الحاجة.
        استمر في المحادثة بشكل طبيعي واطرح أسئلة متابعة مفيدة.`
      },
      ...conversation.messages.map(msg => ({
        role: msg.role as "user" | "assistant",
        content: msg.content
      })),
      {
        role: "user" as const,
        content: args.message
      }
    ];

    let aiResponse: string;
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4.1-nano",
        messages,
        max_tokens: 400,
        temperature: 0.7,
      });

      aiResponse = response.choices[0].message.content || "أعتذر، لم أتمكن من إنشاء رد في هذا الوقت. يرجى المحاولة مرة أخرى.";
    } catch (error) {
      console.error("AI Response Error:", error);
      aiResponse = "أواجه صعوبات تقنية حاليًا. يرجى المحاولة مرة أخرى لاحقًا أو الاتصال بالدعم إذا استمرت المشكلة.";
    }

    // Add AI response
    await ctx.runMutation(api.conversations.addAssistantMessage, {
      conversationId: args.conversationId,
      message: aiResponse,
    });

    return aiResponse;
  },
});

export const getConversationById = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.conversationId);
  },
});

export const addUserMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) throw new Error("Conversation not found");

    const updatedMessages = [
      ...conversation.messages,
      {
        role: "user" as const,
        content: args.message,
        timestamp: Date.now(),
      }
    ];

    await ctx.db.patch(args.conversationId, { messages: updatedMessages });
  },
});

export const addAssistantMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) throw new Error("Conversation not found");

    const updatedMessages = [
      ...conversation.messages,
      {
        role: "assistant" as const,
        content: args.message,
        timestamp: Date.now(),
      }
    ];

    await ctx.db.patch(args.conversationId, { messages: updatedMessages });
  },
});

export const endConversation = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.conversationId, { isActive: false });
  },
});

export const initializeCategories = mutation({
  args: {},
  handler: async (ctx) => {
    const existingCategories = await ctx.db.query("consultationCategories").collect();
    if (existingCategories.length > 0) return;

    const categories = [
      {
        name: "الاستشارات المالية",
        description: "احصل على إرشادات حول الميزانية والاستثمارات والتخطيط المالي",
        icon: "💰",
        color: "bg-green-500",
        isActive: true,
      },
      {
        name: "الدعم النفسي",
        description: "دعم الصحة النفسية واستراتيجيات التأقلم",
        icon: "🧠",
        color: "bg-blue-500",
        isActive: true,
      },
      {
        name: "التوجيه الاجتماعي",
        description: "نصائح العلاقات ونصائح التفاعل الاجتماعي",
        icon: "👥",
        color: "bg-purple-500",
        isActive: true,
      },
      {
        name: "تطوير المهنة",
        description: "النمو المهني والتخطيط الوظيفي",
        icon: "🚀",
        color: "bg-orange-500",
        isActive: true,
      },
      {
        name: "الصحة والعافية",
        description: "إرشادات الصحة الجسدية والنفسية",
        icon: "🌱",
        color: "bg-teal-500",
        isActive: true,
      },
      {
        name: "أخرى",
        description: "مواضيع مخصصة واستشارة عامة",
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
