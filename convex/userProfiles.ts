import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getCurrentUserProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    return profile;
  },
});

export const createUserProfile = mutation({
  args: {
    name: v.string(),
    preferredMode: v.union(v.literal("day"), v.literal("night")),
    issueType: v.union(
      v.literal("financial"),
      v.literal("psychological"),
      v.literal("social"),
      v.literal("none")
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if profile already exists
    const existingProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (existingProfile) {
      throw new Error("Profile already exists");
    }

    const profileId = await ctx.db.insert("userProfiles", {
      userId,
      name: args.name,
      preferredMode: args.preferredMode,
      issueType: args.issueType,
      interests: [],
    });

    return profileId;
  },
});

export const updateUserProfile = mutation({
  args: {
    name: v.optional(v.string()),
    preferredMode: v.optional(v.union(v.literal("day"), v.literal("night"))),
    issueType: v.optional(v.union(
      v.literal("financial"),
      v.literal("psychological"),
      v.literal("social"),
      v.literal("none")
    )),
    interests: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) {
      throw new Error("Profile not found");
    }

    const updates: any = {};
    if (args.name !== undefined) updates.name = args.name;
    if (args.preferredMode !== undefined) updates.preferredMode = args.preferredMode;
    if (args.issueType !== undefined) updates.issueType = args.issueType;
    if (args.interests !== undefined) updates.interests = args.interests;

    await ctx.db.patch(profile._id, updates);
    return profile._id;
  },
});
