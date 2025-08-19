import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  userProfiles: defineTable({
    userId: v.id("users"),
    name: v.string(),
    preferredMode: v.union(v.literal("day"), v.literal("night")),
    issueType: v.union(
      v.literal("financial"),
      v.literal("psychological"), 
      v.literal("social"),
      v.literal("none")
    ),
    interests: v.optional(v.array(v.string())),
  }).index("by_user", ["userId"]),

  conversations: defineTable({
    userId: v.id("users"),
    category: v.string(),
    topic: v.string(),
    messages: v.array(v.object({
      role: v.union(v.literal("user"), v.literal("assistant")),
      content: v.string(),
      timestamp: v.number(),
    })),
    isActive: v.boolean(),
  }).index("by_user", ["userId"]),

  consultationCategories: defineTable({
    name: v.string(),
    description: v.string(),
    icon: v.string(),
    color: v.string(),
    isActive: v.boolean(),
  }),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
