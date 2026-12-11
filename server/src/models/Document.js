import mongoose from 'mongoose';

const shareSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['viewer', 'editor'], default: 'editor' },
  },
  { _id: false }
);

const documentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150, default: 'Untitled document' },
    content: { type: String, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sharedWith: { type: [shareSchema], default: [] },
  },
  { timestamps: true }
);

documentSchema.index({ 'sharedWith.user': 1 });

export default mongoose.model('Document', documentSchema);
