const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

const Group = require("./group.mongo.model");
const GroupMember = require("./groupMember.mongo.model");

/**
 * CASCADE when a user is deleted:
 * - Remove all group_members for that user.
 * - Delete groups they created; their group_members are removed first, then groups.
 */
userSchema.post("findOneAndDelete", async function (doc) {
  if (!doc?._id) return;
  const uid = doc._id;
  const owned = await Group.find({ createdBy: uid }).select("_id").lean();
  const ownedIds = owned.map((g) => g._id);
  if (ownedIds.length) {
    await GroupMember.deleteMany({ groupId: { $in: ownedIds } });
    await Group.deleteMany({ _id: { $in: ownedIds } });
  }
  await GroupMember.deleteMany({ userId: uid });
});

module.exports = mongoose.model("User", userSchema, "users");


